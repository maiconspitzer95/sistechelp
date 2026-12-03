"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStatus = void 0;
exports.getQueueStats = getQueueStats;
exports.getMyAssignedStats = getMyAssignedStats;
exports.getMyAssignedTickets = getMyAssignedTickets;
exports.listTickets = listTickets;
exports.getTicket = getTicket;
exports.createTicket = createTicket;
exports.assignTicket = assignTicket;
exports.updateTicketStatus = updateTicketStatus;
exports.resolveTicket = resolveTicket;
exports.completeTicket = completeTicket;
exports.getTicketAttachment = getTicketAttachment;
const stock_routes_js_1 = require("../stock/stock.routes.js");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const attachments_js_1 = require("./attachments.js");
const database_js_1 = require("../../config/database.js");
const protocol_js_1 = require("../../utils/protocol.js");
const audit_js_1 = require("../../utils/audit.js");
const socket_js_1 = require("../../config/socket.js");
const groups_controller_js_1 = require("../groups/groups.controller.js");
function canAccessStaffQueue(user) {
    return (user.perfil_codigo === 'master' ||
        Boolean(user.pode_atender) ||
        ['tecnico', 'gestor'].includes(user.perfil_codigo));
}
// 1. Estatísticas da Fila Geral de Chamados por Grupo
async function getQueueStats(req, res) {
    try {
        const user = req.user;
        const { grupo_id } = req.query;
        if (!canAccessStaffQueue(user)) {
            return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
        }
        const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
        let groupFilter = '';
        const params = [];
        if (grupo_id) {
            if (!perms.isMaster && !perms.groupIds.includes(String(grupo_id))) {
                return res.status(403).json({ error: 'Acesso negado para este grupo de atendimento' });
            }
            params.push(grupo_id);
            groupFilter = ` AND c.grupo_atendimento_id = $${params.length}`;
        }
        else if (!perms.isMaster) {
            if (perms.groupIds.length === 0) {
                const emptyStats = {
                    aguardando_atendimento: 0,
                    em_atendimento: 0,
                    aguardando_usuario: 0,
                    alta_prioridade: 0,
                    resolvidos_hoje: 0,
                };
                return res.json({ ...emptyStats, stats: emptyStats });
            }
            params.push(perms.groupIds);
            groupFilter = ` AND c.grupo_atendimento_id = ANY($${params.length}::uuid[])`;
        }
        const statsSql = `
      SELECT
        COUNT(*) FILTER (WHERE c.tecnico_id IS NULL AND c.status IN ('aberto', 'em_triagem')) AS aguardando_atendimento,
        COUNT(*) FILTER (WHERE c.status = 'em_atendimento') AS em_atendimento,
        COUNT(*) FILTER (WHERE c.status = 'aguardando_usuario') AS aguardando_usuario,
        COUNT(*) FILTER (WHERE c.prioridade IN ('alta', 'urgente') AND c.status NOT IN ('resolvido', 'concluido', 'cancelado')) AS alta_prioridade,
        COUNT(*) FILTER (WHERE c.status IN ('resolvido', 'concluido') AND DATE(COALESCE(c.data_resolucao, c.updated_at)) = CURRENT_DATE) AS resolvidos_hoje
      FROM chamados c
      WHERE 1=1 ${groupFilter}
    `;
        const resStats = await (0, database_js_1.query)(statsSql, params);
        const r = resStats.rows[0] || {};
        const statsObj = {
            aguardando_atendimento: parseInt(r.aguardando_atendimento || '0', 10),
            em_atendimento: parseInt(r.em_atendimento || '0', 10),
            aguardando_usuario: parseInt(r.aguardando_usuario || '0', 10),
            alta_prioridade: parseInt(r.alta_prioridade || '0', 10),
            resolvidos_hoje: parseInt(r.resolvidos_hoje || '0', 10),
        };
        return res.json({ ...statsObj, stats: statsObj });
    }
    catch (error) {
        console.error('Erro ao buscar indicadores da fila:', error);
        return res.status(500).json({ error: 'Erro ao buscar indicadores da fila' });
    }
}
// 2. Indicadores Individuais de Meus Atendimentos
async function getMyAssignedStats(req, res) {
    try {
        const user = req.user;
        if (!canAccessStaffQueue(user)) {
            return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
        }
        const statsSql = `
      SELECT
        COUNT(*) FILTER (WHERE c.tecnico_id = $1 AND c.status = 'em_atendimento') as meus_em_atendimento,
        COUNT(*) FILTER (WHERE c.tecnico_id = $1 AND c.status = 'aguardando_usuario') as aguardando_usuario,
        COUNT(*) FILTER (WHERE c.tecnico_id = $1 AND c.status IN ('resolvido', 'concluido') AND DATE(COALESCE(c.data_resolucao, c.updated_at)) = CURRENT_DATE) as resolvidos_hoje,
        COUNT(*) FILTER (WHERE c.tecnico_id = $1 AND c.prazo_limite < NOW() AND c.status NOT IN ('resolvido', 'concluido', 'cancelado')) as em_atraso
      FROM chamados c
    `;
        const resStats = await (0, database_js_1.query)(statsSql, [user.id]);
        const r = resStats.rows[0] || {};
        const statsObj = {
            em_atendimento: parseInt(r.meus_em_atendimento || '0', 10),
            meus_em_atendimento: parseInt(r.meus_em_atendimento || '0', 10),
            aguardando_usuario: parseInt(r.aguardando_usuario || '0', 10),
            resolvidos_hoje: parseInt(r.resolvidos_hoje || '0', 10),
            em_atraso: parseInt(r.em_atraso || '0', 10),
        };
        return res.json({ ...statsObj, stats: statsObj });
    }
    catch (error) {
        console.error('Erro ao buscar indicadores individuais:', error);
        return res.status(500).json({ error: 'Erro ao buscar indicadores individuais' });
    }
}
// 3. Buscar Chamados Atribuídos ao Técnico Autenticado (Meus Atendimentos)
async function getMyAssignedTickets(req, res) {
    try {
        const user = req.user;
        const { aba = 'atuais', status, search, categoria_id, prioridade, page = '1', limit = '15', sort = 'prioridade' } = req.query;
        if (!user.pode_atender && !['master', 'gestor', 'tecnico'].includes(user.perfil_codigo)) {
            return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
        }
        const isHistorico = aba === 'historico';
        const pageNum = Math.max(1, parseInt(String(page)) || 1);
        const limitNum = Math.max(1, Math.min(100, parseInt(String(limit)) || 15));
        const offset = (pageNum - 1) * limitNum;
        const params = [user.id];
        let baseSql = `
      FROM chamados c
      JOIN categorias cat ON cat.id = c.categoria_id
      JOIN usuarios sol ON sol.id = c.solicitante_id
      LEFT JOIN setores setor_sol ON setor_sol.id = c.setor_solicitante_id
      LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
      LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
      WHERE 1=1
    `;
        if (!isHistorico) {
            // Aba Atendimentos Atuais: estritamente o técnico logado e chamado em andamento
            baseSql += ` AND c.tecnico_id = $1 AND c.status NOT IN ('concluido', 'cancelado')`;
            if (status && status !== 'todos') {
                params.push(status);
                baseSql += ` AND c.status = $${params.length}`;
            }
        }
        else {
            // Aba Histórico: chamados em que o técnico atuou (concluídos por ele OU transferidos para outro)
            baseSql += ` AND (
        (c.tecnico_id = $1 AND c.status IN ('concluido', 'resolvido'))
        OR EXISTS (
          SELECT 1 FROM atribuicoes_chamados ac
          WHERE ac.chamado_id = c.id
            AND (ac.tecnico_anterior_id = $1 OR ac.tecnico_novo_id = $1)
        )
      )`;
            if (status && status !== 'todos') {
                params.push(status);
                baseSql += ` AND c.status = $${params.length}`;
            }
        }
        if (categoria_id) {
            params.push(categoria_id);
            baseSql += ` AND c.categoria_id = $${params.length}`;
        }
        if (prioridade) {
            params.push(prioridade);
            baseSql += ` AND c.prioridade = $${params.length}`;
        }
        if (search) {
            params.push(`%${search}%`);
            baseSql += ` AND (c.protocolo ILIKE $${params.length} OR c.titulo ILIKE $${params.length} OR sol.nome ILIKE $${params.length} OR sol.re ILIKE $${params.length})`;
        }
        // Contagem total para paginação
        const countRes = await (0, database_js_1.query)(`SELECT COUNT(*) as total ${baseSql}`, params);
        const total = parseInt(countRes.rows[0]?.total || '0', 10);
        const totalPages = Math.ceil(total / limitNum) || 1;
        // Ordenação
        let orderBy = 'c.updated_at DESC';
        if (!isHistorico) {
            if (sort === 'prioridade') {
                orderBy = `
          CASE c.prioridade
            WHEN 'urgente' THEN 1
            WHEN 'alta' THEN 2
            WHEN 'media' THEN 3
            ELSE 4
          END ASC,
          mensagens_nao_lidas DESC,
          c.created_at DESC
        `;
            }
            else if (sort === 'sla') {
                orderBy = `c.prazo_limite ASC NULLS LAST, c.created_at DESC`;
            }
            else if (sort === 'antigos') {
                orderBy = `c.created_at ASC`;
            }
            else {
                orderBy = `mensagens_nao_lidas DESC, c.updated_at DESC`;
            }
        }
        else {
            orderBy = `c.updated_at DESC`;
        }
        const selectSql = `
      SELECT c.id, c.protocolo, c.prioridade, c.status, c.titulo, c.descricao, c.vnc_ou_ip,
             c.created_at, c.updated_at, c.prazo_limite, c.data_resolucao, c.data_conclusao,
             c.grupo_atendimento_id, ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
             cat.id as categoria_id, cat.nome as categoria_nome, cat.slug as categoria_slug, cat.icone as categoria_icone,
             sol.id as solicitante_id, sol.nome as solicitante_nome, sol.re as solicitante_re,
             setor_sol.id as setor_solicitante_id, setor_sol.nome as setor_solicitante_nome, setor_sol.sigla as setor_solicitante_sigla,
             tec.id as tecnico_id, tec.nome as tecnico_nome,
             (SELECT COUNT(*) FROM mensagens_chamados m WHERE m.chamado_id = c.id) as total_mensagens,
             (SELECT COUNT(*) FROM mensagens_chamados m WHERE m.chamado_id = c.id AND m.lida = false AND m.autor_id != $1) as mensagens_nao_lidas,
             (SELECT MAX(created_at) FROM mensagens_chamados m WHERE m.chamado_id = c.id) as ultima_mensagem_em,
             CASE
               WHEN c.tecnico_id = $1 AND c.status IN ('concluido', 'resolvido') THEN 'concluido_por_mim'
               WHEN c.tecnico_id != $1 AND EXISTS (SELECT 1 FROM atribuicoes_chamados ac WHERE ac.chamado_id = c.id AND ac.tecnico_anterior_id = $1) THEN 'transferido'
               WHEN c.tecnico_id = $1 THEN 'atual'
               ELSE 'participacao'
             END as tipo_participacao
      ${baseSql}
      ORDER BY ${orderBy}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;
        const selectParams = [...params, limitNum, offset];
        const result = await (0, database_js_1.query)(selectSql, selectParams);
        return res.json({
            tickets: result.rows,
            total,
            page: pageNum,
            totalPages,
            aba: isHistorico ? 'historico' : 'atuais',
        });
    }
    catch (error) {
        console.error('Erro ao listar atendimentos do técnico:', error);
        return res.status(500).json({ error: 'Erro ao listar atendimentos' });
    }
}
// 4. Função Principal para listar chamados (Fila de Atendimento Multissetorial)
async function listTickets(req, res) {
    try {
        const { status, categoria_id, prioridade, tecnico_id, setor_id, grupo_id, search, apenas_meus, periodo, sort = 'recentes', page = '1', limit = '15', } = req.query;
        const user = req.user;
        const pageNum = Math.max(1, parseInt(String(page)) || 1);
        const limitNum = Math.max(1, Math.min(100, parseInt(String(limit)) || 15));
        const offset = (pageNum - 1) * limitNum;
        const filterParams = [];
        let baseSql = `
      FROM chamados c
      JOIN categorias cat ON cat.id = c.categoria_id
      JOIN usuarios sol ON sol.id = c.solicitante_id
      LEFT JOIN setores setor_sol ON setor_sol.id = c.setor_solicitante_id
      LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
      LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
      WHERE 1=1
    `;
        // Regra de perfil: Colaborador comum (sem permissão de atendimento) ou aba Meus Chamados vê apenas seus próprios chamados
        if (!canAccessStaffQueue(user) || apenas_meus === 'true') {
            filterParams.push(user.id);
            baseSql += ` AND c.solicitante_id = $${filterParams.length}`;
        }
        else {
            // Usuário da equipe técnica de atendimento: filtrar por grupos autorizados
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            if (grupo_id) {
                if (!perms.isMaster && !perms.groupIds.includes(String(grupo_id))) {
                    return res.status(403).json({ error: 'Acesso negado para este grupo de atendimento' });
                }
                filterParams.push(grupo_id);
                baseSql += ` AND c.grupo_atendimento_id = $${filterParams.length}`;
            }
            else if (!perms.isMaster) {
                if (perms.groupIds.length === 0) {
                    return res.json({
                        tickets: [],
                        total: 0,
                        page: pageNum,
                        totalPages: 1,
                    });
                }
                filterParams.push(perms.groupIds);
                baseSql += ` AND c.grupo_atendimento_id = ANY($${filterParams.length}::uuid[])`;
            }
        }
        if (status && status !== 'todos') {
            if (status === 'nao_atribuidos') {
                baseSql += ` AND c.tecnico_id IS NULL AND c.status IN ('aberto', 'em_triagem')`;
            }
            else if (status === 'meus_atendimentos') {
                filterParams.push(user.id);
                baseSql += ` AND c.tecnico_id = $${filterParams.length}`;
            }
            else {
                filterParams.push(status);
                baseSql += ` AND c.status = $${filterParams.length}`;
            }
        }
        if (categoria_id) {
            filterParams.push(categoria_id);
            baseSql += ` AND c.categoria_id = $${filterParams.length}`;
        }
        if (prioridade) {
            filterParams.push(prioridade);
            baseSql += ` AND c.prioridade = $${filterParams.length}`;
        }
        if (tecnico_id) {
            if (tecnico_id === 'unassigned') {
                baseSql += ` AND c.tecnico_id IS NULL`;
            }
            else {
                filterParams.push(tecnico_id);
                baseSql += ` AND c.tecnico_id = $${filterParams.length}`;
            }
        }
        if (setor_id) {
            filterParams.push(setor_id);
            baseSql += ` AND c.setor_solicitante_id = $${filterParams.length}`;
        }
        if (periodo) {
            if (periodo === 'hoje') {
                baseSql += ` AND c.created_at >= CURRENT_DATE`;
            }
            else if (periodo === '7d') {
                baseSql += ` AND c.created_at >= NOW() - INTERVAL '7 days'`;
            }
            else if (periodo === '30d') {
                baseSql += ` AND c.created_at >= NOW() - INTERVAL '30 days'`;
            }
        }
        if (search) {
            filterParams.push(`%${search}%`);
            baseSql += ` AND (c.protocolo ILIKE $${filterParams.length} OR c.titulo ILIKE $${filterParams.length} OR sol.nome ILIKE $${filterParams.length} OR sol.re ILIKE $${filterParams.length})`;
        }
        // Contagem total para paginação
        const countRes = await (0, database_js_1.query)(`SELECT COUNT(*) as total ${baseSql}`, filterParams);
        const total = parseInt(countRes.rows[0]?.total || '0', 10);
        const totalPages = Math.ceil(total / limitNum) || 1;
        let orderBy = 'c.created_at DESC';
        if (sort === 'prioridade') {
            orderBy = `
        CASE c.prioridade
          WHEN 'urgente' THEN 1
          WHEN 'alta' THEN 2
          WHEN 'media' THEN 3
          ELSE 4
        END ASC, c.created_at DESC
      `;
        }
        else if (sort === 'sla') {
            orderBy = 'c.prazo_limite ASC NULLS LAST, c.created_at DESC';
        }
        else if (sort === 'antigos') {
            orderBy = 'c.created_at ASC';
        }
        else {
            orderBy = 'c.created_at DESC';
        }
        const unreadParamIndex = filterParams.length + 1;
        const limitParamIndex = filterParams.length + 2;
        const offsetParamIndex = filterParams.length + 3;
        const selectSql = `
      SELECT c.id, c.protocolo, c.prioridade, c.status, c.titulo, c.descricao, c.vnc_ou_ip,
             c.created_at, c.updated_at, c.prazo_limite, c.data_resolucao, c.data_conclusao,
             c.grupo_atendimento_id, ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
             cat.id as categoria_id, cat.nome as categoria_nome, cat.slug as categoria_slug, cat.icone as categoria_icone,
             sol.id as solicitante_id, sol.nome as solicitante_nome, sol.re as solicitante_re,
             setor_sol.id as setor_solicitante_id, setor_sol.nome as setor_solicitante_nome, setor_sol.sigla as setor_solicitante_sigla,
             tec.id as tecnico_id, tec.nome as tecnico_nome,
             (SELECT COUNT(*) FROM mensagens_chamados m WHERE m.chamado_id = c.id) as total_mensagens,
             (SELECT COUNT(*) FROM mensagens_chamados m WHERE m.chamado_id = c.id AND m.lida = false AND m.autor_id != $${unreadParamIndex}) as mensagens_nao_lidas,
             (SELECT MAX(created_at) FROM mensagens_chamados m WHERE m.chamado_id = c.id) as ultima_mensagem_em
      ${baseSql}
      ORDER BY ${orderBy}
      LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
    `;
        const selectParams = [...filterParams, user.id, limitNum, offset];
        const result = await (0, database_js_1.query)(selectSql, selectParams);
        return res.json({
            tickets: result.rows,
            total,
            page: pageNum,
            totalPages,
        });
    }
    catch (error) {
        console.error('Erro ao listar chamados:', error);
        return res.status(500).json({ error: 'Erro ao listar chamados' });
    }
}
// 5. Buscar chamado específico por ID ou Protocolo (Com Bloqueio Seguro de Grupo)
async function getTicket(req, res) {
    try {
        const { id } = req.params;
        const user = req.user;
        const sql = `
      SELECT c.*,
             cat.nome as categoria_nome, cat.slug as categoria_slug, cat.icone as categoria_icone, cat.sla_horas,
             ea.id as grupo_atendimento_id, ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
             sol.nome as solicitante_nome, sol.re as solicitante_re, sol.email as solicitante_email, sol.cargo as solicitante_cargo,
             setor_sol.nome as setor_solicitante_nome, setor_sol.sigla as setor_solicitante_sigla,
             tec.nome as tecnico_nome, tec.email as tecnico_email, tec.cargo as tecnico_cargo,
             rf.dados as formulario_dados, rf.colaboradores_acesso
      FROM chamados c
      JOIN categorias cat ON cat.id = c.categoria_id
      JOIN usuarios sol ON sol.id = c.solicitante_id
      LEFT JOIN setores setor_sol ON setor_sol.id = c.setor_solicitante_id
      LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
      LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
      LEFT JOIN respostas_formulario rf ON rf.chamado_id = c.id
      WHERE c.id::text = $1 OR c.protocolo = $1
    `;
        const result = await (0, database_js_1.query)(sql, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = result.rows[0];
        // Regra 1: Se for colaborador comum (sem permissão de atendimento), só pode visualizar o seu próprio chamado
        if (!canAccessStaffQueue(user) && ticket.solicitante_id !== user.id) {
            return res.status(403).json({ error: 'Você não possui permissão para visualizar este chamado' });
        }
        // Regra 2: Se for técnico/atendente e não for o próprio solicitante nem Master, deve pertencer ao grupo responsável ou ser o técnico atribuído
        if (canAccessStaffQueue(user) && ticket.solicitante_id !== user.id && user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                return res.status(403).json({ error: 'Acesso negado: este chamado pertence a outro grupo de atendimento' });
            }
        }
        // Buscar anexos vinculados ao chamado
        const anexosRes = await (0, database_js_1.query)(`SELECT a.id, a.chamado_id, a.nome_original, a.nome_arquivo, a.mime_type, a.tamanho_bytes, a.created_at,
              u.nome as enviado_por_nome
       FROM anexos a
       LEFT JOIN usuarios u ON u.id = a.enviado_por_id
       WHERE a.chamado_id = $1
       ORDER BY a.created_at ASC`, [ticket.id]);
        ticket.anexos = anexosRes.rows;
        // Buscar histórico de eventos
        const histRes = await (0, database_js_1.query)(`SELECT h.*, u.nome as usuario_nome
       FROM historico_chamados h
       LEFT JOIN usuarios u ON u.id = h.usuario_id
       WHERE h.chamado_id = $1
       ORDER BY h.created_at ASC`, [ticket.id]);
        ticket.historico = histRes.rows;
        // Buscar avaliação caso exista
        const avalRes = await (0, database_js_1.query)('SELECT * FROM avaliacoes WHERE chamado_id = $1', [ticket.id]);
        ticket.avaliacao = avalRes.rows[0] || null;
        return res.json({ ticket });
    }
    catch (error) {
        console.error('Erro ao buscar detalhes do chamado:', error);
        return res.status(500).json({ error: 'Erro ao buscar detalhes do chamado' });
    }
}
// 6. Criar novo chamado com Encaminhamento Automático por Grupo no Backend
async function createTicket(req, res) {
    const files = req.files || [];
    try {
        const user = req.user;
        let { categoria_id, titulo, descricao, prioridade, vnc_ou_ip, setor_solicitante_id, respostas, dados_formulario, colaboradores_acesso } = req.body;
        if (!respostas && dados_formulario) {
            respostas = dados_formulario;
        }
        if (typeof respostas === 'string') {
            try {
                respostas = JSON.parse(respostas);
            }
            catch {
                respostas = {};
            }
        }
        if (typeof colaboradores_acesso === 'string') {
            try {
                colaboradores_acesso = JSON.parse(colaboradores_acesso);
            }
            catch {
                colaboradores_acesso = [];
            }
        }
        if (categoria_id && (await (0, database_js_1.query)("SELECT 1 FROM categorias WHERE id=$1 AND slug='pedidos'", [categoria_id])).rowCount) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Utilize o formulário de Pedidos para informar os materiais.' });
        }
        // Validar limites e integridade dos arquivos anexados
        if (files.length > 5) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Você pode anexar no máximo 5 imagens por chamado' });
        }
        for (const file of files) {
            if (file.size > 10 * 1024 * 1024) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({
                    error: `O arquivo "${file.originalname}" ultrapassa o limite de 10 MB permitido`,
                });
            }
            if (!(0, attachments_js_1.isValidImageMagicBytes)(file.path)) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({
                    error: `O arquivo "${file.originalname}" não é uma imagem válida (PNG, JPG, JPEG ou WEBP)`,
                });
            }
        }
        if (!categoria_id) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Categoria é obrigatória' });
        }
        // Buscar SLA, setor e GRUPO RESPONSÁVEL configurado no PostgreSQL para esta categoria
        const catRes = await (0, database_js_1.query)(`
      SELECT c.id, c.slug, c.sla_horas, c.setor_responsavel_id, c.grupo_atendimento_id, ea.nome as grupo_nome
      FROM categorias c
      LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
      WHERE c.id = $1
    `, [categoria_id]);
        if (catRes.rows.length === 0) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Categoria inválida' });
        }
        const cat = catRes.rows[0];
        if (!cat.grupo_atendimento_id) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Categoria sem grupo de atendimento configurado' });
        }
        const isLoginRequest = cat.slug === 'solicitar-login' || (Array.isArray(colaboradores_acesso) && colaboradores_acesso.length > 0);
        const isRelatorioRequest = cat.slug === 'relatorio';
        const isNovoSoftwareRequest = cat.slug === 'novo-programa';
        const isMarketingRequest = cat.slug === 'marketing';
        const isManutencaoRequest = cat.slug === 'manutencao';
        let finalTitulo = titulo ? titulo.trim() : '';
        let finalDescricao = descricao ? descricao.trim() : '';
        if (isLoginRequest) {
            if (!Array.isArray(colaboradores_acesso) || colaboradores_acesso.length === 0) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Informe ao menos um colaborador para a solicitação de login' });
            }
            for (let i = 0; i < colaboradores_acesso.length; i++) {
                const c = colaboradores_acesso[i];
                if (!c.nome || !c.nome.trim() || !c.re || !c.re.trim() || !c.setor || !c.setor.trim()) {
                    return res.status(400).json({
                        error: `Preencha o Nome Completo, R.E. e Setor do colaborador #${i + 1}`,
                    });
                }
            }
            if (colaboradores_acesso.length === 1) {
                finalTitulo = `Solicitação de Login — ${colaboradores_acesso[0].nome.trim()}`;
            }
            else {
                finalTitulo = `Solicitação de Login — ${colaboradores_acesso.length} colaboradores`;
            }
            const descLinhas = [
                'Solicitação de liberação de login e acessos aos sistemas:',
                ...colaboradores_acesso.map((c, idx) => {
                    const cargo = c.cargo && c.cargo.trim() ? ` — Cargo: ${c.cargo.trim()}` : '';
                    return `• Colaborador ${idx + 1}: ${c.nome.trim()} (R.E.: ${c.re.trim()}) — Setor: ${c.setor.trim()}${cargo}`;
                }),
            ];
            finalDescricao = descLinhas.join('\n');
        }
        else if (isRelatorioRequest) {
            const resp = respostas || {};
            const tituloRel = (resp.titulo_relatorio || finalTitulo || '').trim();
            const sistOrigem = (resp.sistema_origem || '').trim();
            const necessidades = (resp.necessidades_relatorio || '').trim();
            const filtros = (resp.filtros_necessarios || '').trim();
            if (!tituloRel) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Por favor, informe o título do relatório' });
            }
            if (!sistOrigem) {
                return res.status(400).json({ error: 'Por favor, informe o sistema ou módulo de origem dos dados' });
            }
            if (!necessidades) {
                return res.status(400).json({ error: 'Por favor, descreva o que é necessário para o relatório' });
            }
            finalTitulo = tituloRel;
            finalDescricao = [
                'ESPECIFICAÇÕES DO RELATÓRIO',
                `• Título do Relatório: ${tituloRel}`,
                `• Sistema ou Módulo de Origem dos Dados: ${sistOrigem}`,
                '',
                'O que é necessário para o relatório:',
                necessidades,
                '',
                'Filtros Necessários:',
                filtros || 'Nenhum filtro específico informado',
            ].join('\n');
        }
        else if (isNovoSoftwareRequest) {
            const resp = respostas || {};
            const descSoftware = (resp.descreva_software || '').trim();
            const procAtual = (resp.processo_atual || '').trim();
            const benefEsperados = (resp.beneficios_esperados || '').trim();
            if (!descSoftware) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Por favor, descreva o novo software' });
            }
            if (!procAtual) {
                return res.status(400).json({ error: 'Por favor, explique como o processo funciona atualmente' });
            }
            if (!benefEsperados) {
                return res.status(400).json({ error: 'Por favor, descreva os benefícios esperados para a Santa Casa' });
            }
            const cleanProposta = descSoftware.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
            const resumo = cleanProposta.length > 60 ? cleanProposta.substring(0, 57).trim() + '...' : cleanProposta;
            finalTitulo = `Solicitação de Novo Software — ${resumo || 'Nova Proposta'}`;
            finalDescricao = [
                'PROPOSTA DE NOVO SOFTWARE',
                '',
                'Descreva o Novo Software:',
                descSoftware,
                '',
                'Como o Processo Funciona Atualmente:',
                procAtual,
                '',
                'Benefícios Esperados para a Santa Casa:',
                benefEsperados,
            ].join('\n');
        }
        else if (isMarketingRequest) {
            if (!finalTitulo || !finalDescricao) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Título e descrição da solicitação são obrigatórios para Comunicação e Marketing' });
            }
        }
        else if (isManutencaoRequest) {
            if (!finalTitulo || !finalDescricao) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Título e descrição detalhada do problema/localização são obrigatórios para Manutenção' });
            }
        }
        else {
            if (!finalTitulo || !finalDescricao) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Por favor, informe o título e a descrição do problema' });
            }
            // Validação dinâmica para Software (opcional, mas se fornecido deve estar ativo)
            if (cat.slug === 'software') {
                const sistemaProblema = respostas?.sistema_problema;
                if (sistemaProblema && typeof sistemaProblema === 'string' && sistemaProblema.trim()) {
                    const optRes = await (0, database_js_1.query)(`SELECT o.id, o.ativo 
             FROM opcoes_campo_formulario o
             JOIN campos_formulario cf ON cf.id = o.campo_id
             JOIN formularios f ON f.id = cf.formulario_id
             JOIN categorias c ON c.id = f.categoria_id
             WHERE c.slug = 'software' AND cf.nome_campo = 'sistema_problema' AND o.nome = $1`, [sistemaProblema.trim()]);
                    if (optRes.rows.length === 0 || !optRes.rows[0].ativo) {
                        (0, attachments_js_1.cleanupUploadedFiles)(files);
                        return res.status(400).json({
                            error: `A opção de sistema ou módulo "${sistemaProblema}" foi desativada ou não está mais disponível para novas solicitações. Por favor, selecione uma opção ativa.`,
                        });
                    }
                }
            }
            // Validação dinâmica para Hardware e Rede (campo obrigatório e deve estar ativo)
            if (cat.slug === 'hardware-rede') {
                const tipoEquipamento = respostas?.tipo_equipamento;
                if (!tipoEquipamento || typeof tipoEquipamento !== 'string' || !tipoEquipamento.trim()) {
                    (0, attachments_js_1.cleanupUploadedFiles)(files);
                    return res.status(400).json({
                        error: 'O tipo de equipamento ou serviço é obrigatório para Hardware e Rede',
                    });
                }
                const optRes = await (0, database_js_1.query)(`SELECT o.id, o.ativo 
           FROM opcoes_campo_formulario o
           JOIN campos_formulario cf ON cf.id = o.campo_id
           JOIN formularios f ON f.id = cf.formulario_id
           JOIN categorias c ON c.id = f.categoria_id
           WHERE c.slug = 'hardware-rede' AND cf.nome_campo = 'tipo_equipamento' AND o.nome = $1`, [tipoEquipamento.trim()]);
                if (optRes.rows.length === 0 || !optRes.rows[0].ativo) {
                    (0, attachments_js_1.cleanupUploadedFiles)(files);
                    return res.status(400).json({
                        error: `A opção de equipamento ou serviço "${tipoEquipamento}" foi desativada ou não está mais disponível para novas solicitações. Por favor, selecione uma opção ativa.`,
                    });
                }
            }
        }
        const protocolo = await (0, protocol_js_1.generateProtocol)();
        const setorSolicitante = setor_solicitante_id || user.setor_id;
        if (!setorSolicitante) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Por favor, selecione o setor solicitante' });
        }
        // Validar formato UUID do setor solicitante
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(setorSolicitante)) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'ID do setor solicitante inválido' });
        }
        // Validar existência e status ativo do setor no banco de dados
        const sectorRes = await (0, database_js_1.query)('SELECT id, nome, ativo FROM setores WHERE id = $1', [setorSolicitante]);
        if (sectorRes.rows.length === 0) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Setor solicitante não encontrado' });
        }
        if (!sectorRes.rows[0].ativo) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'O setor solicitante selecionado está inativo' });
        }
        const prioridadeFinal = prioridade || 'media';
        // Calcular prazo limite baseado no SLA
        const prazoLimite = new Date();
        prazoLimite.setHours(prazoLimite.getHours() + (cat.sla_horas || 24));
        // VNC e patrimônio não se aplicam a Login, Relatório, Novo Software, Marketing ou Manutenção
        const isNoVnc = isLoginRequest || isRelatorioRequest || isNovoSoftwareRequest || isMarketingRequest || isManutencaoRequest;
        const vncFinal = isNoVnc ? null : (vnc_ou_ip ? vnc_ou_ip.trim() : null);
        // Inserir chamado com grupo_atendimento_id associado categoricamente pelo backend
        const insertRes = await (0, database_js_1.query)(`INSERT INTO chamados (
        protocolo, categoria_id, setor_solicitante_id, setor_atendimento_id,
        solicitante_id, prioridade, status, titulo, descricao, vnc_ou_ip, prazo_limite,
        grupo_atendimento_id
      ) VALUES ($1, $2, $3, $4, $5, $6, 'aberto', $7, $8, $9, $10, $11)
      RETURNING *`, [
            protocolo,
            categoria_id,
            setorSolicitante,
            cat.setor_responsavel_id,
            user.id,
            prioridadeFinal,
            finalTitulo,
            finalDescricao,
            vncFinal,
            prazoLimite,
            cat.grupo_atendimento_id,
        ]);
        const ticket = insertRes.rows[0];
        // Inserir anexos no PostgreSQL vinculados ao chamado
        if (files.length > 0) {
            for (const file of files) {
                await (0, database_js_1.query)(`INSERT INTO anexos (
            chamado_id, nome_original, nome_arquivo, caminho, mime_type, tamanho_bytes, enviado_por_id
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [
                    ticket.id,
                    file.originalname,
                    file.filename,
                    path_1.default.join('uploads', 'attachments', file.filename),
                    file.mimetype,
                    file.size,
                    user.id,
                ]);
            }
        }
        // Inserir respostas dinâmicas caso fornecidas
        if (respostas || colaboradores_acesso) {
            await (0, database_js_1.query)(`INSERT INTO respostas_formulario (chamado_id, dados, colaboradores_acesso)
         VALUES ($1, $2, $3)`, [
                ticket.id,
                JSON.stringify(respostas || {}),
                JSON.stringify(colaboradores_acesso || []),
            ]);
        }
        // Inserir evento de abertura no histórico
        await (0, database_js_1.query)(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_novo)
       VALUES ($1, $2, 'abertura', 'Chamado aberto pelo colaborador', 'aberto')`, [ticket.id, user.id]);
        // Mensagem inicial no chat
        await (0, database_js_1.query)(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'texto', false, true)`, [ticket.id, user.id, finalDescricao]);
        // Notificação interna restrita aos atendentes autorizados do grupo responsável
        if (cat.grupo_atendimento_id) {
            await (0, database_js_1.query)(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         SELECT ue.usuario_id, $1::uuid, 'Novo chamado aberto', 'Chamado ' || $2 || ' foi aberto por ' || $3, 'chamado_criado', '/technician/tickets/' || $1::text
         FROM usuarios_equipes ue
         JOIN usuarios u ON u.id = ue.usuario_id
         WHERE ue.equipe_id = $4 AND ue.ativo = true AND u.ativo = true AND u.id != $5`, [ticket.id, ticket.protocolo, user.nome, cat.grupo_atendimento_id, user.id]);
        }
        await (0, audit_js_1.logAudit)(req, user.id, 'abertura_chamado', 'chamados', ticket.id, null, {
            protocolo: ticket.protocolo,
            grupo_id: cat.grupo_atendimento_id,
            categoria: cat.slug,
        });
        // Transmissão via Socket.IO restrita ao grupo responsável, Master e solicitante
        (0, socket_js_1.emitQueueUpdated)({
            action: 'novo_chamado',
            ticketId: ticket.id,
            grupo_id: cat.grupo_atendimento_id,
            categoria_slug: cat.slug,
        }, { grupoId: cat.grupo_atendimento_id, userIds: [user.id] });
        return res.status(201).json({ ticket });
    }
    catch (error) {
        if (files && files.length > 0) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
        }
        console.error('Erro ao abrir chamado:', error);
        return res.status(500).json({ error: 'Erro ao abrir chamado' });
    }
}
// 7. Assumir ou Transferir chamado com concorrência atômica e validação de grupo
async function assignTicket(req, res) {
    try {
        const { id } = req.params;
        const { tecnico_id, motivo } = req.body;
        const user = req.user;
        if (!user.pode_atender && !['master', 'gestor', 'tecnico'].includes(user.perfil_codigo)) {
            return res.status(403).json({ error: 'Você não tem permissão para assumir ou transferir chamados' });
        }
        const ticketRes = await (0, database_js_1.query)('SELECT * FROM chamados WHERE id = $1', [id]);
        if (ticketRes.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        // Validação de Permissão de Grupo: Atendentes só podem assumir chamados do seu grupo
        if (!canAccessStaffQueue(user)) {
            return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
        }
        if (user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            if (!ticket.grupo_atendimento_id || !perms.groupIds.includes(ticket.grupo_atendimento_id)) {
                return res.status(403).json({ error: 'Você não tem permissão para atuar em chamados deste grupo' });
            }
        }
        const isTransfer = Boolean(tecnico_id && tecnico_id !== user.id);
        if (!isTransfer) {
            // ASSUMIR CHAMADO
            if (ticket.tecnico_id && ticket.tecnico_id !== user.id) {
                return res.status(409).json({ error: 'Este chamado já foi assumido por outro atendente.' });
            }
            const novoStatus = ['aberto', 'em_triagem'].includes(ticket.status) ? 'em_atendimento' : ticket.status;
            const updateRes = await (0, database_js_1.query)(`UPDATE chamados
         SET tecnico_id = $1, status = $2, updated_at = NOW()
         WHERE id = $3 AND (tecnico_id IS NULL OR tecnico_id = $1)
         RETURNING *`, [user.id, novoStatus, id]);
            if (updateRes.rows.length === 0) {
                return res.status(409).json({ error: 'Este chamado já foi assumido por outro atendente.' });
            }
            const tecNome = user.nome;
            await (0, database_js_1.query)(`INSERT INTO atribuicoes_chamados (chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo)
         VALUES ($1, $2, $3, $4, $5)`, [id, ticket.tecnico_id, user.id, user.id, motivo || 'Chamado assumido na fila de atendimento']);
            await (0, database_js_1.query)(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
         VALUES ($1, $2, 'atribuicao', $3, $4, $5)`, [id, user.id, `Chamado assumido pelo atendente ${tecNome}`, ticket.status, novoStatus]);
            await (0, database_js_1.query)(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
         VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, `Atendimento assumido por ${tecNome}.`]);
            await (0, database_js_1.query)(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         VALUES ($1, $2::uuid, 'Atendente atribuído ao seu chamado', 'O atendente ' || $3 || ' assumiu o atendimento do seu chamado ' || $4, 'tecnico_atribuido', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, id, tecNome, ticket.protocolo]);
            await (0, audit_js_1.logAudit)(req, user.id, 'assumir_chamado', 'chamados', id, { tecnico_anterior: ticket.tecnico_id }, { tecnico_novo: user.id });
            (0, socket_js_1.emitQueueUpdated)({
                action: 'assumir',
                ticketId: id,
                grupo_id: ticket.grupo_atendimento_id,
                tecnico_id: user.id,
                tecnico_nome: tecNome,
                status: novoStatus,
            }, { grupoId: ticket.grupo_atendimento_id, userIds: [ticket.solicitante_id, user.id] });
            const io = (0, socket_js_1.getSocketIO)();
            if (io) {
                io.to(`ticket_${id}`).emit('new_message', {
                    chamado_id: id,
                    tipo: 'sistema',
                    conteudo: `Atendimento assumido por ${tecNome}.`,
                    created_at: new Date().toISOString(),
                });
            }
            return res.json({
                message: 'Chamado assumido com sucesso',
                ticket: updateRes.rows[0],
            });
        }
        else {
            // TRANSFERIR CHAMADO
            const targetRes = await (0, database_js_1.query)(`SELECT u.id, u.nome, u.pode_atender, p.codigo as perfil_codigo
         FROM usuarios u
         JOIN perfis p ON p.id = u.perfil_id
         WHERE u.id = $1 AND u.ativo = true`, [tecnico_id]);
            if (targetRes.rows.length === 0) {
                return res.status(404).json({ error: 'Atendente de destino não encontrado' });
            }
            const targetTec = targetRes.rows[0];
            if (!targetTec.pode_atender && !['master', 'gestor', 'tecnico'].includes(targetTec.perfil_codigo)) {
                return res.status(400).json({ error: 'O usuário de destino não possui permissão de atendimento' });
            }
            // Validar que o técnico de destino pertence ao mesmo grupo do chamado (exceto Master)
            if (targetTec.perfil_codigo !== 'master' && ticket.grupo_atendimento_id) {
                const targetPerms = await (0, groups_controller_js_1.getUserGroupPermissions)(targetTec.id, targetTec.perfil_codigo);
                if (!targetPerms.groupIds.includes(ticket.grupo_atendimento_id)) {
                    return res.status(400).json({ error: 'O técnico de destino não pertence ao grupo de atendimento deste chamado' });
                }
            }
            const updateRes = await (0, database_js_1.query)(`UPDATE chamados
         SET tecnico_id = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`, [tecnico_id, id]);
            await (0, database_js_1.query)(`INSERT INTO atribuicoes_chamados (chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo)
         VALUES ($1, $2, $3, $4, $5)`, [id, ticket.tecnico_id, tecnico_id, user.id, motivo ? motivo.trim() : 'Transferência entre atendentes']);
            await (0, database_js_1.query)(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
         VALUES ($1, $2, 'transferencia', $3, $4, $4)`, [id, user.id, `Chamado transferido para ${targetTec.nome}. Motivo: ${motivo || 'Sem justificativa detalhada'}`, ticket.status]);
            await (0, database_js_1.query)(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
         VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, `Chamado transferido para ${targetTec.nome}.`]);
            await (0, database_js_1.query)(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         VALUES ($1, $2::uuid, 'Chamado transferido para você', 'O chamado ' || $3 || ' foi transferido para seu atendimento por ' || $4, 'chamado_transferido', '/technician/tickets/' || $2::text)`, [tecnico_id, id, ticket.protocolo, user.nome]);
            await (0, audit_js_1.logAudit)(req, user.id, 'transferir_chamado', 'chamados', id, { tecnico_anterior: ticket.tecnico_id }, { tecnico_novo: tecnico_id, motivo });
            (0, socket_js_1.emitQueueUpdated)({
                action: 'transferir',
                ticketId: id,
                grupo_id: ticket.grupo_atendimento_id,
                tecnico_id: targetTec.id,
                tecnico_anterior_id: ticket.tecnico_id,
                tecnico_novo_id: targetTec.id,
                tecnico_nome: targetTec.nome,
                status: ticket.status,
            }, {
                grupoId: ticket.grupo_atendimento_id,
                userIds: [ticket.solicitante_id, ticket.tecnico_id, targetTec.id],
            });
            const io = (0, socket_js_1.getSocketIO)();
            if (io) {
                io.to(`ticket_${id}`).emit('new_message', {
                    chamado_id: id,
                    tipo: 'sistema',
                    conteudo: `Chamado transferido para ${targetTec.nome}.`,
                    created_at: new Date().toISOString(),
                });
            }
            return res.json({
                message: 'Chamado transferido com sucesso',
                ticket: updateRes.rows[0],
            });
        }
    }
    catch (error) {
        console.error('Erro ao atribuir chamado:', error);
        return res.status(500).json({ error: 'Erro ao atribuir chamado' });
    }
}
// 8. Atualizar status do chamado
async function updateTicketStatus(req, res) {
    try {
        if (req.body.status === 'concluido' && (await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [req.params.id])).rowCount)
            return (0, stock_routes_js_1.completeOrder)(req, res);
        const { id } = req.params;
        const { status, motivo } = req.body;
        const user = req.user;
        if ((await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [id])).rowCount)
            return (0, stock_routes_js_1.updateOrderStatus)(req, res);
        const statusValidos = [
            'aberto',
            'em_triagem',
            'em_atendimento',
            'aguardando_usuario',
            'aguardando_terceiro',
            'resolvido',
            'concluido',
            'cancelado',
        ];
        if (!statusValidos.includes(status)) {
            return res.status(400).json({ error: 'Status informado é inválido' });
        }
        const ticketRes = await (0, database_js_1.query)('SELECT * FROM chamados WHERE id = $1', [id]);
        if (ticketRes.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        // Validação de acesso por grupo
        if (!canAccessStaffQueue(user) && ticket.solicitante_id !== user.id) {
            return res.status(403).json({ error: 'Acesso negado para modificar este chamado' });
        }
        if (user.perfil_codigo !== 'master' && ticket.solicitante_id !== user.id) {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                return res.status(403).json({ error: 'Acesso negado para modificar chamados de outro grupo' });
            }
        }
        await (0, database_js_1.query)(`UPDATE chamados SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
        await (0, database_js_1.query)(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
       VALUES ($1, $2, 'mudanca_status', $3, $4, $5)`, [id, user.id, motivo || `Status alterado para ${status}`, ticket.status, status]);
        await (0, database_js_1.query)(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'status_mudanca', false, true)`, [id, user.id, `Status do chamado atualizado para: ${status.replace('_', ' ').toUpperCase()}`]);
        (0, socket_js_1.emitQueueUpdated)({
            action: 'status_mudanca',
            ticketId: id,
            grupo_id: ticket.grupo_atendimento_id,
            tecnico_id: ticket.tecnico_id,
            status,
        }, { grupoId: ticket.grupo_atendimento_id, userIds: [ticket.solicitante_id, ticket.tecnico_id] });
        const io = (0, socket_js_1.getSocketIO)();
        if (io) {
            io.to(`ticket_${id}`).emit('new_message', {
                chamado_id: id,
                tipo: 'status_mudanca',
                conteudo: `Status do chamado atualizado para: ${status.replace('_', ' ').toUpperCase()}`,
                created_at: new Date().toISOString(),
            });
        }
        return res.json({ message: 'Status atualizado com sucesso', status });
    }
    catch (error) {
        console.error('Erro ao atualizar status:', error);
        return res.status(500).json({ error: 'Erro ao atualizar status' });
    }
}
// 9. Registrar Resolução do Chamado
async function resolveTicket(req, res) {
    try {
        if ((await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [req.params.id])).rowCount) {
            req.body.status = 'resolvido';
            req.body.motivo = req.body.solucao;
            return (0, stock_routes_js_1.updateOrderStatus)(req, res);
        }
        const { id } = req.params;
        const { solucao } = req.body;
        const user = req.user;
        if (!solucao || solucao.trim().length < 5) {
            return res.status(400).json({ error: 'Informe uma descrição clara da solução aplicada' });
        }
        const ticketRes = await (0, database_js_1.query)('SELECT * FROM chamados WHERE id = $1', [id]);
        if (ticketRes.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (!canAccessStaffQueue(user)) {
            return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
        }
        if (user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                return res.status(403).json({ error: 'Acesso negado para resolver chamados deste grupo' });
            }
        }
        await (0, database_js_1.query)(`UPDATE chamados
       SET status = 'resolvido', solucao = $1, data_resolucao = NOW(), updated_at = NOW()
       WHERE id = $2`, [solucao.trim(), id]);
        await (0, database_js_1.query)(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
       VALUES ($1, $2, 'resolucao', $3, $4, 'resolvido')`, [id, user.id, `Chamado marcado como resolvido: ${solucao.trim()}`, ticket.status]);
        await (0, database_js_1.query)(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, `Solução registrada pelo atendente: ${solucao.trim()}\n\nPor favor, confirme se o problema foi resolvido.`]);
        await (0, database_js_1.query)(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
       VALUES ($1, $2::uuid, 'Seu chamado foi resolvido', 'O chamado ' || $3 || ' foi marcado como resolvido. Por favor, confira e confirme a conclusão.', 'chamado_resolvido', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, id, ticket.protocolo]);
        (0, socket_js_1.emitQueueUpdated)({
            action: 'status_mudanca',
            ticketId: id,
            grupo_id: ticket.grupo_atendimento_id,
            tecnico_id: ticket.tecnico_id,
            status: 'resolvido',
        }, { grupoId: ticket.grupo_atendimento_id, userIds: [ticket.solicitante_id, ticket.tecnico_id] });
        const io = (0, socket_js_1.getSocketIO)();
        if (io) {
            io.to(`ticket_${id}`).emit('new_message', {
                chamado_id: id,
                tipo: 'sistema',
                conteudo: `Solução registrada pelo atendente: ${solucao.trim()}\n\nPor favor, confirme se o problema foi resolvido.`,
                created_at: new Date().toISOString(),
            });
        }
        return res.json({ message: 'Resolução registrada com sucesso' });
    }
    catch (error) {
        console.error('Erro ao registrar resolução:', error);
        return res.status(500).json({ error: 'Erro ao registrar resolução' });
    }
}
// 10. Confirmar Conclusão pelo Solicitante e Avaliar Atendimento
async function completeTicket(req, res) {
    try {
        if ((await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [req.params.id])).rowCount)
            return (0, stock_routes_js_1.completeOrder)(req, res);
        const { id } = req.params;
        const { nota, comentario } = req.body;
        const user = req.user;
        const ticketRes = await (0, database_js_1.query)('SELECT * FROM chamados WHERE id = $1', [id]);
        if (ticketRes.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        // O solicitante, gestor do grupo ou master pode concluir
        if (!canAccessStaffQueue(user) && ticket.solicitante_id !== user.id) {
            return res.status(403).json({ error: 'Você só pode concluir os seus próprios chamados' });
        }
        await (0, database_js_1.query)(`UPDATE chamados
       SET status = 'concluido', data_conclusao = NOW(), updated_at = NOW()
       WHERE id = $1`, [id]);
        if (nota && Number(nota) >= 1 && Number(nota) <= 5) {
            await (0, database_js_1.query)(`INSERT INTO avaliacoes (chamado_id, usuario_id, nota, comentario)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (chamado_id) DO UPDATE SET nota = EXCLUDED.nota, comentario = EXCLUDED.comentario`, [id, user.id, Number(nota), comentario ? comentario.trim() : null]);
        }
        await (0, database_js_1.query)(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
       VALUES ($1, $2, 'conclusao', 'Chamado confirmado e concluído pelo solicitante', $3, 'concluido')`, [id, user.id, ticket.status]);
        (0, socket_js_1.emitQueueUpdated)({
            action: 'status_mudanca',
            ticketId: id,
            grupo_id: ticket.grupo_atendimento_id,
            tecnico_id: ticket.tecnico_id,
            status: 'concluido',
        }, { grupoId: ticket.grupo_atendimento_id, userIds: [ticket.solicitante_id, ticket.tecnico_id] });
        const io = (0, socket_js_1.getSocketIO)();
        if (io) {
            io.to(`ticket_${id}`).emit('new_message', {
                chamado_id: id,
                tipo: 'sistema',
                conteudo: 'Chamado confirmado e concluído com sucesso.',
                created_at: new Date().toISOString(),
            });
        }
        return res.json({ message: 'Chamado concluído com sucesso. Obrigado pela avaliação!' });
    }
    catch (error) {
        console.error('Erro ao concluir chamado:', error);
        return res.status(500).json({ error: 'Erro ao concluir chamado' });
    }
}
exports.updateStatus = updateTicketStatus;
// 12. Obter ou baixar anexo de chamado com validação estrita de permissões
async function getTicketAttachment(req, res) {
    try {
        const { id, attachmentId } = req.params;
        const download = req.query.download === 'true' || req.path.endsWith('/download');
        const user = req.user;
        const anexoRes = await (0, database_js_1.query)(`SELECT a.*, c.solicitante_id, c.tecnico_id, c.grupo_atendimento_id, ea.slug as grupo_slug
       FROM anexos a
       JOIN chamados c ON c.id = a.chamado_id
       LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
       WHERE a.id = $1 AND (c.id::text = $2 OR c.protocolo = $2)`, [attachmentId, id]);
        if (anexoRes.rows.length === 0) {
            return res.status(404).json({ error: 'Anexo não encontrado' });
        }
        const anexo = anexoRes.rows[0];
        // Regras de permissão:
        // - Administrador Master: acesso total
        // - Solicitante do chamado: acesso aos seus anexos
        // - Atendentes autorizados do grupo responsável (ex: Comunicação e Marketing) ou técnico atribuído
        const isMaster = user.perfil_codigo === 'master';
        const isSolicitante = anexo.solicitante_id === user.id;
        if (!isMaster && !isSolicitante) {
            if (!canAccessStaffQueue(user)) {
                return res.status(403).json({
                    error: 'Acesso negado: você não possui permissão para acessar este anexo',
                });
            }
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            const isAssigned = anexo.tecnico_id === user.id;
            const inGroup = anexo.grupo_atendimento_id && perms.groupIds.includes(anexo.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                return res.status(403).json({
                    error: 'Acesso negado: este anexo pertence a outro grupo de atendimento',
                });
            }
        }
        const basePath = (0, attachments_js_1.getAttachmentsDir)();
        const filePath = path_1.default.resolve(basePath, anexo.nome_arquivo);
        if (!fs_1.default.existsSync(filePath)) {
            return res.status(404).json({ error: 'Arquivo do anexo não encontrado no servidor' });
        }
        res.setHeader('Content-Type', anexo.mime_type || 'image/png');
        const disposition = download ? 'attachment' : 'inline';
        res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(anexo.nome_original)}"`);
        res.setHeader('Cache-Control', 'private, max-age=86400');
        return res.sendFile(filePath);
    }
    catch (error) {
        console.error('Erro ao acessar anexo:', error);
        return res.status(500).json({ error: 'Erro ao carregar anexo' });
    }
}
