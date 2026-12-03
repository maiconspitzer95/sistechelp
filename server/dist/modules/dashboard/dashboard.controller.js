"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardOverview = getDashboardOverview;
const database_js_1 = require("../../config/database.js");
const groups_controller_js_1 = require("../groups/groups.controller.js");
async function getDashboardOverview(req, res) {
    try {
        const user = req.user;
        const { grupo_id } = req.query;
        const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
        let whereClause = ' WHERE 1=1';
        let catWhereClause = ' WHERE 1=1';
        let techWhereClause = ' WHERE u.ativo = true';
        const params = [];
        if (grupo_id) {
            if (!perms.isMaster && !perms.groupIds.includes(String(grupo_id))) {
                return res.status(403).json({ error: 'Acesso negado para os indicadores deste grupo' });
            }
            params.push(grupo_id);
            whereClause += ` AND c.grupo_atendimento_id = $${params.length}`;
            catWhereClause += ` AND cat.grupo_atendimento_id = $${params.length}`;
            techWhereClause += ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = $${params.length} AND ue.ativo = true)`;
        }
        else if (!perms.isMaster) {
            if (perms.groupIds.length === 0) {
                return res.json({
                    resumo: {
                        total: 0,
                        abertos: 0,
                        em_triagem: 0,
                        nao_atribuidos: 0,
                        em_atendimento: 0,
                        aguardando_usuario: 0,
                        aguardando_terceiro: 0,
                        resolvidos: 0,
                        concluidos: 0,
                        cancelados: 0,
                        em_atraso: 0,
                    },
                    categorias: [],
                    prioridades: [],
                    setores: [],
                    tempos: { media_horas_resolucao: null },
                    produtividade_tecnicos: [],
                    grupos_disponiveis: [],
                });
            }
            params.push(perms.groupIds);
            whereClause += ` AND c.grupo_atendimento_id = ANY($${params.length}::uuid[])`;
            catWhereClause += ` AND cat.grupo_atendimento_id = ANY($${params.length}::uuid[])`;
            techWhereClause += ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = ANY($${params.length}::uuid[]) AND ue.ativo = true)`;
        }
        else {
            techWhereClause += ` AND (u.pode_atender = true OR p.codigo IN ('tecnico', 'gestor', 'master'))`;
        }
        // 1. Contagens de chamados por status
        const statusCountsRes = await (0, database_js_1.query)(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE c.status = 'aberto') as abertos,
        COUNT(*) FILTER (WHERE c.status = 'em_triagem') as em_triagem,
        COUNT(*) FILTER (WHERE c.tecnico_id IS NULL AND c.status IN ('aberto', 'em_triagem')) as nao_atribuidos,
        COUNT(*) FILTER (WHERE c.status = 'em_atendimento') as em_atendimento,
        COUNT(*) FILTER (WHERE c.status = 'aguardando_usuario') as aguardando_usuario,
        COUNT(*) FILTER (WHERE c.status = 'aguardando_terceiro') as aguardando_terceiro,
        COUNT(*) FILTER (WHERE c.status = 'resolvido') as resolvidos,
        COUNT(*) FILTER (WHERE c.status = 'concluido') as concluidos,
        COUNT(*) FILTER (WHERE c.status = 'cancelado') as cancelados,
        COUNT(*) FILTER (WHERE c.status NOT IN ('concluido', 'cancelado') AND c.prazo_limite < NOW()) as em_atraso
      FROM chamados c
      ${whereClause}
    `, params);
        // 2. Chamados por categoria
        const byCategoryRes = await (0, database_js_1.query)(`
      SELECT cat.id, cat.nome, cat.icone, cat.slug, COUNT(c.id) as total
      FROM categorias cat
      LEFT JOIN chamados c ON c.categoria_id = cat.id ${grupo_id ? 'AND c.grupo_atendimento_id = cat.grupo_atendimento_id' : ''}
      ${catWhereClause}
      GROUP BY cat.id, cat.nome, cat.icone, cat.slug, cat.ordem
      ORDER BY cat.ordem ASC
    `, params);
        // 3. Chamados por prioridade
        const byPriorityRes = await (0, database_js_1.query)(`
      SELECT c.prioridade, COUNT(*) as total
      FROM chamados c
      ${whereClause}
      GROUP BY c.prioridade
      ORDER BY total DESC
    `, params);
        // 4. Chamados por setor solicitante
        const bySectorRes = await (0, database_js_1.query)(`
      SELECT s.nome, s.sigla, COUNT(c.id) as total
      FROM setores s
      JOIN chamados c ON c.setor_solicitante_id = s.id
      ${whereClause}
      GROUP BY s.id, s.nome, s.sigla
      ORDER BY total DESC
      LIMIT 8
    `, params);
        // 5. Médias de tempo (resolução)
        const timesRes = await (0, database_js_1.query)(`
      SELECT
        ROUND(AVG(EXTRACT(EPOCH FROM (c.data_resolucao - c.created_at)) / 3600)::numeric, 1) as media_horas_resolucao
      FROM chamados c
      ${whereClause} ${whereClause === ' WHERE 1=1' ? ' AND' : ' AND'} c.data_resolucao IS NOT NULL
    `, params);
        // 6. Produtividade individual dos atendentes do(s) grupo(s)
        const techJoinFilter = grupo_id
            ? 'AND c.grupo_atendimento_id = $1'
            : perms.isMaster
                ? ''
                : 'AND c.grupo_atendimento_id = ANY($1::uuid[])';
        const techProductivityRes = await (0, database_js_1.query)(`
      SELECT
        u.id, u.nome, u.cargo,
        COUNT(c.id) as chamados_totais,
        COUNT(c.id) FILTER (WHERE c.status IN ('em_atendimento', 'aguardando_usuario')) as chamados_atribuidos_agora,
        COUNT(c.id) FILTER (WHERE c.status = 'concluido') as chamados_concluidos,
        COUNT(c.id) FILTER (WHERE c.status NOT IN ('concluido', 'cancelado') AND c.prazo_limite < NOW()) as chamados_em_atraso,
        ROUND(AVG(EXTRACT(EPOCH FROM (c.data_resolucao - c.created_at)) / 3600)::numeric, 1) as media_tempo_resolucao_horas,
        ROUND(AVG(av.nota)::numeric, 1) as media_avaliacao
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      LEFT JOIN chamados c ON c.tecnico_id = u.id ${techJoinFilter}
      LEFT JOIN avaliacoes av ON av.chamado_id = c.id
      ${techWhereClause}
      GROUP BY u.id, u.nome, u.cargo
      ORDER BY chamados_concluidos DESC, u.nome ASC
    `, grupo_id ? [grupo_id] : (perms.isMaster ? [] : [perms.groupIds]));
        // Buscar lista de grupos acessíveis para permitir filtro na UI
        const accessibleGroups = await (0, database_js_1.query)(`
      SELECT id, nome, slug
      FROM equipes_atendimento
      WHERE ativo = true ${perms.isMaster ? '' : `AND id = ANY($1::uuid[])`}
      ORDER BY nome ASC
    `, perms.isMaster ? [] : [perms.groupIds]);
        return res.json({
            resumo: statusCountsRes.rows[0],
            categorias: byCategoryRes.rows,
            prioridades: byPriorityRes.rows,
            setores: bySectorRes.rows,
            tempos: timesRes.rows[0],
            produtividade_tecnicos: techProductivityRes.rows,
            grupos_disponiveis: accessibleGroups.rows,
        });
    }
    catch (error) {
        console.error('Erro ao gerar dados do dashboard:', error);
        return res.status(500).json({ error: 'Erro ao gerar dados do dashboard' });
    }
}
