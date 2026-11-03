"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSectors = listSectors;
exports.createSector = createSector;
exports.updateSector = updateSector;
const database_js_1 = require("../../config/database.js");
const audit_js_1 = require("../../utils/audit.js");
async function listSectors(req, res) {
    try {
        const onlyActive = req.query.all !== 'true';
        const search = req.query.search ? String(req.query.search).trim() : null;
        let sql = `
      SELECT id, nome, sigla, eh_setor_atendimento, ativo, created_at
      FROM setores
      WHERE 1=1
    `;
        const params = [];
        if (onlyActive) {
            sql += ' AND ativo = true';
        }
        if (search) {
            params.push(`%${search}%`);
            sql += ` AND nome ILIKE $${params.length}`;
        }
        sql += ' ORDER BY nome ASC';
        const result = await (0, database_js_1.query)(sql, params);
        return res.json({ sectors: result.rows });
    }
    catch (error) {
        console.error('Erro ao listar setores:', error);
        return res.status(500).json({ error: 'Erro ao listar setores' });
    }
}
async function createSector(req, res) {
    try {
        const { nome, sigla, eh_setor_atendimento } = req.body;
        if (!nome || !nome.trim()) {
            return res.status(400).json({ error: 'Nome do setor é obrigatório' });
        }
        const trimmedNome = nome.trim();
        // Impedir criação de setores com nomes duplicados após normalização
        const checkDup = await (0, database_js_1.query)('SELECT id FROM setores WHERE LOWER(TRIM(nome)) = LOWER(TRIM($1))', [trimmedNome]);
        if (checkDup.rows.length > 0) {
            return res.status(400).json({ error: 'Já existe um setor cadastrado com este nome' });
        }
        // Gerar sigla técnica automática caso não fornecida
        const siglaTecnica = sigla?.trim().toUpperCase() ||
            trimmedNome
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '_')
                .replace(/_+/g, '_')
                .replace(/^_|_$/g, '')
                .slice(0, 45) ||
            'SETOR';
        const resDb = await (0, database_js_1.query)(`INSERT INTO setores (nome, sigla, eh_setor_atendimento, ativo)
       VALUES ($1, $2, $3, true)
       RETURNING *`, [trimmedNome, siglaTecnica, Boolean(eh_setor_atendimento)]);
        await (0, audit_js_1.logAudit)(req, req.user.id, 'criacao_setor', 'setores', resDb.rows[0].id, null, resDb.rows[0]);
        return res.status(201).json({ sector: resDb.rows[0] });
    }
    catch (error) {
        console.error('Erro ao criar setor:', error);
        return res.status(500).json({ error: 'Erro ao criar setor' });
    }
}
async function updateSector(req, res) {
    try {
        const { id } = req.params;
        const { nome, sigla, eh_setor_atendimento, ativo } = req.body;
        const currentRes = await (0, database_js_1.query)('SELECT * FROM setores WHERE id = $1', [id]);
        if (currentRes.rows.length === 0) {
            return res.status(404).json({ error: 'Setor não encontrado' });
        }
        const trimmedNome = nome ? nome.trim() : null;
        if (trimmedNome) {
            // Verificar se outro setor já usa esse nome
            const checkDup = await (0, database_js_1.query)('SELECT id FROM setores WHERE LOWER(TRIM(nome)) = LOWER(TRIM($1)) AND id != $2', [trimmedNome, id]);
            if (checkDup.rows.length > 0) {
                return res.status(400).json({ error: 'Já existe outro setor com este nome' });
            }
        }
        const updated = await (0, database_js_1.query)(`UPDATE setores
       SET nome = COALESCE($1, nome),
           sigla = COALESCE($2, sigla),
           eh_setor_atendimento = COALESCE($3, eh_setor_atendimento),
           ativo = COALESCE($4, ativo),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`, [
            trimmedNome,
            sigla ? sigla.trim().toUpperCase() : null,
            eh_setor_atendimento !== undefined ? Boolean(eh_setor_atendimento) : null,
            ativo !== undefined ? Boolean(ativo) : null,
            id,
        ]);
        await (0, audit_js_1.logAudit)(req, req.user.id, 'edicao_setor', 'setores', id, currentRes.rows[0], updated.rows[0]);
        return res.json({ sector: updated.rows[0] });
    }
    catch (error) {
        console.error('Erro ao atualizar setor:', error);
        return res.status(500).json({ error: 'Erro ao atualizar setor' });
    }
}
