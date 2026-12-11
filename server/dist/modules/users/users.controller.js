"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listProfiles = listProfiles;
exports.listUsers = listUsers;
exports.listTechnicians = listTechnicians;
exports.createUser = createUser;
exports.updateUser = updateUser;
exports.resetUserPassword = resetUserPassword;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_js_1 = require("../../config/database.js");
const audit_js_1 = require("../../utils/audit.js");
const groups_controller_js_1 = require("../groups/groups.controller.js");
async function listProfiles(req, res) {
    try {
        const resDb = await (0, database_js_1.query)(`SELECT id, codigo, nome, descricao FROM perfis
      ORDER BY CASE codigo WHEN 'master' THEN 1 WHEN 'colaborador' THEN 2 WHEN 'gestor' THEN 3 WHEN 'tecnico' THEN 4 WHEN 'desenvolvedor' THEN 5 ELSE 6 END, nome`);
        return res.json({ profiles: resDb.rows });
    }
    catch (error) {
        return res.status(500).json({ error: 'Erro ao listar perfis' });
    }
}
async function listUsers(req, res) {
    try {
        const { search, perfil, setor_id, grupo_id, ativo, page = '1', limit = '20' } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const offset = (pageNum - 1) * limitNum;
        let whereClause = ' WHERE 1=1';
        const params = [];
        if (search && String(search).trim()) {
            params.push(`%${String(search).trim()}%`);
            whereClause += ` AND (u.nome ILIKE $${params.length} OR u.login ILIKE $${params.length} OR u.re ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.cargo ILIKE $${params.length})`;
        }
        if (perfil && String(perfil).trim()) {
            params.push(String(perfil).trim());
            whereClause += ` AND p.codigo = $${params.length}`;
        }
        if (setor_id && String(setor_id).trim()) {
            params.push(String(setor_id).trim());
            whereClause += ` AND u.setor_id = $${params.length}`;
        }
        if (grupo_id && String(grupo_id).trim()) {
            params.push(String(grupo_id).trim());
            whereClause += ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue_f WHERE ue_f.usuario_id = u.id AND ue_f.equipe_id = $${params.length} AND ue_f.ativo = true)`;
        }
        if (ativo !== undefined && ativo !== '' && ativo !== 'todos') {
            params.push(ativo === 'true');
            whereClause += ` AND u.ativo = $${params.length}`;
        }
        // Contar total de registros
        const countSql = `
      SELECT COUNT(*) as total
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      LEFT JOIN setores s ON s.id = u.setor_id
      ${whereClause}
    `;
        const countRes = await (0, database_js_1.query)(countSql, params);
        const total = parseInt(countRes.rows[0]?.total || '0', 10);
        const totalPages = Math.ceil(total / limitNum) || 1;
        // Buscar registros paginados com grupos de atendimento vinculados
        const dataParams = [...params, limitNum, offset];
        const dataSql = `
      SELECT u.id, u.nome, u.re, u.login, u.email, u.cargo, u.ativo, u.pode_atender, u.trocar_senha, u.created_at,
             p.codigo as perfil_codigo, p.nome as perfil_nome,
             s.id as setor_id, s.nome as setor_nome, s.sigla as setor_sigla,
             COALESCE(
               (SELECT json_agg(json_build_object('id', ea.id, 'nome', ea.nome, 'slug', ea.slug, 'papel', ue.papel) ORDER BY ea.nome)
                FROM usuarios_equipes ue
                JOIN equipes_atendimento ea ON ea.id = ue.equipe_id
                WHERE ue.usuario_id = u.id AND ue.ativo = true AND ea.ativo = true),
               '[]'::json
             ) as equipes
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      LEFT JOIN setores s ON s.id = u.setor_id
      ${whereClause}
      ORDER BY u.nome ASC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `;
        const result = await (0, database_js_1.query)(dataSql, dataParams);
        return res.json({
            users: result.rows,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages,
            },
        });
    }
    catch (error) {
        console.error('Erro ao listar usuários:', error);
        return res.status(500).json({ error: 'Erro ao listar usuários' });
    }
}
async function listTechnicians(req, res) {
    try {
        const user = req.user;
        const { grupo_id } = req.query;
        const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
        const params = [];
        let groupFilter = '';
        if (grupo_id && String(grupo_id).trim()) {
            const gid = String(grupo_id).trim();
            if (!perms.isMaster && !perms.groupIds.includes(gid)) {
                return res.status(403).json({ error: 'Acesso negado para listar técnicos deste grupo' });
            }
            params.push(gid);
            groupFilter = ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = $${params.length} AND ue.ativo = true)`;
        }
        else if (!perms.isMaster) {
            if (perms.groupIds.length === 0) {
                return res.json({ technicians: [] });
            }
            params.push(perms.groupIds);
            groupFilter = ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = ANY($${params.length}::uuid[]) AND ue.ativo = true)`;
        }
        const sql = `
      SELECT u.id, u.nome, u.re, u.login, u.email, u.cargo, u.ativo,
             s.nome as setor_nome,
             COALESCE(
               (SELECT json_agg(ue.equipe_id)
                FROM usuarios_equipes ue
                WHERE ue.usuario_id = u.id AND ue.ativo = true),
               '[]'::json
             ) as equipe_ids,
             COUNT(c.id) FILTER (WHERE c.status IN ('aberto', 'em_triagem', 'em_atendimento', 'aguardando_usuario', 'aguardando_terceiro')) as chamados_em_aberto
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      LEFT JOIN setores s ON s.id = u.setor_id
      LEFT JOIN chamados c ON c.tecnico_id = u.id
      WHERE u.ativo = true AND (u.pode_atender = true OR p.codigo IN ('tecnico', 'desenvolvedor', 'gestor', 'master'))
      ${groupFilter}
      GROUP BY u.id, u.nome, u.re, u.login, u.email, u.cargo, u.ativo, s.nome
      ORDER BY chamados_em_aberto ASC, u.nome ASC
    `;
        const result = await (0, database_js_1.query)(sql, params);
        return res.json({ technicians: result.rows });
    }
    catch (error) {
        console.error('Erro ao listar técnicos:', error);
        return res.status(500).json({ error: 'Erro ao listar técnicos' });
    }
}
async function syncUserGroups(userId, grupos) {
    const validGroups = grupos.filter((g) => g && g.equipe_id);
    const keepIds = validGroups.map((g) => g.equipe_id);
    if (keepIds.length === 0) {
        await (0, database_js_1.query)('DELETE FROM usuarios_equipes WHERE usuario_id = $1', [userId]);
        return;
    }
    await (0, database_js_1.query)('DELETE FROM usuarios_equipes WHERE usuario_id = $1 AND NOT (equipe_id = ANY($2::uuid[]))', [
        userId,
        keepIds,
    ]);
    for (const g of validGroups) {
        const papel = g.papel === 'gestor' ? 'gestor' : 'atendente';
        await (0, database_js_1.query)(`INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo)
       VALUES ($1, $2, $3, true)
       ON CONFLICT (usuario_id, equipe_id) DO UPDATE
       SET papel = EXCLUDED.papel, ativo = true`, [userId, g.equipe_id, papel]);
    }
}
/** Somente o Administrador Master pode conceder o perfil Administrador Master. */
async function profileCode(perfilId) {
    if (!perfilId)
        return null;
    const r = await (0, database_js_1.query)('SELECT codigo FROM perfis WHERE id = $1', [perfilId]);
    return r.rows[0]?.codigo ?? null;
}
async function createUser(req, res) {
    try {
        const { nome, re, login, email, senha, perfil_id, setor_id, pode_atender, cargo, grupos } = req.body;
        if (!nome || !re || !login || !senha || !perfil_id) {
            return res.status(400).json({ error: 'Preencha todos os campos obrigatórios' });
        }
        const novoPerfil = await profileCode(perfil_id);
        if (!novoPerfil)
            return res.status(400).json({ error: 'Perfil de acesso inválido' });
        if (novoPerfil === 'master' && req.user.perfil_codigo !== 'master') {
            return res.status(403).json({ error: 'Somente o Administrador Master pode conceder este perfil.' });
        }
        const checkExists = await (0, database_js_1.query)('SELECT id FROM usuarios WHERE login = $1 OR re = $2', [
            login.trim().toLowerCase(),
            re.trim(),
        ]);
        if (checkExists.rows.length > 0) {
            return res.status(400).json({ error: 'Já existe um usuário com este Login ou R.E.' });
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        const senhaHash = await bcryptjs_1.default.hash(senha, salt);
        const inserted = await (0, database_js_1.query)(`INSERT INTO usuarios (nome, re, login, email, senha_hash, perfil_id, setor_id, pode_atender, cargo, ativo, trocar_senha)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, false)
       RETURNING id, nome, re, login, email, cargo, ativo, pode_atender, created_at`, [
            nome.trim(),
            re.trim(),
            login.trim().toLowerCase(),
            email ? email.trim() : null,
            senhaHash,
            perfil_id,
            setor_id || null,
            Boolean(pode_atender),
            cargo ? cargo.trim() : null,
        ]);
        const newUser = inserted.rows[0];
        if (Array.isArray(grupos)) {
            await syncUserGroups(newUser.id, grupos);
        }
        await (0, audit_js_1.logAudit)(req, req.user.id, 'criacao_usuario', 'usuarios', newUser.id, null, { ...newUser, perfil_codigo: novoPerfil });
        return res.status(201).json({ user: newUser });
    }
    catch (error) {
        console.error('Erro ao criar usuário:', error);
        return res.status(500).json({ error: 'Erro ao criar usuário' });
    }
}
async function updateUser(req, res) {
    try {
        const { id } = req.params;
        const { nome, re, login, email, senha, perfil_id, setor_id, pode_atender, cargo, ativo, grupos } = req.body;
        const currentRes = await (0, database_js_1.query)(`SELECT u.*, p.codigo as perfil_codigo 
       FROM usuarios u 
       JOIN perfis p ON p.id = u.perfil_id 
       WHERE u.id = $1`, [id]);
        if (currentRes.rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        const current = currentRes.rows[0];
        // Proteger conta Master contra desativação ou alteração indevida de perfil
        if (current.perfil_codigo === 'master') {
            if (ativo === false) {
                return res.status(400).json({ error: 'A conta Administrador Master não pode ser desativada.' });
            }
            if (perfil_id && perfil_id !== current.perfil_id && req.user.perfil_codigo !== 'master') {
                return res.status(403).json({ error: 'Somente o próprio Master pode alterar atributos do Administrador Master.' });
            }
        }
        let novoPerfil = null;
        if (perfil_id && perfil_id !== current.perfil_id) {
            novoPerfil = await profileCode(perfil_id);
            if (!novoPerfil)
                return res.status(400).json({ error: 'Perfil de acesso inválido' });
            if (novoPerfil === 'master' && req.user.perfil_codigo !== 'master') {
                return res.status(403).json({ error: 'Somente o Administrador Master pode conceder este perfil.' });
            }
        }
        let senhaHash = current.senha_hash;
        let deveTrocarSenha = current.trocar_senha;
        if (senha && senha.trim().length >= 6) {
            const salt = await bcryptjs_1.default.genSalt(10);
            senhaHash = await bcryptjs_1.default.hash(senha.trim(), salt);
        }
        const updated = await (0, database_js_1.query)(`UPDATE usuarios
       SET nome = COALESCE($1, nome),
           re = COALESCE($2, re),
           login = COALESCE($3, login),
           email = COALESCE($4, email),
           senha_hash = $5,
           perfil_id = COALESCE($6, perfil_id),
           setor_id = COALESCE($7, setor_id),
           pode_atender = COALESCE($8, pode_atender),
           cargo = COALESCE($9, cargo),
           ativo = COALESCE($10, ativo),
           trocar_senha = COALESCE($11, trocar_senha),
           updated_at = NOW()
       WHERE id = $12
       RETURNING id, nome, re, login, email, cargo, ativo, pode_atender, trocar_senha, updated_at`, [
            nome ? nome.trim() : null,
            re ? re.trim() : null,
            login ? login.trim().toLowerCase() : null,
            email !== undefined ? email : null,
            senhaHash,
            perfil_id || null,
            setor_id || null,
            pode_atender !== undefined ? pode_atender : null,
            cargo !== undefined ? cargo : null,
            ativo !== undefined ? ativo : null,
            deveTrocarSenha,
            id,
        ]);
        if (Array.isArray(grupos)) {
            await syncUserGroups(id, grupos);
        }
        const { senha_hash: _hash, ...currentSafe } = current; // nunca registrar o hash da senha na auditoria
        await (0, audit_js_1.logAudit)(req, req.user.id, 'edicao_usuario', 'usuarios', id, currentSafe, updated.rows[0]);
        if (novoPerfil && novoPerfil !== current.perfil_codigo) {
            await (0, audit_js_1.logAudit)(req, req.user.id, 'alteracao_perfil_usuario', 'usuarios', id, { perfil_codigo: current.perfil_codigo, perfil_id: current.perfil_id }, { perfil_codigo: novoPerfil, perfil_id });
        }
        return res.json({ user: updated.rows[0] });
    }
    catch (error) {
        console.error('Erro ao atualizar usuário:', error);
        return res.status(500).json({ error: 'Erro ao atualizar usuário' });
    }
}
/**
 * Redefinição administrativa de senha pelo Master.
 * Define senha provisória e exige troca no próximo acesso (trocar_senha = true).
 */
async function resetUserPassword(req, res) {
    try {
        const { id } = req.params;
        const { novaSenha = '123456' } = req.body;
        const currentRes = await (0, database_js_1.query)('SELECT id, nome, login, re FROM usuarios WHERE id = $1', [id]);
        if (currentRes.rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        const current = currentRes.rows[0];
        const salt = await bcryptjs_1.default.genSalt(10);
        const senhaHash = await bcryptjs_1.default.hash(novaSenha, salt);
        await (0, database_js_1.query)(`UPDATE usuarios 
       SET senha_hash = $1, trocar_senha = true, updated_at = NOW() 
       WHERE id = $2`, [senhaHash, id]);
        await (0, audit_js_1.logAudit)(req, req.user.id, 'redefinicao_senha_master', 'usuarios', id, null, {
            usuario: current.login,
            re: current.re,
            exige_troca: true,
        });
        return res.json({
            message: `Senha do colaborador ${current.nome} redefinida com sucesso para a credencial temporária. A troca de senha será exigida no próximo acesso.`,
            tempPassword: novaSenha,
        });
    }
    catch (error) {
        console.error('Erro ao redefinir senha do usuário:', error);
        return res.status(500).json({ error: 'Erro ao redefinir senha do colaborador' });
    }
}
