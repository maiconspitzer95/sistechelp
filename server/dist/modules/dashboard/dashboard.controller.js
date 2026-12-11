"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardOverview = getDashboardOverview;
const database_js_1 = require("../../config/database.js");
const groups_controller_js_1 = require("../groups/groups.controller.js");
async function getDashboardOverview(req, res) {
    try {
        const user = req.user;
        const { grupo_id, periodo = '30d', data_inicio, data_fim, categoria_id, setor_id, tecnico_id, status, area_manutencao, } = req.query;
        const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
        if (!perms.isMaster && perms.groupIds.length === 0) {
            return res.json({
                regra_periodo: 'Data de abertura do chamado (conclusões por data de conclusão)',
                resumo: {
                    total: 0,
                    aguardando_tecnico: 0,
                    em_atendimento: 0,
                    aguardando_solicitante: 0,
                    concluidos: 0,
                    cancelados: 0,
                    reabertos: 0,
                    percentual_reabertos: 0,
                    total_reaberturas: 0,
                    concluidos_no_periodo: 0,
                    historico_incompleto_count: 0,
                },
                tempos: {
                    media_primeira_atribuicao_seg: null,
                    media_fila_seg: null,
                    media_tecnico_seg: null,
                    media_aguardando_solicitante_seg: null,
                    media_total_conclusao_seg: null,
                    maior_fila_seg: null,
                    maior_tecnico_seg: null,
                },
                tempos_concluidos: {
                    total: 0,
                    media_primeira_atribuicao_seg: null,
                    media_fila_seg: null,
                    media_tecnico_seg: null,
                    media_aguardando_solicitante_seg: null,
                    media_total_conclusao_seg: null,
                },
                tempos_ativos: {
                    total: 0,
                    media_primeira_atribuicao_seg: null,
                    media_fila_seg: null,
                    media_tecnico_seg: null,
                    media_aguardando_solicitante_seg: null,
                },
                distribuicao_tempo: { fila_seg: 0, tecnico_seg: 0, aguardando_solicitante_seg: 0 },
                evolucao_diaria: [],
                categorias: [],
                setores: [],
                produtividade_tecnicos: [],
                manutencao_areas: [],
                grupos_disponiveis: [],
                filtros_disponiveis: { categorias: [], setores: [], tecnicos: [], areas_manutencao: [] },
            });
        }
        const params = [];
        const addParam = (val) => {
            params.push(val);
            return `$${params.length}`;
        };
        // Permissão base por grupo
        let groupSql = '';
        let catGroupSql = '';
        let techGroupSql = '';
        if (grupo_id && grupo_id !== 'todos') {
            if (!perms.isMaster && !perms.groupIds.includes(String(grupo_id))) {
                return res.status(403).json({ error: 'Acesso negado para os indicadores deste grupo' });
            }
            const p = addParam(String(grupo_id));
            groupSql = ` AND c.grupo_atendimento_id = ${p}::uuid`;
            catGroupSql = ` AND cat.grupo_atendimento_id = ${p}::uuid`;
            techGroupSql = ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = ${p}::uuid AND ue.ativo = true)`;
        }
        else if (!perms.isMaster) {
            const p = addParam(perms.groupIds);
            groupSql = ` AND c.grupo_atendimento_id = ANY(${p}::uuid[])`;
            catGroupSql = ` AND cat.grupo_atendimento_id = ANY(${p}::uuid[])`;
            techGroupSql = ` AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = ANY(${p}::uuid[]) AND ue.ativo = true)`;
        }
        else {
            techGroupSql = ` AND (u.pode_atender = true OR p.codigo IN ('tecnico', 'desenvolvedor', 'gestor', 'master'))`;
        }
        // Filtro de período (referência padrão: data de abertura c.created_at)
        let openPeriodSql = '';
        let closePeriodSql = '';
        const pStr = String(periodo || '30d');
        if (pStr === 'hoje') {
            openPeriodSql = ` AND c.created_at >= DATE_TRUNC('day', NOW())`;
            closePeriodSql = ` AND COALESCE(c.data_conclusao, c.data_resolucao) >= DATE_TRUNC('day', NOW())`;
        }
        else if (pStr === '7d') {
            openPeriodSql = ` AND c.created_at >= NOW() - INTERVAL '7 days'`;
            closePeriodSql = ` AND COALESCE(c.data_conclusao, c.data_resolucao) >= NOW() - INTERVAL '7 days'`;
        }
        else if (pStr === '30d') {
            openPeriodSql = ` AND c.created_at >= NOW() - INTERVAL '30 days'`;
            closePeriodSql = ` AND COALESCE(c.data_conclusao, c.data_resolucao) >= NOW() - INTERVAL '30 days'`;
        }
        else if (pStr === 'mes_atual') {
            openPeriodSql = ` AND c.created_at >= DATE_TRUNC('month', NOW())`;
            closePeriodSql = ` AND COALESCE(c.data_conclusao, c.data_resolucao) >= DATE_TRUNC('month', NOW())`;
        }
        else if (pStr === 'personalizado' && (data_inicio || data_fim)) {
            if (data_inicio) {
                const pIni = addParam(String(data_inicio));
                openPeriodSql += ` AND c.created_at >= ${pIni}::date`;
                closePeriodSql += ` AND COALESCE(c.data_conclusao, c.data_resolucao) >= ${pIni}::date`;
            }
            if (data_fim) {
                const pFim = addParam(String(data_fim));
                openPeriodSql += ` AND c.created_at < (${pFim}::date + INTERVAL '1 day')`;
                closePeriodSql += ` AND COALESCE(c.data_conclusao, c.data_resolucao) < (${pFim}::date + INTERVAL '1 day')`;
            }
        }
        // Demais filtros dimensionais
        let extraFiltersSql = '';
        if (categoria_id && categoria_id !== 'todos') {
            const p = addParam(String(categoria_id));
            extraFiltersSql += ` AND c.categoria_id = ${p}::uuid`;
        }
        if (setor_id && setor_id !== 'todos') {
            const p = addParam(String(setor_id));
            extraFiltersSql += ` AND c.setor_solicitante_id = ${p}::uuid`;
        }
        if (tecnico_id && tecnico_id !== 'todos') {
            const p = addParam(String(tecnico_id));
            extraFiltersSql += ` AND c.tecnico_id = ${p}::uuid`;
        }
        if (status && status !== 'todos') {
            if (status === 'aguardando_tecnico') {
                extraFiltersSql += ` AND c.tecnico_id IS NULL AND c.status IN ('aberto', 'em_triagem')`;
            }
            else if (status === 'reabertos') {
                extraFiltersSql += ` AND c.reaberturas_count > 0`;
            }
            else if (status === 'aguardando_solicitante') {
                extraFiltersSql += ` AND c.status IN ('aguardando_usuario', 'aguardando_terceiro')`;
            }
            else {
                const p = addParam(String(status));
                extraFiltersSql += ` AND c.status = ${p}`;
            }
        }
        if (area_manutencao && area_manutencao !== 'todos') {
            const p = addParam(String(area_manutencao));
            extraFiltersSql += ` AND LOWER(TRIM(COALESCE(c.area_manutencao, ''))) = LOWER(TRIM(${p}))`;
        }
        const ticketScopeWhere = `WHERE 1=1 ${groupSql} ${openPeriodSql} ${extraFiltersSql}`;
        const closeScopeWhere = `WHERE c.status = 'concluido' ${groupSql} ${closePeriodSql} ${extraFiltersSql}`;
        // CTE com tempos reais (acumulados fechados + intervalo ativo em andamento) por chamado no escopo
        const cteSql = `
      WITH filtered_tickets AS (
        SELECT
          c.*,
          (c.tempo_fila_seg + COALESCE(CASE WHEN iv.tipo = 'fila' THEN GREATEST(0, ROUND(EXTRACT(EPOCH FROM (NOW() - iv.inicio)))::int) ELSE 0 END, 0)) AS calc_fila_seg,
          (c.tempo_tecnico_seg + COALESCE(CASE WHEN iv.tipo = 'tecnico' THEN GREATEST(0, ROUND(EXTRACT(EPOCH FROM (NOW() - iv.inicio)))::int) ELSE 0 END, 0)) AS calc_tecnico_seg,
          (c.tempo_aguardando_solicitante_seg + COALESCE(CASE WHEN iv.tipo = 'aguardando_solicitante' THEN GREATEST(0, ROUND(EXTRACT(EPOCH FROM (NOW() - iv.inicio)))::int) ELSE 0 END, 0)) AS calc_aguardando_seg,
          COALESCE(
            c.tempo_ate_primeira_atribuicao_seg,
            CASE WHEN c.data_primeira_atribuicao IS NULL AND iv.tipo = 'fila'
              THEN GREATEST(0, ROUND(EXTRACT(EPOCH FROM (NOW() - c.created_at)))::int)
              ELSE NULL END
          ) AS calc_primeira_atribuicao_seg
        FROM chamados c
        LEFT JOIN chamados_intervalos_tempo iv
          ON iv.chamado_id = c.id AND iv.fim IS NULL AND c.status NOT IN ('concluido', 'cancelado')
        ${ticketScopeWhere}
      )
    `;
        // 1. Indicadores de situação e tempos (separando concluídos e ativos)
        const summaryRes = await (0, database_js_1.query)(`${cteSql}
       SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE tecnico_id IS NULL AND status IN ('aberto', 'em_triagem'))::int AS aguardando_tecnico,
         COUNT(*) FILTER (WHERE status = 'em_atendimento')::int AS em_atendimento,
         COUNT(*) FILTER (WHERE status IN ('aguardando_usuario', 'aguardando_terceiro'))::int AS aguardando_solicitante,
         COUNT(*) FILTER (WHERE status = 'concluido')::int AS concluidos,
         COUNT(*) FILTER (WHERE status = 'cancelado')::int AS cancelados,
         COUNT(*) FILTER (WHERE reaberturas_count > 0)::int AS reabertos,
         COALESCE(SUM(reaberturas_count), 0)::int AS total_reaberturas,
         COUNT(*) FILTER (WHERE historico_sla_incompleto = true)::int AS historico_incompleto_count,

         -- Médias gerais (para compatibilidade e visão global)
         ROUND(AVG(calc_primeira_atribuicao_seg) FILTER (WHERE historico_sla_incompleto = false AND calc_primeira_atribuicao_seg IS NOT NULL))::int AS media_primeira_atribuicao_seg,
         ROUND(AVG(calc_fila_seg) FILTER (WHERE historico_sla_incompleto = false))::int AS media_fila_seg,
         ROUND(AVG(calc_tecnico_seg) FILTER (WHERE historico_sla_incompleto = false AND (data_primeira_atribuicao IS NOT NULL OR calc_tecnico_seg > 0)))::int AS media_tecnico_seg,
         ROUND(AVG(calc_aguardando_seg) FILTER (WHERE historico_sla_incompleto = false AND calc_aguardando_seg > 0))::int AS media_aguardando_solicitante_seg,
         ROUND(AVG(calc_fila_seg + calc_tecnico_seg + calc_aguardando_seg) FILTER (WHERE status = 'concluido' AND historico_sla_incompleto = false))::int AS media_total_conclusao_seg,
         MAX(calc_fila_seg) FILTER (WHERE historico_sla_incompleto = false)::int AS maior_fila_seg,
         MAX(calc_tecnico_seg) FILTER (WHERE historico_sla_incompleto = false)::int AS maior_tecnico_seg,

         -- Somatórios para distribuição
         COALESCE(SUM(calc_fila_seg) FILTER (WHERE historico_sla_incompleto = false), 0)::bigint AS soma_fila_seg,
         COALESCE(SUM(calc_tecnico_seg) FILTER (WHERE historico_sla_incompleto = false), 0)::bigint AS soma_tecnico_seg,
         COALESCE(SUM(calc_aguardando_seg) FILTER (WHERE historico_sla_incompleto = false), 0)::bigint AS soma_aguardando_seg,

         -- Apenas concluídos (tempos definitivos)
         COUNT(*) FILTER (WHERE status = 'concluido' AND historico_sla_incompleto = false)::int AS concluidos_validos,
         ROUND(AVG(calc_primeira_atribuicao_seg) FILTER (WHERE status = 'concluido' AND historico_sla_incompleto = false AND calc_primeira_atribuicao_seg IS NOT NULL))::int AS conc_media_primeira_atrib_seg,
         ROUND(AVG(calc_fila_seg) FILTER (WHERE status = 'concluido' AND historico_sla_incompleto = false))::int AS conc_media_fila_seg,
         ROUND(AVG(calc_tecnico_seg) FILTER (WHERE status = 'concluido' AND historico_sla_incompleto = false))::int AS conc_media_tecnico_seg,
         ROUND(AVG(calc_aguardando_seg) FILTER (WHERE status = 'concluido' AND historico_sla_incompleto = false AND calc_aguardando_seg > 0))::int AS conc_media_aguardando_seg,

         -- Apenas ativos (tempos parciais em andamento)
         COUNT(*) FILTER (WHERE status NOT IN ('concluido', 'cancelado') AND historico_sla_incompleto = false)::int AS ativos_validos,
         ROUND(AVG(calc_primeira_atribuicao_seg) FILTER (WHERE status NOT IN ('concluido', 'cancelado') AND historico_sla_incompleto = false AND calc_primeira_atribuicao_seg IS NOT NULL))::int AS atv_media_primeira_atrib_seg,
         ROUND(AVG(calc_fila_seg) FILTER (WHERE status NOT IN ('concluido', 'cancelado') AND historico_sla_incompleto = false))::int AS atv_media_fila_seg,
         ROUND(AVG(calc_tecnico_seg) FILTER (WHERE status NOT IN ('concluido', 'cancelado') AND historico_sla_incompleto = false AND (data_primeira_atribuicao IS NOT NULL OR calc_tecnico_seg > 0)))::int AS atv_media_tecnico_seg,
         ROUND(AVG(calc_aguardando_seg) FILTER (WHERE status NOT IN ('concluido', 'cancelado') AND historico_sla_incompleto = false AND calc_aguardando_seg > 0))::int AS atv_media_aguardando_seg
       FROM filtered_tickets`, params);
        const s = summaryRes.rows[0] || {};
        const concluidosPeriodoRes = await (0, database_js_1.query)(`SELECT COUNT(*)::int AS concluidos_no_periodo FROM chamados c ${closeScopeWhere}`, params);
        const concluidosNoPeriodo = concluidosPeriodoRes.rows[0]?.concluidos_no_periodo || 0;
        const totalChamados = Number(s.total || 0);
        const totalReabertos = Number(s.reabertos || 0);
        // 2. Categorias com volume e tempos médios por categoria
        const byCategoryRes = await (0, database_js_1.query)(`${cteSql}
       SELECT
         cat.id, cat.nome, cat.icone, cat.slug,
         COUNT(ft.id)::int AS total,
         COUNT(ft.id) FILTER (WHERE ft.status = 'concluido')::int AS concluidos,
         ROUND(AVG(ft.calc_fila_seg) FILTER (WHERE ft.historico_sla_incompleto = false))::int AS media_fila_seg,
         ROUND(AVG(ft.calc_tecnico_seg) FILTER (WHERE ft.historico_sla_incompleto = false AND (ft.data_primeira_atribuicao IS NOT NULL OR ft.calc_tecnico_seg > 0)))::int AS media_tecnico_seg,
         ROUND(AVG(ft.calc_aguardando_seg) FILTER (WHERE ft.historico_sla_incompleto = false AND ft.calc_aguardando_seg > 0))::int AS media_aguardando_seg
       FROM categorias cat
       LEFT JOIN filtered_tickets ft ON ft.categoria_id = cat.id
       WHERE cat.ativo = true ${catGroupSql}
       GROUP BY cat.id, cat.nome, cat.icone, cat.slug, cat.ordem
       ORDER BY total DESC, cat.ordem ASC`, params);
        // 3. Setores com maior quantidade de solicitações
        const bySectorRes = await (0, database_js_1.query)(`${cteSql}
       SELECT s.id, s.nome, s.sigla, COUNT(ft.id)::int AS total
       FROM filtered_tickets ft
       JOIN setores s ON s.id = ft.setor_solicitante_id
       GROUP BY s.id, s.nome, s.sigla
       ORDER BY total DESC, s.nome ASC
       LIMIT 10`, params);
        // 4. Evolução de chamados abertos e concluídos por dia (abertos por created_at, concluídos por data_conclusao)
        const evolutionRes = await (0, database_js_1.query)(`WITH abertos_por_dia AS (
         SELECT DATE(c.created_at) AS dia, COUNT(*)::int AS abertos
         FROM chamados c
         ${ticketScopeWhere}
         GROUP BY DATE(c.created_at)
       ),
       concluidos_por_dia AS (
         SELECT DATE(COALESCE(c.data_conclusao, c.data_resolucao)) AS dia, COUNT(*)::int AS concluidos
         FROM chamados c
         ${closeScopeWhere}
         GROUP BY DATE(COALESCE(c.data_conclusao, c.data_resolucao))
       )
       SELECT
         TO_CHAR(COALESCE(a.dia, b.dia), 'YYYY-MM-DD') AS data,
         COALESCE(a.abertos, 0)::int AS abertos,
         COALESCE(b.concluidos, 0)::int AS concluidos
       FROM abertos_por_dia a
       FULL OUTER JOIN concluidos_por_dia b ON a.dia = b.dia
       ORDER BY COALESCE(a.dia, b.dia) ASC`, params);
        // 5. Produtividade individual dos técnicos
        // Regra estrita: tempo técnico individual vem exclusivamente de chamados_intervalos_tempo WHERE tipo = 'tecnico' e tecnico_id = u.id
        const techProdRes = await (0, database_js_1.query)(`${cteSql},
       tech_intervals AS (
         SELECT
           it.tecnico_id,
           it.chamado_id,
           SUM(
             COALESCE(it.duracao_seg, GREATEST(0, ROUND(EXTRACT(EPOCH FROM (NOW() - it.inicio)))::int))
           )::int AS seg_no_chamado
         FROM chamados_intervalos_tempo it
         JOIN filtered_tickets ft ON ft.id = it.chamado_id
         WHERE it.tipo = 'tecnico' AND it.tecnico_id IS NOT NULL AND ft.historico_sla_incompleto = false
         GROUP BY it.tecnico_id, it.chamado_id
       ),
       tech_avg AS (
         SELECT tecnico_id, ROUND(AVG(seg_no_chamado))::int AS media_tempo_tecnico_seg
         FROM tech_intervals
         GROUP BY tecnico_id
       ),
       tech_teams AS (
         SELECT ue.usuario_id, STRING_AGG(DISTINCT e.nome, ', ' ORDER BY e.nome) AS equipe
         FROM usuarios_equipes ue
         JOIN equipes_atendimento e ON e.id = ue.equipe_id
         WHERE ue.ativo = true AND e.ativo = true
         GROUP BY ue.usuario_id
       )
       SELECT
         u.id,
         u.nome,
         u.cargo,
         COALESCE(tt.equipe, 'Sem equipe') AS equipe,
         COUNT(ft.id) FILTER (WHERE ft.tecnico_id = u.id AND ft.status NOT IN ('concluido', 'cancelado'))::int AS chamados_atribuidos_atualmente,
         COUNT(ft.id) FILTER (WHERE ft.tecnico_id = u.id AND ft.status = 'em_atendimento')::int AS chamados_em_atendimento,
         COUNT(ft.id) FILTER (WHERE ft.tecnico_id = u.id AND ft.status IN ('aguardando_usuario', 'aguardando_terceiro'))::int AS chamados_aguardando_solicitante,
         COUNT(ft.id) FILTER (WHERE ft.status = 'concluido' AND (ft.concluido_por_id = u.id OR (ft.concluido_por_id IS NULL AND ft.tecnico_id = u.id)))::int AS chamados_concluidos,
         COALESCE(ta.media_tempo_tecnico_seg, NULL)::int AS media_tempo_tecnico_seg,
         COUNT(ft.id) FILTER (WHERE ft.reaberturas_count > 0 AND (ft.tecnico_id = u.id OR ft.concluido_por_id = u.id))::int AS chamados_reabertos,
         ROUND(AVG(av.nota) FILTER (WHERE ft.status = 'concluido' AND (ft.concluido_por_id = u.id OR (ft.concluido_por_id IS NULL AND ft.tecnico_id = u.id)))::numeric, 1) AS media_avaliacao
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
       LEFT JOIN tech_teams tt ON tt.usuario_id = u.id
       LEFT JOIN tech_avg ta ON ta.tecnico_id = u.id
       LEFT JOIN filtered_tickets ft ON (ft.tecnico_id = u.id OR ft.concluido_por_id = u.id)
       LEFT JOIN avaliacoes av ON av.chamado_id = ft.id
       WHERE u.ativo = true ${techGroupSql}
       GROUP BY u.id, u.nome, u.cargo, tt.equipe, ta.media_tempo_tecnico_seg
       ORDER BY chamados_concluidos DESC, chamados_atribuidos_atualmente DESC, u.nome ASC`, params);
        // 6. Grupos acessíveis e filtros disponíveis
        const accessibleGroups = await (0, database_js_1.query)(`SELECT id, nome, slug
       FROM equipes_atendimento
       WHERE ativo = true ${perms.isMaster ? '' : `AND id = ANY($1::uuid[])`}
       ORDER BY nome ASC`, perms.isMaster ? [] : [perms.groupIds]);
        // 7. Áreas de manutenção (quando aplicável)
        const maintGroup = accessibleGroups.rows.find((g) => g.slug === 'manutencao');
        const showMaintenanceAreas = Boolean(maintGroup && (!grupo_id || grupo_id === 'todos' || String(grupo_id) === String(maintGroup.id)));
        let manutencaoAreas = [];
        if (showMaintenanceAreas) {
            const maintRes = await (0, database_js_1.query)(`${cteSql}
         SELECT
           COALESCE(NULLIF(TRIM(ft.area_manutencao), ''), 'Não informado') AS area,
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE ft.tecnico_id IS NULL AND ft.status IN ('aberto', 'em_triagem'))::int AS aguardando_tecnico,
           COUNT(*) FILTER (WHERE ft.status IN ('em_atendimento', 'aguardando_usuario', 'aguardando_terceiro'))::int AS em_atendimento,
           COUNT(*) FILTER (WHERE ft.status = 'concluido')::int AS concluidos,
           COUNT(*) FILTER (WHERE ft.reaberturas_count > 0)::int AS reabertos,
           ROUND(AVG(ft.calc_fila_seg) FILTER (WHERE ft.historico_sla_incompleto = false))::int AS media_fila_seg,
           ROUND(AVG(ft.calc_tecnico_seg) FILTER (WHERE ft.historico_sla_incompleto = false AND (ft.data_primeira_atribuicao IS NOT NULL OR ft.calc_tecnico_seg > 0)))::int AS media_tecnico_seg
         FROM filtered_tickets ft
         JOIN categorias cat ON cat.id = ft.categoria_id
         WHERE cat.slug = 'manutencao'
         GROUP BY COALESCE(NULLIF(TRIM(ft.area_manutencao), ''), 'Não informado')
         ORDER BY total DESC, area ASC`, params);
            manutencaoAreas = maintRes.rows;
        }
        // Listas para popular dropdowns de filtros na interface
        const catFilterRes = await (0, database_js_1.query)(`SELECT cat.id, cat.nome, cat.slug, cat.grupo_atendimento_id
       FROM categorias cat
       WHERE cat.ativo = true ${perms.isMaster ? '' : `AND cat.grupo_atendimento_id = ANY($1::uuid[])`}
       ORDER BY cat.ordem ASC, cat.nome ASC`, perms.isMaster ? [] : [perms.groupIds]);
        const sectorFilterRes = await (0, database_js_1.query)(`SELECT id, nome, sigla FROM setores WHERE ativo = true ORDER BY nome ASC`);
        const techFilterRes = await (0, database_js_1.query)(`SELECT DISTINCT u.id, u.nome
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
       WHERE u.ativo = true AND (u.pode_atender = true OR p.codigo IN ('tecnico', 'desenvolvedor', 'gestor', 'master'))
       ${perms.isMaster ? '' : `AND EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.usuario_id = u.id AND ue.equipe_id = ANY($1::uuid[]) AND ue.ativo = true)`}
       ORDER BY u.nome ASC`, perms.isMaster ? [] : [perms.groupIds]);
        const maintAreasFilterRes = showMaintenanceAreas
            ? await (0, database_js_1.query)(`SELECT DISTINCT o.nome
           FROM opcoes_campo_formulario o
           JOIN campos_formulario cf ON cf.id = o.campo_id
           JOIN formularios f ON f.id = cf.formulario_id
           JOIN categorias cat ON cat.id = f.categoria_id
           WHERE cat.slug = 'manutencao' AND cf.nome_campo = 'area_manutencao' AND o.ativo = true
           ORDER BY o.nome ASC`)
            : { rows: [] };
        return res.json({
            regra_periodo: 'Data de abertura do chamado (conclusões por data de conclusão)',
            resumo: {
                total: totalChamados,
                aguardando_tecnico: Number(s.aguardando_tecnico || 0),
                em_atendimento: Number(s.em_atendimento || 0),
                aguardando_solicitante: Number(s.aguardando_solicitante || 0),
                concluidos: Number(s.concluidos || 0),
                cancelados: Number(s.cancelados || 0),
                reabertos: totalReabertos,
                percentual_reabertos: totalChamados > 0 ? Number(((totalReabertos / totalChamados) * 100).toFixed(1)) : 0,
                total_reaberturas: Number(s.total_reaberturas || 0),
                concluidos_no_periodo: concluidosNoPeriodo,
                historico_incompleto_count: Number(s.historico_incompleto_count || 0),
            },
            tempos: {
                media_primeira_atribuicao_seg: s.media_primeira_atribuicao_seg ?? null,
                media_fila_seg: s.media_fila_seg ?? null,
                media_tecnico_seg: s.media_tecnico_seg ?? null,
                media_aguardando_solicitante_seg: s.media_aguardando_solicitante_seg ?? null,
                media_total_conclusao_seg: s.media_total_conclusao_seg ?? null,
                maior_fila_seg: s.maior_fila_seg ?? null,
                maior_tecnico_seg: s.maior_tecnico_seg ?? null,
            },
            tempos_concluidos: {
                total: Number(s.concluidos_validos || 0),
                media_primeira_atribuicao_seg: s.conc_media_primeira_atrib_seg ?? null,
                media_fila_seg: s.conc_media_fila_seg ?? null,
                media_tecnico_seg: s.conc_media_tecnico_seg ?? null,
                media_aguardando_solicitante_seg: s.conc_media_aguardando_seg ?? null,
                media_total_conclusao_seg: s.media_total_conclusao_seg ?? null,
            },
            tempos_ativos: {
                total: Number(s.ativos_validos || 0),
                media_primeira_atribuicao_seg: s.atv_media_primeira_atrib_seg ?? null,
                media_fila_seg: s.atv_media_fila_seg ?? null,
                media_tecnico_seg: s.atv_media_tecnico_seg ?? null,
                media_aguardando_solicitante_seg: s.atv_media_aguardando_seg ?? null,
            },
            distribuicao_tempo: {
                fila_seg: Number(s.soma_fila_seg || 0),
                tecnico_seg: Number(s.soma_tecnico_seg || 0),
                aguardando_solicitante_seg: Number(s.soma_aguardando_seg || 0),
            },
            evolucao_diaria: evolutionRes.rows,
            categorias: byCategoryRes.rows,
            setores: bySectorRes.rows,
            produtividade_tecnicos: techProdRes.rows,
            manutencao_areas: manutencaoAreas,
            grupos_disponiveis: accessibleGroups.rows,
            filtros_disponiveis: {
                categorias: catFilterRes.rows,
                setores: sectorFilterRes.rows,
                tecnicos: techFilterRes.rows,
                areas_manutencao: maintAreasFilterRes.rows.map((r) => r.nome),
            },
        });
    }
    catch (error) {
        console.error('Erro ao gerar dados do dashboard:', error);
        return res.status(500).json({ error: 'Erro ao gerar dados do dashboard' });
    }
}
