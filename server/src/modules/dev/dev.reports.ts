import { Router, Response } from 'express';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { ETAPA_NOMES, SITUACAO_NOMES, PRIORIDADE_NOMES, fail, wrap, id, requirePerm, projectAccess, Perms } from './dev.common.js';
import { projectFilters, PROJECT_SELECT } from './dev.projects.js';

const router = Router();

// Quem possui "indicadores" enxerga os números consolidados de todos os projetos
const aggregatePerms = (p: Perms): Perms => ({ ...p, ver_equipe: p.ver_equipe || p.indicadores });
const baseFilters = (q: any) => { const { de, ate, ...rest } = q; return rest; };

export function fmtDuration(seconds: number | null | undefined): string {
  if (seconds == null) return 'Não registrado';
  const s = Math.max(0, Math.round(Number(seconds)));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m}min`;
}
export const fmtMinutes = (m: number) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
const fmtDate = (v: any) => !v ? '' : (v instanceof Date ? v : new Date(String(v).length === 10 ? v + 'T12:00:00' : v)).toLocaleDateString('pt-BR');

const PHASES = ['sem_responsavel', 'analise_inicial', 'levantamento_requisitos', 'analise_viabilidade', 'aguardando_informacoes', 'aguardando_aprovacao',
  'backlog', 'em_desenvolvimento', 'testes_homologacao', 'implantacao', 'suspenso', 'solicitacao_recebida'];
export const PHASE_NAMES: Record<string, string> = {
  ...ETAPA_NOMES, sem_responsavel: 'Sem responsável', aguardando_informacoes: 'Aguardando informações', suspenso: 'Suspenso',
};

/** Tempos por fase de cada projeto, reconstruídos a partir de dev_intervalos. */
async function timesFor(projectIds: string[]) {
  if (!projectIds.length) return new Map<string, any>();
  const rows = (await query(`SELECT projeto_id, fase, sum(EXTRACT(EPOCH FROM (COALESCE(fim, now()) - inicio)))::bigint AS s
    FROM dev_intervalos WHERE projeto_id = ANY($1::uuid[]) GROUP BY projeto_id, fase`, [projectIds])).rows;
  const delivered = (await query(`SELECT projeto_id, max(created_at) AS em FROM dev_historico WHERE projeto_id = ANY($1::uuid[]) AND etapa_nova='entregue' GROUP BY projeto_id`, [projectIds])).rows;
  const map = new Map<string, any>();
  for (const r of rows) { const m = map.get(r.projeto_id) || {}; m[r.fase] = Number(r.s); map.set(r.projeto_id, m); }
  for (const d of delivered) { const m = map.get(d.projeto_id) || {}; m.__entregue_em = d.em; map.set(d.projeto_id, m); }
  return map;
}
function totalUntilDelivery(p: any, t: any): number | null {
  if (p.etapa !== 'entregue') return null;
  if (!p.cadastro_historico && t?.__entregue_em) return (new Date(t.__entregue_em).getTime() - new Date(p.created_at).getTime()) / 1000;
  if (p.data_inicio_real && p.data_conclusao_real) return (new Date(p.data_conclusao_real).getTime() - new Date(p.data_inicio_real).getTime()) / 1000;
  return null;
}

async function filteredProjects(req: AuthRequest, q: any, perms: Perms, extraWhere = '') {
  const f = projectFilters(q, req.user!.id, aggregatePerms(perms));
  const where = f.where ? f.where + (extraWhere ? ' AND ' + extraWhere : '') : (extraWhere ? 'WHERE ' + extraWhere : '');
  return (await query(`${PROJECT_SELECT} ${where} ORDER BY p.created_at DESC`, f.params)).rows;
}

// -----------------------------------------------------------------------------
// Dashboard (Visão Geral)
// -----------------------------------------------------------------------------
router.get('/dashboard', wrap(async (req, res) => {
  const perms = await requirePerm(req);
  const q = req.query as any;
  const all = await filteredProjects(req, baseFilters(q), perms);
  const inPeriod = (d: any) => (!q.de || new Date(d) >= new Date(q.de + 'T00:00:00')) && (!q.ate || new Date(d) <= new Date(q.ate + 'T23:59:59'));
  const projects = all.filter((p: any) => inPeriod(p.created_at));
  const open = (p: any) => p.etapa !== 'entregue' && !['reprovado', 'cancelado'].includes(p.situacao);
  const count = (fn: (p: any) => boolean) => projects.filter(fn).length;
  const cards = {
    total: projects.length,
    novas: count((p) => p.etapa === 'solicitacao_recebida' && p.situacao === 'ativo'),
    sem_responsavel: count((p) => open(p) && !p.responsavel_id),
    em_levantamento: count((p) => p.etapa === 'levantamento_requisitos' && open(p)),
    aguardando_aprovacao: count((p) => p.etapa === 'aguardando_aprovacao' && open(p)),
    backlog: count((p) => p.etapa === 'backlog' && open(p)),
    em_desenvolvimento: count((p) => p.etapa === 'em_desenvolvimento' && open(p)),
    em_homologacao: count((p) => p.etapa === 'testes_homologacao' && open(p)),
    em_implantacao: count((p) => p.etapa === 'implantacao' && open(p)),
    entregues: count((p) => p.etapa === 'entregue'),
    suspensos: count((p) => p.situacao === 'suspenso'),
    atrasados: count((p) => p.atrasado),
    revisao: count((p) => p.revisao_pendente),
  };
  // Agrupamentos contam cada projeto uma única vez (participantes não duplicam)
  const group = (key: (p: any) => string) => {
    const m = new Map<string, number>();
    for (const p of projects) { const k = key(p) || 'Não informado'; m.set(k, (m.get(k) || 0) + 1); }
    return [...m].map(([nome, quantidade]) => ({ nome, quantidade })).sort((a, b) => b.quantidade - a.quantidade);
  };
  const delivered = all.filter((p: any) => p.etapa === 'entregue' && p.data_conclusao_real && inPeriod(p.data_conclusao_real));
  const month = (d: any) => (d instanceof Date ? d.toISOString() : String(d)).slice(0, 7);
  const byMonth = new Map<string, number>();
  for (const p of delivered) byMonth.set(month(p.data_conclusao_real), (byMonth.get(month(p.data_conclusao_real)) || 0) + 1);
  const onTime = delivered.filter((p: any) => p.previsao_entrega).reduce((acc: any, p: any) => {
    acc[new Date(p.data_conclusao_real) <= new Date(p.previsao_entrega) ? 'dentro' : 'fora']++; return acc;
  }, { dentro: 0, fora: 0 });
  const semPrevisao = delivered.filter((p: any) => !p.previsao_entrega).length;

  const ids = all.map((p: any) => p.id);
  const hp: any[] = [];
  const hoursParams: any[] = [ids];
  if (q.de) { hoursParams.push(q.de); hp.push(`h.data >= $${hoursParams.length}::date`); }
  if (q.ate) { hoursParams.push(q.ate); hp.push(`h.data <= $${hoursParams.length}::date`); }
  const hw = hp.length ? ' AND ' + hp.join(' AND ') : '';
  const hoursByUser = ids.length ? (await query(`SELECT u.nome, sum(h.minutos)::int AS minutos FROM dev_horas h JOIN usuarios u ON u.id=h.usuario_id WHERE h.ativo AND h.projeto_id = ANY($1::uuid[]) ${hw} GROUP BY u.nome ORDER BY 2 DESC`, hoursParams)).rows : [];
  const hoursByProject = ids.length ? (await query(`SELECT p.protocolo || ' — ' || p.titulo AS nome, sum(h.minutos)::int AS minutos FROM dev_horas h JOIN dev_projetos p ON p.id=h.projeto_id WHERE h.ativo AND h.projeto_id = ANY($1::uuid[]) ${hw} GROUP BY 1 ORDER BY 2 DESC LIMIT 15`, hoursParams)).rows : [];

  const times = await timesFor(projects.map((p: any) => p.id));
  const avgPhase = PHASES.map((f) => {
    const vals = [...times.values()].map((t) => t[f]).filter((v) => v != null) as number[];
    return { fase: f, nome: PHASE_NAMES[f], projetos: vals.length, media_segundos: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  }).filter((x) => x.projetos);

  const year = Number(q.ano) || new Date().getFullYear();
  const evolution = Array.from({ length: 12 }, (_, i) => {
    const m = `${year}-${String(i + 1).padStart(2, '0')}`;
    return {
      nome: m, criados: all.filter((p: any) => month(p.created_at) === m).length,
      entregues: all.filter((p: any) => p.data_conclusao_real && month(p.data_conclusao_real) === m).length,
    };
  });
  res.json({
    cards,
    charts: {
      responsavel: group((p) => p.responsavel_nome || 'Sem responsável'), setor: group((p) => p.setor_nome), origem: group((p) => p.origem_nome),
      tipo: group((p) => p.tipo_nome), prioridade: group((p) => PRIORIDADE_NOMES[p.prioridade]), etapa: group((p) => ETAPA_NOMES[p.etapa]),
      entregas_mes: [...byMonth].sort().map(([nome, quantidade]) => ({ nome, quantidade })),
      horas_profissional: hoursByUser, horas_projeto: hoursByProject, tempo_medio_etapa: avgPhase,
      previsao: { ...onTime, sem_previsao: semPrevisao }, evolucao: evolution,
    },
    ano: year,
  });
}));

// -----------------------------------------------------------------------------
// Indicadores de tempo (independentes do SLA dos chamados)
// -----------------------------------------------------------------------------
async function timeRows(req: AuthRequest, q: any, perms: Perms) {
  const projects = await filteredProjects(req, q, perms);
  const times = await timesFor(projects.map((p: any) => p.id));
  const hours = projects.length ? (await query('SELECT projeto_id, sum(minutos)::int AS m FROM dev_horas WHERE ativo AND projeto_id = ANY($1::uuid[]) GROUP BY projeto_id', [projects.map((p: any) => p.id)])).rows : [];
  return projects.map((p: any) => {
    const t = times.get(p.id) || {};
    const row: any = { id: p.id, protocolo: p.protocolo, titulo: p.titulo, etapa: ETAPA_NOMES[p.etapa], situacao: SITUACAO_NOMES[p.situacao], responsavel: p.responsavel_nome || '—', cadastro_historico: p.cadastro_historico };
    for (const f of PHASES) row[f] = t[f] ?? null;
    row.total_entrega = totalUntilDelivery(p, t);
    row.minutos = Number(hours.find((h: any) => h.projeto_id === p.id)?.m || 0);
    return row;
  });
}

router.get('/indicators', wrap(async (req, res) => {
  const perms = await requirePerm(req, 'indicadores');
  const rows = await timeRows(req, req.query, perms);
  const summary = [...PHASES, 'total_entrega'].map((f) => {
    const vals = rows.map((r: any) => r[f]).filter((v: any) => v != null);
    return { fase: f, nome: f === 'total_entrega' ? 'Tempo total até a entrega' : PHASE_NAMES[f], projetos: vals.length, total: vals.reduce((a: number, b: number) => a + b, 0), media: vals.length ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null };
  });
  res.json({ rows, summary, fases: PHASES.map((f) => ({ codigo: f, nome: PHASE_NAMES[f] })), minutos_total: rows.reduce((n: number, r: any) => n + r.minutos, 0) });
}));

// -----------------------------------------------------------------------------
// Relatórios (JSON, PDF e Excel)
// -----------------------------------------------------------------------------
type Report = { title: string; columns: [string, string][]; rows: any[]; subtitle?: string };
const projectColumns: [string, string][] = [['protocolo', 'Protocolo'], ['titulo', 'Projeto'], ['tipo', 'Tipo'], ['setor', 'Setor'], ['responsavel', 'Responsável'],
  ['etapa', 'Etapa'], ['situacao', 'Situação'], ['prioridade', 'Prioridade'], ['progresso', 'Progresso'], ['entrada', 'Entrada'], ['previsao', 'Previsão'], ['conclusao', 'Conclusão']];
const mapProject = (p: any) => ({
  protocolo: p.protocolo, titulo: p.titulo, tipo: p.tipo_nome, setor: p.setor_nome || '—', responsavel: p.responsavel_nome || 'Sem responsável',
  etapa: ETAPA_NOMES[p.etapa], situacao: SITUACAO_NOMES[p.situacao], prioridade: PRIORIDADE_NOMES[p.prioridade], progresso: `${Number(p.progresso).toFixed(0)}%`,
  entrada: fmtDate(p.created_at), previsao: fmtDate(p.previsao_entrega) || '—', conclusao: fmtDate(p.data_conclusao_real) || '—', sistema: p.sistema_nome || 'Sem sistema',
  participantes: p.participantes || '—',
});
const groupReport = (title: string, projects: any[], key: (p: any) => string, label: string): Report => {
  const m = new Map<string, any>();
  for (const p of projects) {
    const k = key(p);
    const r = m.get(k) || { grupo: k, total: 0, andamento: 0, entregues: 0, atrasados: 0, suspensos: 0 };
    r.total++;
    if (p.etapa === 'entregue') r.entregues++; else if (!['reprovado', 'cancelado'].includes(p.situacao)) r.andamento++;
    if (p.atrasado) r.atrasados++;
    if (p.situacao === 'suspenso') r.suspensos++;
    m.set(k, r);
  }
  return { title, columns: [['grupo', label], ['total', 'Total'], ['andamento', 'Em andamento'], ['entregues', 'Entregues'], ['atrasados', 'Atrasados'], ['suspensos', 'Suspensos']], rows: [...m.values()].sort((a, b) => b.total - a.total) };
};

export const REPORTS: Record<string, string> = {
  andamento: 'Projetos em andamento', entregues: 'Projetos entregues', responsavel: 'Projetos por responsável', setor: 'Projetos por setor',
  sistema: 'Projetos por sistema', atrasados: 'Projetos atrasados', backlog: 'Backlog', horas: 'Horas trabalhadas', entregas: 'Histórico de entregas',
  produtividade: 'Produtividade da equipe', tempo_etapa: 'Tempo por etapa', projeto: 'Relatório individual do projeto',
};

async function buildReport(req: AuthRequest, kind: string, q: any, perms: Perms): Promise<Report> {
  const open = "(p.etapa <> 'entregue' AND p.situacao NOT IN ('reprovado','cancelado'))";
  switch (kind) {
    case 'andamento': return { title: REPORTS[kind], columns: projectColumns, rows: (await filteredProjects(req, q, perms, open)).map(mapProject) };
    case 'entregues': return { title: REPORTS[kind], columns: projectColumns, rows: (await filteredProjects(req, q, perms, "p.etapa='entregue'")).map(mapProject) };
    case 'atrasados': return { title: REPORTS[kind], columns: projectColumns, rows: (await filteredProjects(req, q, perms, `${open} AND p.previsao_entrega < CURRENT_DATE`)).map(mapProject) };
    case 'responsavel': return groupReport(REPORTS[kind], await filteredProjects(req, q, perms), (p) => p.responsavel_nome || 'Sem responsável', 'Responsável');
    case 'setor': return groupReport(REPORTS[kind], await filteredProjects(req, q, perms), (p) => p.setor_nome || 'Não informado', 'Setor');
    case 'sistema': return groupReport(REPORTS[kind], await filteredProjects(req, q, perms), (p) => p.sistema_nome || 'Sem sistema vinculado', 'Sistema');
    case 'backlog': {
      const rows = await filteredProjects(req, q, perms, "p.etapa='backlog' AND p.situacao='ativo'");
      rows.sort((a: any, b: any) => (a.backlog_ordem ?? 1e9) - (b.backlog_ordem ?? 1e9));
      return { title: REPORTS[kind], columns: [['posicao', 'Posição'], ['protocolo', 'Protocolo'], ['titulo', 'Projeto'], ['pontuacao', 'Pontuação'], ['prioridade', 'Prioridade'], ['complexidade', 'Complexidade'], ['responsavel', 'Responsável'], ['estimativa', 'Estimativa (h)']],
        rows: rows.map((p: any, i: number) => ({ posicao: i + 1, protocolo: p.protocolo, titulo: p.titulo, pontuacao: p.prioridade_pontuacao ?? '—', prioridade: PRIORIDADE_NOMES[p.prioridade], complexidade: p.complexidade_nome || '—', responsavel: p.responsavel_nome || '—', estimativa: p.estimativa_horas ?? '—' })) };
    }
    case 'horas': {
      const projects = await filteredProjects(req, baseFilters(q), perms);
      const params: any[] = [projects.map((p: any) => p.id)];
      const w: string[] = [];
      if (q.de) { params.push(q.de); w.push(`h.data >= $${params.length}::date`); }
      if (q.ate) { params.push(q.ate); w.push(`h.data <= $${params.length}::date`); }
      if (q.profissional) { params.push(id(q.profissional, 'Profissional')); w.push(`h.usuario_id = $${params.length}`); }
      if (!(perms.ver_equipe || perms.indicadores)) { params.push(req.user!.id); w.push(`h.usuario_id = $${params.length}`); }
      const rows = projects.length ? (await query(`SELECT h.data, u.nome AS profissional, p.protocolo, p.titulo, o.nome AS atividade, h.minutos, h.descricao, t.titulo AS tarefa
        FROM dev_horas h JOIN usuarios u ON u.id=h.usuario_id JOIN dev_projetos p ON p.id=h.projeto_id LEFT JOIN dev_tarefas t ON t.id=h.tarefa_id
        LEFT JOIN dev_opcoes o ON o.grupo='tipo_atividade' AND o.codigo=h.tipo_atividade
        WHERE h.ativo AND h.projeto_id = ANY($1::uuid[]) ${w.length ? 'AND ' + w.join(' AND ') : ''} ORDER BY h.data DESC`, params)).rows : [];
      const total = rows.reduce((n: number, r: any) => n + r.minutos, 0);
      return { title: REPORTS[kind], subtitle: `Total: ${fmtMinutes(total)}`, columns: [['data', 'Data'], ['profissional', 'Profissional'], ['protocolo', 'Protocolo'], ['titulo', 'Projeto'], ['tarefa', 'Tarefa'], ['atividade', 'Atividade'], ['duracao', 'Duração'], ['descricao', 'Descrição']],
        rows: rows.map((r: any) => ({ ...r, data: fmtDate(r.data), tarefa: r.tarefa || '—', duracao: fmtMinutes(r.minutos), descricao: r.descricao || '' })) };
    }
    case 'entregas': {
      const projects = await filteredProjects(req, baseFilters(q), perms);
      const params: any[] = [projects.map((p: any) => p.id)];
      const w: string[] = [];
      if (q.de) { params.push(q.de); w.push(`d.data >= $${params.length}::date`); }
      if (q.ate) { params.push(q.ate); w.push(`d.data <= $${params.length}::date`); }
      const rows = projects.length ? (await query(`SELECT d.*, p.protocolo, p.titulo, u.nome AS responsavel FROM dev_entregas d JOIN dev_projetos p ON p.id=d.projeto_id LEFT JOIN usuarios u ON u.id=d.responsavel_id
        WHERE d.projeto_id = ANY($1::uuid[]) ${w.length ? 'AND ' + w.join(' AND ') : ''} ORDER BY d.data DESC`, params)).rows : [];
      return { title: REPORTS[kind], columns: [['data', 'Data'], ['protocolo', 'Protocolo'], ['titulo', 'Projeto'], ['versao', 'Versão'], ['tipo', 'Tipo'], ['responsavel', 'Responsável'], ['homologacao', 'Homologação'], ['descricao', 'Descrição']],
        rows: rows.map((r: any) => ({ ...r, data: fmtDate(r.data), homologacao: r.resultado_homologacao.replaceAll('_', ' '), responsavel: r.responsavel || '—' })) };
    }
    case 'produtividade': {
      const projects = await filteredProjects(req, baseFilters(q), perms);
      const pids = projects.map((p: any) => p.id);
      const params: any[] = [pids];
      const w: string[] = [];
      if (q.de) { params.push(q.de); w.push(`>= $${params.length}::date`); }
      if (q.ate) { params.push(q.ate); w.push(`<= $${params.length}::date`); }
      const per = (col: string) => w.length ? ' AND ' + w.map((x) => `${col} ${x}`).join(' AND ') : '';
      const rows = pids.length ? (await query(`
        WITH pessoas AS (SELECT responsavel_id AS id FROM dev_projetos WHERE id = ANY($1::uuid[]) AND responsavel_id IS NOT NULL
          UNION SELECT usuario_id FROM dev_projeto_equipe WHERE projeto_id = ANY($1::uuid[]) AND ativo
          UNION SELECT usuario_id FROM dev_horas WHERE projeto_id = ANY($1::uuid[]) AND ativo)
        SELECT u.nome,
          (SELECT count(*) FROM dev_projetos p WHERE p.id = ANY($1::uuid[]) AND p.responsavel_id=u.id)::int AS responsavel,
          (SELECT count(*) FROM dev_projetos p WHERE p.id = ANY($1::uuid[]) AND p.responsavel_id=u.id AND p.etapa='entregue' ${per('p.data_conclusao_real')})::int AS entregues,
          (SELECT count(*) FROM dev_tarefas t WHERE t.projeto_id = ANY($1::uuid[]) AND t.responsavel_id=u.id AND t.ativo AND t.status='concluida' ${per('t.concluida_em::date')})::int AS tarefas_concluidas,
          (SELECT count(*) FROM dev_tarefas t WHERE t.projeto_id = ANY($1::uuid[]) AND t.responsavel_id=u.id AND t.ativo AND t.status<>'concluida')::int AS tarefas_pendentes,
          (SELECT COALESCE(sum(minutos),0) FROM dev_horas h WHERE h.projeto_id = ANY($1::uuid[]) AND h.usuario_id=u.id AND h.ativo ${per('h.data')})::int AS minutos
        FROM pessoas pe JOIN usuarios u ON u.id=pe.id ORDER BY u.nome`, params)).rows : [];
      return { title: REPORTS[kind], columns: [['nome', 'Profissional'], ['responsavel', 'Projetos como responsável'], ['entregues', 'Entregues'], ['tarefas_concluidas', 'Tarefas concluídas'], ['tarefas_pendentes', 'Tarefas pendentes'], ['horas', 'Horas registradas']],
        rows: rows.map((r: any) => ({ ...r, horas: fmtMinutes(r.minutos) })) };
    }
    case 'tempo_etapa': {
      const rows = await timeRows(req, q, perms);
      const cols: [string, string][] = [['protocolo', 'Protocolo'], ['titulo', 'Projeto'], ['etapa', 'Etapa atual']];
      for (const f of PHASES.filter((x) => x !== 'solicitacao_recebida')) cols.push([f, PHASE_NAMES[f]]);
      cols.push(['total_entrega', 'Total até a entrega'], ['horas', 'Horas trabalhadas']);
      return { title: REPORTS[kind], subtitle: 'Períodos aguardando informações ou suspensos não são contabilizados como tempo ativo da etapa. "Não registrado" indica ausência de dados (ex.: projetos históricos).',
        columns: cols, rows: rows.map((r: any) => { const o: any = { ...r, horas: fmtMinutes(r.minutos), total_entrega: fmtDuration(r.total_entrega) }; for (const f of PHASES) o[f] = fmtDuration(r[f]); return o; }) };
    }
    default: fail('Relatório inválido');
  }
}

async function projectReport(req: AuthRequest, projectId: string) {
  const a = await projectAccess(req, projectId);
  const p = (await query(`${PROJECT_SELECT} WHERE p.id=$1`, [a.project.id])).rows[0];
  const full = a.project;
  const [team, reqs, tasks, meetings, deliveries, hist, hours] = await Promise.all([
    query("SELECT u.nome, e.papel FROM dev_projeto_equipe e JOIN usuarios u ON u.id=e.usuario_id WHERE e.projeto_id=$1 AND e.ativo ORDER BY e.papel, u.nome", [p.id]),
    query('SELECT codigo, titulo, status, prioridade FROM dev_requisitos WHERE projeto_id=$1 ORDER BY codigo', [p.id]),
    query('SELECT t.titulo, t.status, t.peso, t.prazo, u.nome AS responsavel FROM dev_tarefas t LEFT JOIN usuarios u ON u.id=t.responsavel_id WHERE t.projeto_id=$1 AND t.ativo ORDER BY t.created_at', [p.id]),
    query('SELECT titulo, data, situacao FROM dev_reunioes WHERE projeto_id=$1 ORDER BY data', [p.id]),
    query('SELECT versao, data, tipo, resultado_homologacao, descricao FROM dev_entregas WHERE projeto_id=$1 ORDER BY data', [p.id]),
    query('SELECT h.created_at, h.descricao, h.justificativa, u.nome FROM dev_historico h LEFT JOIN usuarios u ON u.id=h.usuario_id WHERE h.projeto_id=$1 ORDER BY h.created_at', [p.id]),
    query('SELECT COALESCE(sum(minutos),0)::int AS m FROM dev_horas WHERE projeto_id=$1 AND ativo', [p.id]),
  ]);
  const times = (await timesFor([p.id])).get(p.id) || {};
  const sections: { title: string; lines: string[] }[] = [
    { title: 'Informações principais', lines: [
      `Projeto: ${p.titulo}`, `Tipo: ${p.tipo_nome || '—'} | Origem: ${p.origem_nome || '—'}`, `Setor: ${p.setor_nome || '—'} | Sistema: ${p.sistema_nome || '—'}`,
      `Responsável: ${p.responsavel_nome || 'Sem responsável'}`, `Etapa: ${ETAPA_NOMES[p.etapa]} | Situação: ${SITUACAO_NOMES[p.situacao]}`,
      `Prioridade: ${PRIORIDADE_NOMES[p.prioridade]}${p.prioridade_pontuacao != null ? ` (${p.prioridade_pontuacao} pts)` : ''} | Complexidade: ${p.complexidade_nome || '—'}`,
      `Progresso: ${Number(p.progresso).toFixed(0)}% | Horas registradas: ${fmtMinutes(hours.rows[0].m)}`,
      `Entrada: ${fmtDate(p.created_at)} | Início real: ${fmtDate(p.data_inicio_real) || '—'} | Previsão: ${fmtDate(p.previsao_entrega) || '—'} | Conclusão: ${fmtDate(p.data_conclusao_real) || '—'}`,
      ...(p.chamado_protocolo ? [`Chamado de origem: ${p.chamado_protocolo}`] : []),
    ] },
    { title: 'Descrição e objetivos', lines: [full.descricao, full.objetivo && `Objetivo: ${full.objetivo}`, full.beneficios && `Benefícios: ${full.beneficios}`].filter(Boolean) as string[] },
    { title: 'Equipe', lines: team.rows.map((t: any) => `${t.nome} — ${t.papel}`) },
    { title: 'Requisitos', lines: reqs.rows.map((r: any) => `${r.codigo} ${r.titulo} [${r.status}]`) },
    { title: 'Tarefas', lines: tasks.rows.map((t: any) => `${t.titulo} — ${t.status} (peso ${t.peso})${t.responsavel ? ' — ' + t.responsavel : ''}${t.prazo ? ' — prazo ' + fmtDate(t.prazo) : ''}`) },
    { title: 'Reuniões', lines: meetings.rows.map((m: any) => `${fmtDate(m.data)} — ${m.titulo} (${m.situacao})`) },
    { title: 'Entregas', lines: deliveries.rows.map((d: any) => `${fmtDate(d.data)} — versão ${d.versao} (${d.tipo}) — homologação: ${d.resultado_homologacao}`) },
    { title: 'Tempos por etapa', lines: PHASES.filter((f) => times[f] != null).map((f) => `${PHASE_NAMES[f]}: ${fmtDuration(times[f])}`).concat(totalUntilDelivery(p, times) != null ? [`Total até a entrega: ${fmtDuration(totalUntilDelivery(p, times))}`] : []) },
    { title: 'Histórico', lines: hist.rows.map((h: any) => `${new Date(h.created_at).toLocaleString('pt-BR')} — ${h.descricao}${h.justificativa ? ' | Justificativa: ' + h.justificativa : ''}${h.nome ? ' (' + h.nome + ')' : ''}`) },
  ];
  return { title: `${p.protocolo} — ${p.titulo}`, sections };
}

async function excel(report: Report | { title: string; sections: any[] }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SIC — Santa Casa de Pelotas';
  const sheet = wb.addWorksheet('Relatório');
  if ('sections' in report) {
    sheet.columns = [{ header: report.title, key: 'a', width: 140 }];
    for (const s of report.sections) { const r = sheet.addRow({ a: s.title }); r.font = { bold: true }; for (const l of s.lines.length ? s.lines : ['Não registrado']) sheet.addRow({ a: l }); sheet.addRow({}); }
  } else {
    sheet.columns = report.columns.map(([key, header]) => ({ key, header, width: ['titulo', 'descricao'].includes(key) ? 45 : 20 }));
    for (const row of report.rows) sheet.addRow(Object.fromEntries(report.columns.map(([k]) => [k, row[k] ?? ''])));
    sheet.autoFilter = { from: 'A1', to: { row: 1, column: report.columns.length } };
    if (report.subtitle) { sheet.addRow({}); sheet.addRow({ [report.columns[0][0]]: report.subtitle }); }
  }
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17365D' } };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  return wb.xlsx.writeBuffer();
}

function pdf(report: Report | { title: string; sections: any[] }, filtersText: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 30 });
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject);
    doc.fontSize(16).text('SIC — Gestão de Desenvolvimento | Santa Casa de Pelotas');
    doc.fontSize(12).text(report.title);
    doc.fontSize(8).fillColor('#444').text(`Gerado em ${new Date().toLocaleString('pt-BR')}${filtersText ? ' • Filtros: ' + filtersText : ''}`).fillColor('black');
    doc.moveDown();
    if ('sections' in report) {
      for (const s of report.sections) {
        doc.font('Helvetica-Bold').fontSize(11).text(s.title); doc.font('Helvetica').fontSize(9);
        for (const l of s.lines.length ? s.lines : ['Não registrado']) doc.text('• ' + l);
        doc.moveDown(0.6);
      }
    } else {
      if (report.subtitle) doc.fontSize(9).text(report.subtitle).moveDown(0.5);
      const cols = report.columns;
      const width = (doc.page.width - 60) / cols.length;
      let y = doc.y;
      const header = () => { doc.font('Helvetica-Bold').fontSize(7.5); cols.forEach(([, l], i) => doc.text(l, 30 + i * width, y, { width: width - 4 })); y += 24; doc.font('Helvetica').fontSize(7.5); };
      header();
      for (const row of report.rows) {
        const vals = cols.map(([k]) => String(row[k] ?? '—'));
        const h = Math.max(14, ...vals.map((v) => doc.heightOfString(v, { width: width - 4 }))) + 6;
        if (y + h > doc.page.height - 35) { doc.addPage(); y = 30; header(); }
        vals.forEach((v, i) => doc.text(v, 30 + i * width, y, { width: width - 4 }));
        y += h;
      }
      if (!report.rows.length) doc.text('Nenhum registro encontrado para os filtros informados.', 30, y);
      doc.text(`Total de registros: ${report.rows.length}`, 30, Math.min(y + 10, doc.page.height - 40));
    }
    doc.end();
  });
}

async function sendReport(res: Response, report: any, format: string, name: string, filtersText: string) {
  if (format === 'json') return res.json(report);
  const buffer = format === 'pdf' ? await pdf(report, filtersText) : await excel(report);
  res.setHeader('Content-Type', format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="desenvolvimento-${name}.${format}"`);
  res.send(Buffer.from(buffer as ArrayBuffer));
}

