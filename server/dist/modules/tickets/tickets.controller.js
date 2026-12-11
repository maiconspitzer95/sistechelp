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
exports.returnTicketToQueue = returnTicketToQueue;
exports.updateTicketStatus = updateTicketStatus;
exports.completeTicket = completeTicket;
exports.resolveTicket = resolveTicket;
exports.rateTicket = rateTicket;
exports.reopenTicket = reopenTicket;
exports.getTicketAttachment = getTicketAttachment;
exports.exportTicketPdf = exportTicketPdf;
exports.reclassifyTicket = reclassifyTicket;
const stock_routes_js_1 = require("../stock/stock.routes.js");
const ticket_pdf_js_1 = require("./ticket.pdf.js");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const attachments_js_1 = require("./attachments.js");
const database_js_1 = require("../../config/database.js");
const protocol_js_1 = require("../../utils/protocol.js");
const audit_js_1 = require("../../utils/audit.js");
const socket_js_1 = require("../../config/socket.js");
const groups_controller_js_1 = require("../groups/groups.controller.js");
const schemaFeatures_js_1 = require("../../utils/schemaFeatures.js");
// Trechos de SQL com os dados de reunião (Agendamento de Salas), usados somente após a migration da integração
const REUNIAO_JOIN = 'LEFT JOIN chamados_agendamento cag ON cag.chamado_id = c.id';
const REUNIAO_CAMPOS_LISTA = `cag.suporte_previsto_para as reuniao_suporte_previsto_para, cag.reuniao_inicio, cag.reuniao_fim,
             cag.sala as reuniao_sala, cag.setor as reuniao_setor, cag.responsavel as reuniao_responsavel,
             cag.status_reserva as reuniao_status_reserva, cag.chave_origem as reuniao_chave_origem,`;
const REUNIAO_CAMPOS_DETALHE = `,
             cag.suporte_previsto_para as reuniao_suporte_previsto_para, cag.reuniao_inicio, cag.reuniao_fim,
             cag.sala as reuniao_sala, cag.setor as reuniao_setor, cag.responsavel as reuniao_responsavel,
             cag.pauta as reuniao_pauta, cag.suporte_descricao as reuniao_suporte_descricao,
             cag.status_reserva as reuniao_status_reserva, cag.chave_origem as reuniao_chave_origem,
             cag.antecedencia_minutos as reuniao_antecedencia_minutos, cag.suporte_solicitado as reuniao_suporte_solicitado`;