router.get('/reports/:kind', wrap(async (req, res) => {
  const kind = String(req.params.kind);
  const format = String(req.query.format || 'json');
  if (!['json', 'pdf', 'xlsx'].includes(format)) fail('Formato inválido');
  if (!REPORTS[kind]) fail('Relatório inválido');
  const q = req.query as any;
  const filtersText = Object.entries(q).filter(([k, v]) => !['format', 'token', 'projeto'].includes(k) && v).map(([k, v]) => `${k}=${v}`).join(', ');
  if (kind === 'projeto') {
    const perms = await requirePerm(req);
    if (format !== 'json' && !perms.exportar) fail('Você não possui permissão para exportar relatórios', 403);
    const report = await projectReport(req, id(q.projeto, 'Projeto'));
    return sendReport(res, report, format, 'projeto', '');
  }
  const perms = await requirePerm(req, 'indicadores');
  if (format !== 'json' && !perms.exportar) fail('Você não possui permissão para exportar relatórios', 403);
  const report = await buildReport(req, kind, q, perms);
  await query("INSERT INTO auditoria(usuario_id, acao, entidade, dados_novos) VALUES ($1,'dev_relatorio','dev_relatorios',$2)", [req.user!.id, JSON.stringify({ kind, format, filtros: filtersText })]).catch(() => undefined);
  return sendReport(res, report, format, kind, filtersText);
}));

/** Vínculo exibido na tela do chamado original (somente para quem pode ver o projeto). */
router.get('/tickets/:chamadoId/link', wrap(async (req, res) => {
  const p = (await query('SELECT id, protocolo, solicitante_id FROM dev_projetos WHERE chamado_id=$1', [id(req.params.chamadoId, 'Chamado')])).rows[0];
  if (!p) return res.json({ project: null });
  if (p.solicitante_id === req.user!.id) return res.json({ project: { id: p.id, protocolo: p.protocolo, link: `/collaborator/dev-requests/${p.id}` } });
  try { await projectAccess(req, p.id); } catch { return res.json({ project: null }); }
  res.json({ project: { id: p.id, protocolo: p.protocolo, link: `/dev/projetos/${p.id}` } });
}));

export default router;