const sla_service_js_1 = require("./sla.service.js");
function canAccessStaffQueue(user) {
    return (user.perfil_codigo === 'master' ||
        Boolean(user.pode_atender) ||
        ['tecnico', 'desenvolvedor', 'gestor'].includes(user.perfil_codigo));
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
        COUNT(*) FILTER (WHERE c.status IN ('resolvido', 'concluido') AND DATE(COALESCE(c.data_conclusao, c.data_resolucao, c.updated_at)) = CURRENT_DATE) AS resolvidos_hoje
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
        COUNT(*) FILTER (WHERE c.tecnico_id = $1 AND c.status IN ('resolvido', 'concluido') AND DATE(COALESCE(c.data_conclusao, c.data_resolucao, c.updated_at)) = CURRENT_DATE) as resolvidos_hoje,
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
        const { aba = 'atuais', status, search, categoria_id, prioridade, area_manutencao, page = '1', limit = '15', sort = 'prioridade' } = req.query;
        if (!user.pode_atender && !['master', 'gestor', 'tecnico', 'desenvolvedor'].includes(user.perfil_codigo)) {
            return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
        }
        const isHistorico = aba === 'historico';
        const reuniao = await (0, schemaFeatures_js_1.temIntegracaoAgendamento)();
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
      ${reuniao ? REUNIAO_JOIN : ''}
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
        if (area_manutencao) {
            if (area_manutencao === 'nao_informado') {
                baseSql += ` AND cat.slug = 'manutencao' AND (c.area_manutencao IS NULL OR TRIM(c.area_manutencao) = '')`;
            }
            else {
                params.push(String(area_manutencao));
                baseSql += ` AND c.area_manutencao = $${params.length}`;
            }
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
      SELECT c.id, c.protocolo, c.prioridade, c.status, c.titulo, c.descricao, c.vnc_ou_ip, c.area_manutencao,
             c.created_at, c.updated_at, c.prazo_limite, c.data_resolucao, c.data_conclusao,
             c.grupo_atendimento_id, ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
             cat.id as categoria_id, cat.nome as categoria_nome, cat.slug as categoria_slug, cat.icone as categoria_icone,
             sol.id as solicitante_id, sol.nome as solicitante_nome, sol.re as solicitante_re,
             setor_sol.id as setor_solicitante_id, setor_sol.nome as setor_solicitante_nome, setor_sol.sigla as setor_solicitante_sigla,
             tec.id as tecnico_id, tec.nome as tecnico_nome,
             ${reuniao ? REUNIAO_CAMPOS_LISTA : ''}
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
        const { status, categoria_id, prioridade, tecnico_id, setor_id, grupo_id, area_manutencao, search, apenas_meus, periodo, sort = 'recentes', page = '1', limit = '15', } = req.query;
        const user = req.user;
        const reuniao = await (0, schemaFeatures_js_1.temIntegracaoAgendamento)();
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
      ${reuniao ? REUNIAO_JOIN : ''}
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
        if (area_manutencao) {
            if (area_manutencao === 'nao_informado') {
                baseSql += ` AND cat.slug = 'manutencao' AND (c.area_manutencao IS NULL OR TRIM(c.area_manutencao) = '')`;
            }
            else {
                filterParams.push(String(area_manutencao));
                baseSql += ` AND c.area_manutencao = $${filterParams.length}`;
            }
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
        else if (sort === 'reuniao' && reuniao) {
            orderBy = 'cag.suporte_previsto_para ASC NULLS LAST, c.created_at DESC';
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
      SELECT c.id, c.protocolo, c.prioridade, c.status, c.titulo, c.descricao, c.vnc_ou_ip, c.area_manutencao,
             c.created_at, c.updated_at, c.prazo_limite, c.data_resolucao, c.data_conclusao,
             c.grupo_atendimento_id, ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
             cat.id as categoria_id, cat.nome as categoria_nome, cat.slug as categoria_slug, cat.icone as categoria_icone,
             sol.id as solicitante_id, sol.nome as solicitante_nome, sol.re as solicitante_re,
             setor_sol.id as setor_solicitante_id, setor_sol.nome as setor_solicitante_nome, setor_sol.sigla as setor_solicitante_sigla,
             tec.id as tecnico_id, tec.nome as tecnico_nome,
             ${reuniao ? REUNIAO_CAMPOS_LISTA : ''}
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
        const reuniao = await (0, schemaFeatures_js_1.temIntegracaoAgendamento)();
        const user = req.user;
        const sql = `
      SELECT c.*,
             cat.nome as categoria_nome, cat.slug as categoria_slug, cat.icone as categoria_icone, cat.sla_horas,
             ea.id as grupo_atendimento_id, ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
             sol.nome as solicitante_nome, sol.re as solicitante_re, sol.email as solicitante_email, sol.cargo as solicitante_cargo,
             setor_sol.nome as setor_solicitante_nome, setor_sol.sigla as setor_solicitante_sigla,
             tec.nome as tecnico_nome, tec.email as tecnico_email, tec.cargo as tecnico_cargo,
             conc.nome as concluido_por_nome,
             reab.nome as ultimo_reaberto_por_nome,
             rf.dados as formulario_dados, rf.colaboradores_acesso${reuniao ? REUNIAO_CAMPOS_DETALHE : ''}
      FROM chamados c
      JOIN categorias cat ON cat.id = c.categoria_id
      JOIN usuarios sol ON sol.id = c.solicitante_id
      LEFT JOIN setores setor_sol ON setor_sol.id = c.setor_solicitante_id
      LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
      LEFT JOIN usuarios conc ON conc.id = c.concluido_por_id
      LEFT JOIN usuarios reab ON reab.id = c.ultimo_reaberto_por_id
      LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
      LEFT JOIN respostas_formulario rf ON rf.chamado_id = c.id
      ${reuniao ? REUNIAO_JOIN : ''}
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
        // Buscar histórico de reaberturas
        const reabRes = await (0, database_js_1.query)(`SELECT r.*, u.nome as usuario_nome, tec_ant.nome as tecnico_anterior_nome, tec_nov.nome as tecnico_atribuido_nome
       FROM chamados_reaberturas r
       LEFT JOIN usuarios u ON u.id = r.usuario_id
       LEFT JOIN usuarios tec_ant ON tec_ant.id = r.tecnico_anterior_id
       LEFT JOIN usuarios tec_nov ON tec_nov.id = r.tecnico_atribuido_id
       WHERE r.chamado_id = $1
       ORDER BY r.ciclo ASC`, [ticket.id]);
        ticket.reaberturas = reabRes.rows;
        // Buscar intervalo ativo e calcular resumo oficial de SLA
        const activeIvRes = await (0, database_js_1.query)(`SELECT id, chamado_id, tipo, tecnico_id, ciclo, inicio, NOW() as server_now
       FROM chamados_intervalos_tempo
       WHERE chamado_id = $1 AND fim IS NULL
       LIMIT 1`, [ticket.id]);
        const activeIv = activeIvRes.rows[0] || null;
        const serverNow = activeIv?.server_now ? new Date(activeIv.server_now) : new Date();
        ticket.sla = (0, sla_service_js_1.computeTicketSlaSummary)(ticket, activeIv, serverNow);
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
      SELECT c.id, c.slug, c.sla_horas, c.setor_responsavel_id, c.grupo_atendimento_id${(await (0, schemaFeatures_js_1.temIntegracaoAgendamento)()) ? ', c.uso_interno' : ''}, ea.nome as grupo_nome
      FROM categorias c
      LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
      WHERE c.id = $1
    `, [categoria_id]);
        if (catRes.rows.length === 0) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Categoria inválida' });
        }
        const cat = catRes.rows[0];
        if (cat.uso_interno) {
            (0, attachments_js_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ error: 'Esta categoria é aberta automaticamente por integração e não aceita abertura manual' });
        }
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
            const areaRaw = respostas?.area_manutencao ?? req.body.area_manutencao;
            const areaManutencao = typeof areaRaw === 'string' ? areaRaw.trim() : '';
            if (!areaManutencao) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({ error: 'Por favor, selecione a área de manutenção.' });
            }
            const areaOptRes = await (0, database_js_1.query)(`SELECT o.id, o.nome, o.ativo
         FROM opcoes_campo_formulario o
         JOIN campos_formulario cf ON cf.id = o.campo_id
         JOIN formularios f ON f.id = cf.formulario_id
         JOIN categorias c ON c.id = f.categoria_id
         WHERE c.slug = 'manutencao' AND cf.nome_campo = 'area_manutencao' AND LOWER(TRIM(o.nome)) = LOWER(TRIM($1))
         LIMIT 1`, [areaManutencao]);
            if (areaOptRes.rows.length === 0 || !areaOptRes.rows[0].ativo) {
                (0, attachments_js_1.cleanupUploadedFiles)(files);
                return res.status(400).json({
                    error: `A área de manutenção "${areaManutencao}" foi desativada ou não está disponível para novas solicitações. Por favor, selecione uma opção ativa.`,
                });
            }
            const areaNomeOficial = areaOptRes.rows[0].nome;
            if (!respostas || typeof respostas !== 'object') {
                respostas = { area_manutencao: areaNomeOficial };
            }
            else {
                respostas.area_manutencao = areaNomeOficial;
            }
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
        const areaManutencaoFinal = isManutencaoRequest && typeof respostas?.area_manutencao === 'string'
            ? respostas.area_manutencao.trim()
            : null;
        // Inserir chamado, intervalo de fila e registros iniciais em transação
        const client = await database_js_1.pool.connect();
        let ticket;
        try {
            await client.query('BEGIN');
            const insertRes = await client.query(`INSERT INTO chamados (
          protocolo, categoria_id, setor_solicitante_id, setor_atendimento_id,
          solicitante_id, prioridade, status, titulo, descricao, vnc_ou_ip, prazo_limite,
          grupo_atendimento_id, area_manutencao
        ) VALUES ($1, $2, $3, $4, $5, $6, 'aberto', $7, $8, $9, $10, $11, $12)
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
                areaManutencaoFinal,
            ]);
            ticket = insertRes.rows[0];
            // Iniciar imediatamente o tempo de espera na fila
            await (0, sla_service_js_1.openInterval)(client, ticket.id, 'fila', null, 1, new Date(ticket.created_at));
            // Inserir anexos no PostgreSQL vinculados ao chamado
            if (files.length > 0) {
                for (const file of files) {
                    await client.query(`INSERT INTO anexos (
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
                await client.query(`INSERT INTO respostas_formulario (chamado_id, dados, colaboradores_acesso)
           VALUES ($1, $2, $3)`, [
                    ticket.id,
                    JSON.stringify(respostas || {}),
                    JSON.stringify(colaboradores_acesso || []),
                ]);
            }
            // Inserir evento de abertura no histórico
            await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_novo)
         VALUES ($1, $2, 'abertura', 'Chamado aberto pelo colaborador', 'aberto')`, [ticket.id, user.id]);
            // Mensagem inicial no chat
            await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
         VALUES ($1, $2, $3, 'texto', false, true)`, [ticket.id, user.id, finalDescricao]);
            // Notificação interna restrita aos atendentes autorizados do grupo responsável
            if (cat.grupo_atendimento_id) {
                await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
           SELECT ue.usuario_id, $1::uuid, 'Novo chamado aberto', 'Chamado ' || $2 || ' foi aberto por ' || $3, 'chamado_criado', '/technician/tickets/' || $1::text
           FROM usuarios_equipes ue
           JOIN usuarios u ON u.id = ue.usuario_id
           WHERE ue.equipe_id = $4 AND ue.ativo = true AND u.ativo = true AND u.id != $5`, [ticket.id, ticket.protocolo, user.nome, cat.grupo_atendimento_id, user.id]);
            }
            await client.query('COMMIT');
        }
        catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        }
        finally {
            client.release();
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
    const { id } = req.params;
    const { tecnico_id, motivo, devolver_fila } = req.body;
    const user = req.user;
    if (devolver_fila === true || tecnico_id === null) {
        return returnTicketToQueue(req, res);
    }
    if (!user.pode_atender && !['master', 'gestor', 'tecnico', 'desenvolvedor'].includes(user.perfil_codigo)) {
        return res.status(403).json({ error: 'Você não tem permissão para assumir ou transferir chamados' });
    }
    if (!canAccessStaffQueue(user)) {
        return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
    }
    const client = await database_js_1.pool.connect();
    let clientReleased = false;
    const releaseClient = () => {
        if (!clientReleased) {
            clientReleased = true;
            client.release();
        }
    };
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query('SELECT * FROM chamados WHERE id = $1 FOR UPDATE', [id]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (['concluido', 'cancelado'].includes(ticket.status)) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Chamados concluídos ou cancelados não podem ser atribuídos sem reabertura.' });
        }
        if (user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo, client);
            if (!ticket.grupo_atendimento_id || !perms.groupIds.includes(ticket.grupo_atendimento_id)) {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Você não tem permissão para atuar em chamados deste grupo' });
            }
        }
        const isTransfer = Boolean(tecnico_id && tecnico_id !== user.id);
        if (!isTransfer) {
            // ASSUMIR CHAMADO
            if (ticket.tecnico_id && ticket.tecnico_id !== user.id) {
                await client.query('ROLLBACK');
                return res.status(409).json({ error: 'Este chamado já foi assumido por outro atendente.' });
            }
            const isFirstAssign = !ticket.data_primeira_atribuicao;
            const novoStatus = ['aberto', 'em_triagem'].includes(ticket.status) ? 'em_atendimento' : ticket.status;
            const updateRes = await client.query(`UPDATE chamados
         SET tecnico_id = $1, status = $2, destaque_tecnico = false, updated_at = NOW()
         WHERE id = $3 AND (tecnico_id IS NULL OR tecnico_id = $1)
         RETURNING *`, [user.id, novoStatus, id]);
            if (updateRes.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(409).json({ error: 'Este chamado já foi assumido por outro atendente.' });
            }
            await (0, sla_service_js_1.transitionSlaOnAssign)(client, ticket, user.id, true);
            const tecNome = user.nome;
            await client.query(`INSERT INTO atribuicoes_chamados (chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo)
         VALUES ($1, $2, $3, $4, $5)`, [id, ticket.tecnico_id, user.id, user.id, motivo || 'Chamado assumido na fila de atendimento']);
            await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
         VALUES ($1, $2, $3, $4, $5, $6)`, [id, user.id, isFirstAssign ? 'primeira_atribuicao' : 'atribuicao', `Chamado assumido pelo atendente ${tecNome}`, ticket.status, novoStatus]);
            await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
         VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, `Atendimento assumido por ${tecNome}.`]);
            await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         VALUES ($1, $2::uuid, 'Atendente atribuído ao seu chamado', 'O atendente ' || $3 || ' assumiu o atendimento do seu chamado ' || $4, 'tecnico_atribuido', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, id, tecNome, ticket.protocolo]);
            await client.query('COMMIT');
            releaseClient();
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
            const targetRes = await client.query(`SELECT u.id, u.nome, u.pode_atender, p.codigo as perfil_codigo
         FROM usuarios u
         JOIN perfis p ON p.id = u.perfil_id
         WHERE u.id = $1 AND u.ativo = true`, [tecnico_id]);
            if (targetRes.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Atendente de destino não encontrado' });
            }
            const targetTec = targetRes.rows[0];
            if (!targetTec.pode_atender && !['master', 'gestor', 'tecnico', 'desenvolvedor'].includes(targetTec.perfil_codigo)) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'O usuário de destino não possui permissão de atendimento' });
            }
            if (targetTec.perfil_codigo !== 'master' && ticket.grupo_atendimento_id) {
                const targetPerms = await (0, groups_controller_js_1.getUserGroupPermissions)(targetTec.id, targetTec.perfil_codigo, client);
                if (!targetPerms.groupIds.includes(ticket.grupo_atendimento_id)) {
                    await client.query('ROLLBACK');
                    return res.status(400).json({ error: 'O técnico de destino não pertence ao grupo de atendimento deste chamado' });
                }
            }
            const novoStatus = ['aberto', 'em_triagem'].includes(ticket.status) ? 'em_atendimento' : ticket.status;
            const updateRes = await client.query(`UPDATE chamados
         SET tecnico_id = $1, status = $2, destaque_tecnico = false, updated_at = NOW()
         WHERE id = $3
         RETURNING *`, [tecnico_id, novoStatus, id]);
            await (0, sla_service_js_1.transitionSlaOnAssign)(client, ticket, tecnico_id, false);
            await client.query(`INSERT INTO atribuicoes_chamados (chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo)
         VALUES ($1, $2, $3, $4, $5)`, [id, ticket.tecnico_id, tecnico_id, user.id, motivo ? motivo.trim() : 'Transferência entre atendentes']);
            await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, justificativa)
         VALUES ($1, $2, 'transferencia', $3, $4, $5, $6)`, [id, user.id, `Chamado transferido para ${targetTec.nome}. Motivo: ${motivo || 'Sem justificativa detalhada'}`, ticket.status, novoStatus, motivo ? motivo.trim() : null]);
            await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
         VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, `Chamado transferido para ${targetTec.nome}.`]);
            await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         VALUES ($1, $2::uuid, 'Chamado transferido para você', 'O chamado ' || $3 || ' foi transferido para seu atendimento por ' || $4, 'chamado_transferido', '/technician/tickets/' || $2::text)`, [tecnico_id, id, ticket.protocolo, user.nome]);
            await client.query('COMMIT');
            releaseClient();
            await (0, audit_js_1.logAudit)(req, user.id, 'transferir_chamado', 'chamados', id, { tecnico_anterior: ticket.tecnico_id }, { tecnico_novo: tecnico_id, motivo });
            (0, socket_js_1.emitQueueUpdated)({
                action: 'transferir',
                ticketId: id,
                grupo_id: ticket.grupo_atendimento_id,
                tecnico_id: targetTec.id,
                tecnico_anterior_id: ticket.tecnico_id,
                tecnico_novo_id: targetTec.id,
                tecnico_nome: targetTec.nome,
                status: novoStatus,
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
        await client.query('ROLLBACK');
        console.error('Erro ao atribuir chamado:', error);
        return res.status(500).json({ error: 'Erro ao atribuir chamado' });
    }
    finally {
        releaseClient();
    }
}
// 7b. Devolver chamado para a fila geral (sem técnico responsável)
async function returnTicketToQueue(req, res) {
    const { id } = req.params;
    const { motivo } = req.body;
    const user = req.user;
    if (!canAccessStaffQueue(user)) {
        return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
    }
    const client = await database_js_1.pool.connect();
    let clientReleased = false;
    const releaseClient = () => {
        if (!clientReleased) {
            clientReleased = true;
            client.release();
        }
    };
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query('SELECT * FROM chamados WHERE id = $1 FOR UPDATE', [id]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (['concluido', 'cancelado'].includes(ticket.status)) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Chamados concluídos ou cancelados não podem retornar à fila.' });
        }
        if (user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo, client);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Você não tem permissão para atuar em chamados deste grupo' });
            }
        }
        const motivoTexto = typeof motivo === 'string' && motivo.trim() ? motivo.trim() : 'Devolvido para a fila geral';
        const updateRes = await client.query(`UPDATE chamados
       SET tecnico_id = NULL, status = 'aberto', destaque_tecnico = false, updated_at = NOW()
       WHERE id = $1
       RETURNING *`, [id]);
        await (0, sla_service_js_1.transitionSlaOnReturnToQueue)(client, ticket, 'retorno_fila');
        await client.query(`INSERT INTO atribuicoes_chamados (chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo)
       VALUES ($1, $2, NULL, $3, $4)`, [id, ticket.tecnico_id, user.id, motivoTexto]);
        await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, justificativa)
       VALUES ($1, $2, 'retorno_fila', $3, $4, 'aberto', $5)`, [id, user.id, `Chamado devolvido para a fila geral por ${user.nome}.`, ticket.status, motivoTexto]);
        await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, `Chamado devolvido para a fila geral por ${user.nome}.`]);
        await client.query('COMMIT');
        releaseClient();
        await (0, audit_js_1.logAudit)(req, user.id, 'devolver_fila', 'chamados', id, { tecnico_anterior: ticket.tecnico_id, status_anterior: ticket.status }, { tecnico_novo: null, status_novo: 'aberto', motivo: motivoTexto });
        (0, socket_js_1.emitQueueUpdated)({
            action: 'retorno_fila',
            ticketId: id,
            grupo_id: ticket.grupo_atendimento_id,
            tecnico_id: null,
            status: 'aberto',
        }, { grupoId: ticket.grupo_atendimento_id, userIds: [ticket.solicitante_id, ticket.tecnico_id] });
        const io = (0, socket_js_1.getSocketIO)();
        if (io) {
            io.to(`ticket_${id}`).emit('new_message', {
                chamado_id: id,
                tipo: 'sistema',
                conteudo: `Chamado devolvido para a fila geral por ${user.nome}.`,
                created_at: new Date().toISOString(),
            });
        }
        return res.json({ message: 'Chamado devolvido para a fila geral', ticket: updateRes.rows[0] });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Erro ao devolver chamado para a fila:', error);
        return res.status(500).json({ error: 'Erro ao devolver chamado para a fila' });
    }
    finally {
        releaseClient();
    }
}
// 8. Atualizar status do chamado
async function updateTicketStatus(req, res) {
    const { id } = req.params;
    const { status, motivo } = req.body;
    const user = req.user;
    if (status === 'concluido' && (await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [id])).rowCount) {
        return (0, stock_routes_js_1.completeOrder)(req, res);
    }
    if ((await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [id])).rowCount) {
        return (0, stock_routes_js_1.updateOrderStatus)(req, res);
    }
    const statusValidos = [
        'aberto',
        'em_triagem',
        'em_atendimento',
        'aguardando_usuario',
        'aguardando_terceiro',
        'concluido',
        'cancelado',
    ];
    if (!statusValidos.includes(status)) {
        return res.status(400).json({ error: 'Status informado é inválido' });
    }
    const client = await database_js_1.pool.connect();
    let clientReleased = false;
    const releaseClient = () => {
        if (!clientReleased) {
            clientReleased = true;
            client.release();
        }
    };
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query('SELECT * FROM chamados WHERE id = $1 FOR UPDATE', [id]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        // Validação de acesso por grupo
        if (!canAccessStaffQueue(user) && ticket.solicitante_id !== user.id) {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: 'Acesso negado para modificar este chamado' });
        }
        if (user.perfil_codigo !== 'master' && ticket.solicitante_id !== user.id) {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo, client);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Acesso negado para modificar chamados de outro grupo' });
            }
        }
        if (ticket.status === 'concluido' && status !== 'concluido') {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Use a opção de reabertura para reabrir um chamado concluído.' });
        }
        if (status === 'concluido' || status === 'cancelado') {
            const closedAt = await (0, sla_service_js_1.transitionSlaOnComplete)(client, id, status);
            await client.query(`UPDATE chamados
         SET status = $1,
             data_conclusao = CASE WHEN $1::varchar = 'concluido' THEN $2 ELSE data_conclusao END,
             concluido_por_id = CASE WHEN $1::varchar = 'concluido' THEN $3 ELSE concluido_por_id END,
             destaque_tecnico = false,
             updated_at = NOW()
         WHERE id = $4`, [status, closedAt, user.id, id]);
        }
        else {
            await client.query(`UPDATE chamados SET status = $1, destaque_tecnico = false, updated_at = NOW() WHERE id = $2`, [status, id]);
            if (status === 'aguardando_usuario' || status === 'aguardando_terceiro') {
                await (0, sla_service_js_1.transitionSlaOnWaitRequester)(client, ticket);
            }
            else if (status === 'em_atendimento') {
                await (0, sla_service_js_1.transitionSlaOnRequesterReply)(client, ticket);
            }
            else if (status === 'aberto' || status === 'em_triagem') {
                if (!ticket.tecnico_id) {
                    await (0, sla_service_js_1.transitionSlaOnReturnToQueue)(client, ticket, 'mudanca_status_fila');
                }
            }
        }
        await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, justificativa)
       VALUES ($1, $2, 'mudanca_status', $3, $4, $5, $6)`, [id, user.id, motivo || `Status alterado para ${status}`, ticket.status, status, motivo || null]);
        await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'status_mudanca', false, true)`, [id, user.id, `Status do chamado atualizado para: ${status.replace('_', ' ').toUpperCase()}`]);
        await client.query('COMMIT');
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
        await client.query('ROLLBACK');
        console.error('Erro ao atualizar status:', error);
        return res.status(500).json({ error: 'Erro ao atualizar status' });
    }
    finally {
        releaseClient();
    }
}
// 9 & 10. Conclusão Definitiva do Chamado pelo Técnico (sem etapa intermediária aguardando solicitante)
async function completeTicket(req, res) {
    const { id } = req.params;
    if ((await (0, database_js_1.query)("SELECT 1 FROM chamados c JOIN categorias cat ON cat.id=c.categoria_id WHERE c.id=$1 AND cat.slug='pedidos'", [id])).rowCount) {
        return (0, stock_routes_js_1.completeOrder)(req, res);
    }
    const { solucao } = req.body;
    const user = req.user;
    if (!canAccessStaffQueue(user)) {
        return res.status(403).json({ error: 'Acesso restrito à equipe técnica de atendimento' });
    }
    const client = await database_js_1.pool.connect();
    let clientReleased = false;
    const releaseClient = () => {
        if (!clientReleased) {
            clientReleased = true;
            client.release();
        }
    };
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query('SELECT * FROM chamados WHERE id = $1 FOR UPDATE', [id]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo, client);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Acesso negado para concluir chamados deste grupo' });
            }
        }
        if (['concluido', 'cancelado'].includes(ticket.status)) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Este chamado já está concluído ou cancelado.' });
        }
        const solucaoFinal = typeof solucao === 'string' && solucao.trim().length > 0
            ? solucao.trim()
            : (ticket.solucao || '').trim();
        if (!solucaoFinal || solucaoFinal.length < 5) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Informe uma descrição clara da solução aplicada (mínimo 5 caracteres).' });
        }
        const closedAt = await (0, sla_service_js_1.transitionSlaOnComplete)(client, id, 'conclusao');
        const isReconclusion = Number(ticket.reaberturas_count || 0) > 0;
        const acaoHistorico = isReconclusion ? 'nova_conclusao' : 'conclusao';
        const updateRes = await client.query(`UPDATE chamados
       SET status = 'concluido',
           solucao = $1,
           data_resolucao = COALESCE(data_resolucao, $2),
           data_conclusao = $2,
           concluido_por_id = $3,
           destaque_tecnico = false,
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`, [solucaoFinal, closedAt, user.id, id]);
        await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
       VALUES ($1, $2, $3, $4, $5, 'concluido')`, [id, user.id, acaoHistorico, `Chamado concluído por ${user.nome}: ${solucaoFinal}`, ticket.status]);
        const sysMsg = `Solução registrada e chamado concluído por ${user.nome}: ${solucaoFinal}`;
        await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, sysMsg]);
        await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
       VALUES ($1, $2::uuid, 'Seu chamado foi concluído', 'O chamado ' || $3 || ' foi concluído por ' || $4 || '. Caso deseje, você pode avaliar o atendimento.', 'chamado_concluido', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, id, ticket.protocolo, user.nome]);
        await client.query('COMMIT');
        releaseClient();
        await (0, audit_js_1.logAudit)(req, user.id, 'concluir_chamado', 'chamados', id, { status_anterior: ticket.status }, { status_novo: 'concluido', concluido_por: user.id });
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
                conteudo: sysMsg,
                created_at: new Date().toISOString(),
            });
        }
        return res.json({ message: 'Chamado concluído com sucesso!', ticket: updateRes.rows[0] });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Erro ao concluir chamado:', error);
        return res.status(500).json({ error: 'Erro ao concluir chamado' });
    }
    finally {
        releaseClient();
    }
}
// Compatibilidade: /resolve também conclui definitivamente
async function resolveTicket(req, res) {
    return completeTicket(req, res);
}
// 10b. Avaliação de Satisfação Independente (não altera status nem SLA)
async function rateTicket(req, res) {
    try {
        const { id } = req.params;
        const { nota, comentario } = req.body;
        const user = req.user;
        const notaNum = Number(nota);
        if (!Number.isInteger(notaNum) || notaNum < 1 || notaNum > 5) {
            return res.status(400).json({ error: 'Informe uma nota válida de 1 a 5.' });
        }
        const ticketRes = await (0, database_js_1.query)('SELECT * FROM chamados WHERE id = $1', [id]);
        if (ticketRes.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (ticket.solicitante_id !== user.id && user.perfil_codigo !== 'master') {
            return res.status(403).json({ error: 'Somente o solicitante pode avaliar este chamado.' });
        }
        if (ticket.status !== 'concluido') {
            return res.status(400).json({ error: 'A avaliação só pode ser registrada após a conclusão do chamado.' });
        }
        const avalRes = await (0, database_js_1.query)(`INSERT INTO avaliacoes (chamado_id, usuario_id, nota, comentario)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (chamado_id) DO UPDATE SET nota = EXCLUDED.nota, comentario = EXCLUDED.comentario
       RETURNING *`, [id, user.id, notaNum, comentario ? String(comentario).trim() : null]);
        return res.json({ message: 'Avaliação registrada com sucesso. Obrigado pelo feedback!', avaliacao: avalRes.rows[0] });
    }
    catch (error) {
        console.error('Erro ao avaliar chamado:', error);
        return res.status(500).json({ error: 'Erro ao registrar avaliação' });
    }
}
// 11. Reabrir Chamado Concluído (com justificativa obrigatória)
async function reopenTicket(req, res) {
    const { id } = req.params;
    const { justificativa } = req.body;
    const user = req.user;
    const motivoLimpo = typeof justificativa === 'string' ? justificativa.trim() : '';
    if (motivoLimpo.length < 3) {
        return res.status(400).json({ error: 'Informe o motivo da reabertura (mínimo 3 caracteres).' });
    }
    const client = await database_js_1.pool.connect();
    let clientReleased = false;
    const releaseClient = () => {
        if (!clientReleased) {
            clientReleased = true;
            client.release();
        }
    };
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query('SELECT * FROM chamados WHERE id = $1 FOR UPDATE', [id]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (ticket.status !== 'concluido') {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Somente chamados concluídos podem ser reabertos.' });
        }
        // Permissão: solicitante original, técnico/gestor autorizado do grupo responsável, ou master
        const isOriginalRequester = ticket.solicitante_id === user.id;
        let isAuthorizedStaff = user.perfil_codigo === 'master';
        if (!isAuthorizedStaff && canAccessStaffQueue(user)) {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo, client);
            if (ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id)) {
                isAuthorizedStaff = true;
            }
        }
        if (!isOriginalRequester && !isAuthorizedStaff) {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: 'Você não tem permissão para reabrir este chamado.' });
        }
        // Verificar se o técnico anteriormente responsável continua ativo e autorizado
        let keepTechId = null;
        if (ticket.tecnico_id) {
            const techRes = await client.query(`SELECT u.id, u.ativo, u.pode_atender, p.codigo as perfil_codigo
         FROM usuarios u
         JOIN perfis p ON p.id = u.perfil_id
         WHERE u.id = $1`, [ticket.tecnico_id]);
            const prevTech = techRes.rows[0];
            if (prevTech && prevTech.ativo && (prevTech.pode_atender || ['master', 'gestor', 'tecnico', 'desenvolvedor'].includes(prevTech.perfil_codigo))) {
                if (prevTech.perfil_codigo === 'master' || !ticket.grupo_atendimento_id) {
                    keepTechId = prevTech.id;
                }
                else {
                    const prevPerms = await (0, groups_controller_js_1.getUserGroupPermissions)(prevTech.id, prevTech.perfil_codigo, client);
                    if (prevPerms.groupIds.includes(ticket.grupo_atendimento_id)) {
                        keepTechId = prevTech.id;
                    }
                }
            }
        }
        const newStatus = keepTechId ? 'em_atendimento' : 'aberto';
        const newReaberturasCount = Number(ticket.reaberturas_count || 0) + 1;
        const newCiclo = newReaberturasCount + 1;
        const updateRes = await client.query(`UPDATE chamados
       SET status = $1,
           tecnico_id = $2,
           reaberturas_count = $3,
           ultima_reabertura_em = NOW(),
           ultimo_reaberto_por_id = $4,
           destaque_tecnico = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`, [newStatus, keepTechId, newReaberturasCount, user.id, Boolean(keepTechId && isOriginalRequester), id]);
        await (0, sla_service_js_1.transitionSlaOnReopen)(client, id, keepTechId, newCiclo);
        await client.query(`INSERT INTO chamados_reaberturas
        (chamado_id, ciclo, usuario_id, justificativa, tecnico_anterior_id, tecnico_atribuido_id, status_anterior, status_novo)
       VALUES ($1, $2, $3, $4, $5, $6, 'concluido', $7)`, [id, newCiclo, user.id, motivoLimpo, ticket.tecnico_id, keepTechId, newStatus]);
        await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, justificativa)
       VALUES ($1, $2, 'reabertura', $3, 'concluido', $4, $5)`, [id, user.id, `Chamado reaberto por ${user.nome}. Motivo: ${motivoLimpo}`, newStatus, motivoLimpo]);
        const sysMsg = `Chamado reaberto por ${user.nome}.\nMotivo: ${motivoLimpo}`;
        await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'sistema', false, true)`, [id, user.id, sysMsg]);
        // Notificações aos envolvidos
        if (keepTechId && keepTechId !== user.id) {
            await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         VALUES ($1, $2::uuid, 'Chamado reaberto', 'O chamado ' || $3 || ' foi reaberto por ' || $4 || '. Motivo: ' || $5, 'chamado_reaberto', '/technician/tickets/' || $2::text)`, [keepTechId, id, ticket.protocolo, user.nome, motivoLimpo]);
        }
        else if (!keepTechId && ticket.grupo_atendimento_id) {
            await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         SELECT ue.usuario_id, $1::uuid, 'Chamado reaberto na fila', 'O chamado ' || $2 || ' foi reaberto por ' || $3 || ' e retornou à fila geral.', 'chamado_reaberto', '/technician/tickets/' || $1::text
         FROM usuarios_equipes ue
         JOIN usuarios u ON u.id = ue.usuario_id
         WHERE ue.equipe_id = $4 AND ue.ativo = true AND u.ativo = true AND u.id != $5`, [id, ticket.protocolo, user.nome, ticket.grupo_atendimento_id, user.id]);
        }
        if (ticket.solicitante_id !== user.id) {
            await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
         VALUES ($1, $2::uuid, 'Seu chamado foi reaberto', 'O chamado ' || $3 || ' foi reaberto por ' || $4 || '.', 'chamado_reaberto', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, id, ticket.protocolo, user.nome]);
        }
        await client.query('COMMIT');
        releaseClient();
        await (0, audit_js_1.logAudit)(req, user.id, 'reabrir_chamado', 'chamados', id, { status_anterior: 'concluido' }, { status_novo: newStatus, tecnico_id: keepTechId, justificativa: motivoLimpo, reaberturas_count: newReaberturasCount });
        (0, socket_js_1.emitQueueUpdated)({
            action: 'reabertura',
            ticketId: id,
            grupo_id: ticket.grupo_atendimento_id,
            tecnico_id: keepTechId,
            status: newStatus,
        }, { grupoId: ticket.grupo_atendimento_id, userIds: [ticket.solicitante_id, keepTechId, ticket.tecnico_id] });
        const io = (0, socket_js_1.getSocketIO)();
        if (io) {
            io.to(`ticket_${id}`).emit('new_message', {
                chamado_id: id,
                tipo: 'sistema',
                conteudo: sysMsg,
                created_at: new Date().toISOString(),
            });
        }
        return res.json({ message: 'Chamado reaberto com sucesso!', ticket: updateRes.rows[0] });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Erro ao reabrir chamado:', error);
        return res.status(500).json({ error: 'Erro ao reabrir chamado' });
    }
    finally {
        releaseClient();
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
// 11. Exportar Ordem de Serviço em PDF (qualquer categoria, respeitando permissão de visualização)
async function exportTicketPdf(req, res) {
    try {
        const { id } = req.params;
        const user = req.user;
        const result = await (0, database_js_1.query)(`SELECT c.*,
              cat.nome as categoria_nome, cat.slug as categoria_slug,
              ea.nome as grupo_atendimento_nome, ea.slug as grupo_atendimento_slug,
              sol.nome as solicitante_nome,
              setor_sol.nome as setor_solicitante_nome,
              tec.nome as tecnico_nome
       FROM chamados c
       JOIN categorias cat ON cat.id = c.categoria_id
       JOIN usuarios sol ON sol.id = c.solicitante_id
       LEFT JOIN setores setor_sol ON setor_sol.id = c.setor_solicitante_id
       LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
       LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
       WHERE c.id::text = $1 OR c.protocolo = $1`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = result.rows[0];
        if (!canAccessStaffQueue(user) && ticket.solicitante_id !== user.id) {
            return res.status(403).json({
                error: 'Acesso negado: você não possui permissão para exportar este chamado',
            });
        }
        if (canAccessStaffQueue(user) && ticket.solicitante_id !== user.id && user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                return res.status(403).json({ error: 'Acesso negado: este chamado pertence a outro grupo de atendimento' });
            }
        }
        const pdfBuffer = await (0, ticket_pdf_js_1.generateServiceOrderPdf)(ticket);
        const safeProto = String(ticket.protocolo || ticket.id).replace(/[^A-Za-z0-9._-]/g, '');
        const fileName = `OS-${safeProto}.pdf`;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        return res.send(pdfBuffer);
    }
    catch (error) {
        console.error('Erro ao exportar OS em PDF:', error);
        return res.status(500).json({ error: 'Erro ao gerar PDF da Ordem de Serviço' });
    }
}
// 12. Reclassificar categoria do chamado e transferir fila automaticamente
async function reclassifyTicket(req, res) {
    const user = req.user;
    if (!canAccessStaffQueue(user)) {
        return res.status(403).json({ error: 'Acesso negado: colaboradores não podem alterar a categoria do chamado' });
    }
    const { id } = req.params;
    const { nova_categoria_id, motivo, respostas: rawRespostas } = req.body;
    const motivoLimpo = typeof motivo === 'string' ? motivo.trim() : '';
    if (!nova_categoria_id || typeof nova_categoria_id !== 'string') {
        return res.status(400).json({ error: 'Selecione a nova categoria' });
    }
    if (!motivoLimpo) {
        return res.status(400).json({ error: 'Informe o motivo da alteração de categoria' });
    }
    const perms = user.perfil_codigo !== 'master'
        ? await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo)
        : null;
    const client = await database_js_1.pool.connect();
    let clientReleased = false;
    const releaseClient = () => {
        if (!clientReleased) {
            clientReleased = true;
            client.release();
        }
    };
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query(`SELECT c.*,
              cat.nome as categoria_nome, cat.slug as categoria_slug,
              ea.nome as grupo_nome, ea.slug as grupo_slug,
              tec.nome as tecnico_nome
       FROM chamados c
       JOIN categorias cat ON cat.id = c.categoria_id
       LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
       LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
       WHERE c.id::text = $1 OR c.protocolo = $1
       FOR UPDATE OF c`, [id]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        if (perms) {
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Acesso negado: este chamado pertence a outro grupo de atendimento' });
            }
        }
        if (['concluido', 'cancelado'].includes(ticket.status)) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                error: 'Chamados concluídos ou cancelados não podem ser reclassificados sem reabertura prévia.',
            });
        }
        if (ticket.categoria_id === nova_categoria_id) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'O chamado já pertence à categoria selecionada.' });
        }
        const newCatRes = await client.query(`SELECT cat.*, ea.nome as grupo_nome, ea.slug as grupo_slug
       FROM categorias cat
       LEFT JOIN equipes_atendimento ea ON ea.id = cat.grupo_atendimento_id
       WHERE cat.id = $1`, [nova_categoria_id]);
        if (newCatRes.rows.length === 0 || !newCatRes.rows[0].ativo) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'A categoria de destino não existe ou está inativa.' });
        }
        const newCat = newCatRes.rows[0];
        const incomingRespostas = rawRespostas && typeof rawRespostas === 'object' ? { ...rawRespostas } : {};
        let areaManutencaoFinal = ticket.area_manutencao || null;
        if (newCat.slug === 'manutencao') {
            const areaRaw = incomingRespostas.area_manutencao ?? req.body.area_manutencao;
            const areaTrim = typeof areaRaw === 'string' ? areaRaw.trim() : '';
            if (!areaTrim) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Por favor, selecione a área de manutenção.' });
            }
            const optRes = await client.query(`SELECT o.nome, o.ativo
         FROM opcoes_campo_formulario o
         JOIN campos_formulario cf ON cf.id = o.campo_id
         JOIN formularios f ON f.id = cf.formulario_id
         WHERE f.categoria_id = $1 AND cf.nome_campo = 'area_manutencao' AND LOWER(TRIM(o.nome)) = LOWER(TRIM($2))
         LIMIT 1`, [newCat.id, areaTrim]);
            if (optRes.rows.length === 0 || !optRes.rows[0].ativo) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'A área de manutenção selecionada está inativa ou inválida.' });
            }
            areaManutencaoFinal = optRes.rows[0].nome;
            incomingRespostas.area_manutencao = areaManutencaoFinal;
        }
        else if (newCat.slug === 'hardware-rede') {
            const equipRaw = incomingRespostas.tipo_equipamento ?? req.body.tipo_equipamento;
            if (typeof equipRaw === 'string' && equipRaw.trim()) {
                const optRes = await client.query(`SELECT o.nome, o.ativo
           FROM opcoes_campo_formulario o
           JOIN campos_formulario cf ON cf.id = o.campo_id
           JOIN formularios f ON f.id = cf.formulario_id
           WHERE f.categoria_id = $1 AND cf.nome_campo = 'tipo_equipamento' AND LOWER(TRIM(o.nome)) = LOWER(TRIM($2))
           LIMIT 1`, [newCat.id, equipRaw.trim()]);
                if (optRes.rows.length === 0 || !optRes.rows[0].ativo) {
                    await client.query('ROLLBACK');
                    return res.status(400).json({ error: 'O tipo de equipamento selecionado está inativo ou inválido.' });
                }
                incomingRespostas.tipo_equipamento = optRes.rows[0].nome;
            }
        }
        const oldGroupId = ticket.grupo_atendimento_id ? String(ticket.grupo_atendimento_id) : '';
        const newGroupId = newCat.grupo_atendimento_id ? String(newCat.grupo_atendimento_id) : '';
        const changedDepartment = oldGroupId !== newGroupId;
        const newTechId = changedDepartment ? null : ticket.tecnico_id;
        const newStatus = changedDepartment ? 'aberto' : ticket.status;
        const updatedRes = await client.query(`UPDATE chamados
       SET categoria_id = $1,
           grupo_atendimento_id = $2,
           setor_atendimento_id = $3,
           tecnico_id = $4,
           status = $5,
           area_manutencao = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`, [
            newCat.id,
            newCat.grupo_atendimento_id,
            newCat.setor_responsavel_id,
            newTechId,
            newStatus,
            areaManutencaoFinal,
            ticket.id,
        ]);
        if (changedDepartment && ticket.tecnico_id) {
            await (0, sla_service_js_1.transitionSlaOnReturnToQueue)(client, ticket, 'reclassificacao_outro_grupo');
        }
        // Preservar respostas anteriores e mesclar novas respostas
        if (Object.keys(incomingRespostas).length > 0) {
            const existingResp = await client.query('SELECT id, dados FROM respostas_formulario WHERE chamado_id = $1', [ticket.id]);
            if (existingResp.rows.length > 0) {
                const merged = { ...(existingResp.rows[0].dados || {}), ...incomingRespostas };
                await client.query('UPDATE respostas_formulario SET dados = $1 WHERE id = $2', [JSON.stringify(merged), existingResp.rows[0].id]);
            }
            else {
                await client.query(`INSERT INTO respostas_formulario (chamado_id, dados, colaboradores_acesso)
           VALUES ($1, $2, '[]'::jsonb)`, [ticket.id, JSON.stringify(incomingRespostas)]);
            }
        }
        // Registrar alteração no histórico de atribuições se houve remoção de técnico por mudança de departamento
        if (changedDepartment && ticket.tecnico_id) {
            await client.query(`INSERT INTO atribuicoes_chamados (chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo)
         VALUES ($1, $2, NULL, $3, $4)`, [ticket.id, ticket.tecnico_id, user.id, `Reclassificação de categoria: ${motivoLimpo}`]);
        }
        const oldGroupName = ticket.grupo_nome || 'Não definido';
        const newGroupName = newCat.grupo_nome || 'Não definido';
        const histDesc = [
            `Chamado reclassificado por ${user.nome}`,
            `Categoria anterior: ${ticket.categoria_nome}`,
            `Nova categoria: ${newCat.nome}`,
            `Departamento anterior: ${oldGroupName}`,
            `Departamento de destino: ${newGroupName}`,
            ticket.tecnico_nome ? `Técnico anterior: ${ticket.tecnico_nome}` : null,
            `Motivo: ${motivoLimpo}`,
        ]
            .filter(Boolean)
            .join('\n');
        await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
       VALUES ($1, $2, 'reclassificacao', $3, $4, $5)`, [ticket.id, user.id, histDesc, ticket.status, newStatus]);
        const publicMsgText = 'Seu chamado foi redirecionado para a equipe responsável pelo atendimento. Não é necessário abrir uma nova solicitação.';
        const msgRes = await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, 'sistema', false, false)
       RETURNING *`, [ticket.id, user.id, publicMsgText]);
        // Notificar solicitante (sem expor justificativa interna)
        await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, link)
       VALUES ($1, $2, $3, $4, $5)`, [
            ticket.solicitante_id,
            ticket.id,
            `Chamado ${ticket.protocolo} redirecionado`,
            publicMsgText,
            `/collaborator/tickets/${ticket.id}`,
        ]);
        // Notificar equipe de destino quando houver mudança de departamento
        if (changedDepartment && newCat.grupo_atendimento_id) {
            await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, link)
         SELECT DISTINCT u.id, $1::uuid, $2, $3, $4
         FROM usuarios u
         JOIN equipes_atendimento ea ON ea.id = $5::uuid
         LEFT JOIN usuarios_equipes ue ON ue.equipe_id = ea.id AND ue.usuario_id = u.id AND ue.ativo = true
         WHERE u.ativo = true
           AND u.id <> $6::uuid
           AND (ea.gestor_id = u.id OR ue.usuario_id IS NOT NULL)`, [
                ticket.id,
                `Chamado ${ticket.protocolo} transferido para ${newGroupName}`,
                `Categoria atualizada para ${newCat.nome}: ${ticket.titulo}`,
                `/technician/tickets/${ticket.id}`,
                newCat.grupo_atendimento_id,
                user.id,
            ]);
        }
        await client.query(`INSERT INTO auditoria (usuario_id, acao, entidade, entidade_id, dados_anteriores, dados_novos)
       VALUES ($1, 'reclassificacao_chamado', 'chamados', $2, $3, $4)`, [
            user.id,
            ticket.id,
            JSON.stringify({
                categoria_id: ticket.categoria_id,
                categoria_nome: ticket.categoria_nome,
                grupo_atendimento_id: ticket.grupo_atendimento_id,
                tecnico_id: ticket.tecnico_id,
                status: ticket.status,
            }),
            JSON.stringify({
                categoria_id: newCat.id,
                categoria_nome: newCat.nome,
                grupo_atendimento_id: newCat.grupo_atendimento_id,
                tecnico_id: newTechId,
                status: newStatus,
                motivo: motivoLimpo,
            }),
        ]);
        await client.query('COMMIT');
        (0, socket_js_1.emitQueueUpdated)({
            action: 'reclassificado',
            ticketId: ticket.id,
            grupo_id: newCat.grupo_atendimento_id,
            grupo_anterior_id: ticket.grupo_atendimento_id,
            changedDepartment,
        }, { grupoId: newCat.grupo_atendimento_id, userIds: [ticket.solicitante_id, user.id] });
        if (changedDepartment && ticket.grupo_atendimento_id) {
            (0, socket_js_1.emitQueueUpdated)({
                action: 'reclassificado',
                ticketId: ticket.id,
                grupo_id: newCat.grupo_atendimento_id,
                grupo_anterior_id: ticket.grupo_atendimento_id,
                changedDepartment: true,
            }, { grupoId: ticket.grupo_atendimento_id });
        }
        (0, socket_js_1.getSocketIO)()?.to(`ticket_${ticket.id}`).emit('new_message', msgRes.rows[0]);
        return res.json({
            ticket: updatedRes.rows[0],
            changedDepartment,
            message: 'Chamado reclassificado com sucesso',
        });
    }
    catch (error) {
        await client.query('ROLLBACK').catch(() => { });
        console.error('Erro ao reclassificar chamado:', error);
        return res.status(500).json({ error: 'Erro ao reclassificar chamado' });
    }
    finally {
        releaseClient();
    }
}
