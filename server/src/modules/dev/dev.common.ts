import { Response, NextFunction } from 'express';
import { types } from 'pg';
import { pool, query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';

// Colunas DATE (sem horário) são devolvidas como 'AAAA-MM-DD', evitando deslocamento de fuso horário.
types.setTypeParser(1082, (v: string) => v);

// -----------------------------------------------------------------------------
// Constantes de domínio
// -----------------------------------------------------------------------------
export const ETAPAS = [
  'solicitacao_recebida', 'analise_inicial', 'levantamento_requisitos', 'analise_viabilidade',
  'aguardando_aprovacao', 'backlog', 'em_desenvolvimento', 'testes_homologacao', 'implantacao', 'entregue',
] as const;
export type Etapa = typeof ETAPAS[number];
export const ETAPA_NOMES: Record<string, string> = {
  solicitacao_recebida: 'Solicitação recebida', analise_inicial: 'Análise inicial',
  levantamento_requisitos: 'Levantamento de requisitos', analise_viabilidade: 'Análise de viabilidade',
  aguardando_aprovacao: 'Aguardando aprovação', backlog: 'Backlog', em_desenvolvimento: 'Em desenvolvimento',
  testes_homologacao: 'Testes e homologação', implantacao: 'Implantação', entregue: 'Entregue',
};
export const SITUACOES = ['ativo', 'aguardando_informacoes', 'suspenso', 'reprovado', 'cancelado'] as const;
export const SITUACAO_NOMES: Record<string, string> = {
  ativo: 'Ativo', aguardando_informacoes: 'Aguardando informações do solicitante', suspenso: 'Suspenso',
  reprovado: 'Reprovado', cancelado: 'Cancelado',
};
export const PRIORIDADES = ['baixa', 'media', 'alta', 'critica'];
export const PRIORIDADE_NOMES: Record<string, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta', critica: 'Crítica' };
export const PERMISSOES = [
  'visualizar', 'consultar', 'cadastrar', 'assumir', 'gerenciar', 'participar', 'ver_equipe', 'atribuir',
  'aprovar', 'priorizar', 'catalogo', 'indicadores', 'exportar', 'configurar',
] as const;
/** Permissões configuráveis na matriz: as do módulo + consulta restrita às reuniões em que o usuário foi convidado. */
export const PERMISSOES_CONFIG = [...PERMISSOES, 'reunioes_convidado'] as const;
export const ETAPAS_FINAIS = ['entregue'];
export const SITUACOES_ENCERRADAS = ['reprovado', 'cancelado'];

// -----------------------------------------------------------------------------
// Utilitários HTTP e validação
// -----------------------------------------------------------------------------
export function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}

export function wrap(fn: (req: AuthRequest, res: Response) => Promise<any>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => { fn(req, res).catch(next); };
}

export async function tx<T>(fn: (c: any) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function id(v: unknown, label = 'Identificador'): string {
  if (typeof v !== 'string' || !UUID.test(v)) fail(`${label} inválido`);
  return v;
}
export function optId(v: unknown, label?: string): string | null {
  return v === undefined || v === null || v === '' ? null : id(v, label);
}
export function text(v: unknown, opts: { required?: boolean; max?: number; label?: string } = {}): string | null {
  const max = opts.max ?? 10000;
  const label = opts.label ?? 'Campo';
  if (v === undefined || v === null || v === '') {
    if (opts.required) fail(`${label} é obrigatório`);
    return null;
  }
  if (typeof v !== 'string') fail(`${label} inválido`);
  const t = v.trim();
  if (!t) { if (opts.required) fail(`${label} é obrigatório`); return null; }
  if (t.length > max) fail(`${label} excede ${max} caracteres`);
  return t;
}
export function date(v: unknown, label = 'Data', required = false): string | null {
  if (v === undefined || v === null || v === '') { if (required) fail(`${label} é obrigatória`); return null; }
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v + 'T00:00:00Z'))) fail(`${label} inválida`);
  return v;
}
export function oneOf<T extends string>(v: unknown, list: readonly T[], label: string, fallback?: T): T {
  if ((v === undefined || v === null || v === '') && fallback !== undefined) return fallback;
  if (typeof v !== 'string' || !(list as readonly string[]).includes(v)) fail(`${label} inválido(a)`);
  return v as T;
}
export function ids(v: unknown, label = 'Lista'): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > 200) fail(`${label} inválida`);
  return [...new Set(v.map((x) => id(x, label)))];
}

// -----------------------------------------------------------------------------
// Instalação e permissões
// -----------------------------------------------------------------------------
let installedCache: { value: boolean; at: number } | null = null;
export async function isInstalled(): Promise<boolean> {
  if (installedCache && installedCache.value && Date.now() - installedCache.at < 60000) return true;
  const r = await query(`SELECT to_regclass('public.dev_projetos') IS NOT NULL AND to_regprocedure('dev_tem_permissao(uuid,text)') IS NOT NULL
    AND to_regclass('public.dev_reuniao_respostas') IS NOT NULL AND to_regprocedure('dev_elegivel_desenvolvedor(uuid)') IS NOT NULL AS ok`); // v2 e v3 aplicadas
  installedCache = { value: Boolean(r.rows[0]?.ok), at: Date.now() };
  return installedCache.value;
}
export async function requireInstalled() {
  if (!(await isInstalled())) fail('O módulo de Desenvolvimento aguarda a aplicação da migration (npm run dev:migrate).', 503);
}

export type Perms = Record<typeof PERMISSOES[number], boolean>;
export async function getPerms(userId: string, c?: any): Promise<Perms> {
  const runner = c ?? { query };
  const r = await runner.query('SELECT p, dev_tem_permissao($1, p) AS ok FROM unnest($2::text[]) p', [userId, PERMISSOES as unknown as string[]]);
  const out = {} as Perms;
  for (const row of r.rows) (out as any)[row.p] = Boolean(row.ok);
  if (!out.visualizar) for (const k of PERMISSOES) if (k !== 'visualizar') (out as any)[k] = false;
  return out;
}
export async function requirePerm(req: AuthRequest, ...needed: (typeof PERMISSOES[number])[]): Promise<Perms> {
  await requireInstalled();
  const p = await getPerms(req.user!.id);
  if (!p.visualizar || needed.some((n) => !p[n])) fail('Acesso negado ao módulo de Desenvolvimento', 403);
  return p;
}
export async function requireAnyPerm(req: AuthRequest, ...options: (typeof PERMISSOES[number])[]): Promise<Perms> {
  await requireInstalled();
  const p = await getPerms(req.user!.id);
  if (!p.visualizar || !options.some((n) => p[n])) fail('Acesso negado ao módulo de Desenvolvimento', 403);
  return p;
}
/** Permissões operacionais/gestão que dão visão completa de todos os projetos. */
export function operatesAll(p: Perms) {
  return p.ver_equipe || p.atribuir || p.aprovar || p.assumir || p.priorizar;
}
/** Usuários que podem ver todos os projetos (fila, equipe, gestão ou consulta). */
export function seesAll(p: Perms) {
  return operatesAll(p) || p.consultar;
}
/** Modo visualização: acompanha os projetos sem nenhuma ação (ex.: Técnico de Suporte da T.I.). */
export function isConsultaOnly(p: Perms) {
  return p.visualizar && !operatesAll(p) && !p.cadastrar && !p.gerenciar && !p.participar;
}

export interface ProjectAccess {
  project: any;
  perms: Perms;
  isResponsible: boolean;
  isMember: boolean;
  canEdit: boolean;       // dados do projeto, etapas, equipe, entregas
  canContribute: boolean; // tarefas, requisitos, reuniões, mensagens, anexos, horas
  readOnly: boolean;      // somente consulta: sem dados internos e sem nenhuma alteração
}
export async function projectAccess(req: AuthRequest, projectId: string, c?: any, lock = false): Promise<ProjectAccess> {
  await requireInstalled();
  const runner = c ?? { query };
  const project = (await runner.query(`SELECT * FROM dev_projetos WHERE id = $1 ${lock ? 'FOR UPDATE' : ''}`, [id(projectId, 'Projeto')])).rows[0];
  if (!project) fail('Projeto não encontrado', 404);
  const perms = await getPerms(req.user!.id, c);
  const uid = req.user!.id;
  const isResponsible = project.responsavel_id === uid;
  const isMember = isResponsible || (await runner.query('SELECT 1 FROM dev_projeto_equipe WHERE projeto_id=$1 AND usuario_id=$2 AND ativo LIMIT 1', [project.id, uid])).rowCount > 0;
  if (!perms.visualizar || !(seesAll(perms) || isMember)) fail('Acesso negado a este projeto', 403);
  const readOnly = !isMember && !operatesAll(perms);
  const canEdit = !readOnly && (perms.atribuir || (perms.gerenciar && isResponsible));
  const canContribute = canEdit || (isMember && (perms.participar || perms.gerenciar));
  return { project, perms, isResponsible, isMember, canEdit, canContribute, readOnly };
}
/** Bloqueia áreas internas do projeto (requisitos, reuniões, comunicação, entregas) no modo consulta. */
export function denyReadOnly(a: ProjectAccess) {
  if (a.readOnly) fail('Acesso somente para acompanhar o andamento do projeto', 403);
}

// -----------------------------------------------------------------------------
// Histórico, intervalos, progresso e notificações
// -----------------------------------------------------------------------------
export async function history(c: any, projetoId: string, usuarioId: string | null, tipo: string, descricao: string, extra: {
  etapa_anterior?: string | null; etapa_nova?: string | null; situacao_anterior?: string | null; situacao_nova?: string | null;
  justificativa?: string | null; dados?: any;
} = {}) {
  await c.query(
    `INSERT INTO dev_historico(projeto_id, usuario_id, tipo, descricao, etapa_anterior, etapa_nova, situacao_anterior, situacao_nova, justificativa, dados)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [projetoId, usuarioId, tipo, descricao, extra.etapa_anterior ?? null, extra.etapa_nova ?? null, extra.situacao_anterior ?? null,
      extra.situacao_nova ?? null, extra.justificativa ?? null, extra.dados ? JSON.stringify(extra.dados) : null],
  );
}

/**
 * Sincroniza os intervalos abertos com o estado atual do projeto.
 * - Etapa: contabiliza somente enquanto a situação é "ativo" (espera/suspensão pausam a etapa).
 * - Situação: registra o tempo aguardando informações ou suspenso.
 * - Sem responsável: enquanto o projeto não tiver responsável e não estiver encerrado.
 * Nunca cria intervalos retroativos: o início é sempre o momento informado (padrão: agora).
 */
export async function syncIntervals(c: any, projetoId: string, at?: string | Date) {
  const p = (await c.query('SELECT etapa, situacao, responsavel_id FROM dev_projetos WHERE id=$1', [projetoId])).rows[0];
  const when = at ?? new Date();
  const closed = p.etapa === 'entregue' || SITUACOES_ENCERRADAS.includes(p.situacao);
  const wanted: Record<string, string | null> = {
    etapa: !closed && p.situacao === 'ativo' ? p.etapa : null,
    situacao: !closed && ['aguardando_informacoes', 'suspenso'].includes(p.situacao) ? p.situacao : null,
    sem_responsavel: !closed && !p.responsavel_id ? 'sem_responsavel' : null,
  };
  const open = (await c.query('SELECT id, tipo, fase FROM dev_intervalos WHERE projeto_id=$1 AND fim IS NULL', [projetoId])).rows;
  for (const tipo of Object.keys(wanted)) {
    const current = open.find((o: any) => o.tipo === tipo);
    if (current && current.fase === wanted[tipo]) continue;
    if (current) await c.query('UPDATE dev_intervalos SET fim = GREATEST(inicio, $2::timestamptz) WHERE id=$1', [current.id, when]);
    if (wanted[tipo]) await c.query('INSERT INTO dev_intervalos(projeto_id, tipo, fase, inicio) VALUES ($1,$2,$3,$4)', [projetoId, tipo, wanted[tipo], when]);
  }
}

/** Progresso ponderado pelas tarefas concluídas (peso igual = percentual simples). */
export async function recalcProgress(c: any, projetoId: string) {
  await c.query(
    `UPDATE dev_projetos SET progresso = COALESCE((
       SELECT round(100.0 * sum(peso) FILTER (WHERE status='concluida') / NULLIF(sum(peso),0), 2)
       FROM dev_tarefas WHERE projeto_id=$1 AND ativo), 0)
     WHERE id=$1`, [projetoId]);
}

export async function notifyConfig(c?: any): Promise<Record<string, any>> {
  const runner = c ?? { query };
  const r = await runner.query("SELECT valor FROM configuracoes WHERE chave='dev_notificacoes'");
  return r.rows[0]?.valor ?? {};
}

export async function notify(c: any, evento: string, userIds: (string | null | undefined)[], titulo: string, mensagem: string, link: string, exceptUserId?: string) {
  const cfg = await notifyConfig(c);
  if (cfg[evento] === false) return;
  const unique = [...new Set(userIds.filter((u): u is string => !!u && u !== exceptUserId))];
  for (const u of unique) {
    await c.query(
      `INSERT INTO notificacoes(usuario_id, titulo, mensagem, tipo, link) VALUES ($1, $2, $3, 'desenvolvimento', $4)`,
      [u, titulo.slice(0, 150), mensagem, link.slice(0, 255)],
    );
  }
}

/** Destinatários padrão de um projeto: responsável + equipe ativa. */
export async function projectRecipients(c: any, projetoId: string): Promise<string[]> {
  const r = await c.query(
    `SELECT responsavel_id AS u FROM dev_projetos WHERE id=$1 AND responsavel_id IS NOT NULL
     UNION SELECT usuario_id FROM dev_projeto_equipe WHERE projeto_id=$1 AND ativo`, [projetoId]);
  return r.rows.map((x: any) => x.u);
}

/** Gestores do módulo (aprovação / atribuição) para avisos de nova solicitação e aprovação. */
export async function managerRecipients(c: any, perm: 'atribuir' | 'aprovar'): Promise<string[]> {
  const r = await c.query(
    `SELECT u.id FROM usuarios u WHERE u.ativo AND dev_tem_permissao(u.id, $1) LIMIT 200`, [perm]);
  return r.rows.map((x: any) => x.id);
}

export async function nextProtocol(c: any): Promise<string> {
  const r = await c.query("SELECT 'DEV-' || lpad(nextval('seq_dev_protocolo')::text, 6, '0') AS p");
  return r.rows[0].p;
}

export async function optionExists(c: any, grupo: string, codigo: unknown, label: string, required = true): Promise<string | null> {
  if (codigo === undefined || codigo === null || codigo === '') { if (required) fail(`${label} é obrigatório(a)`); return null; }
  if (typeof codigo !== 'string') fail(`${label} inválido(a)`);
  const r = await c.query('SELECT ativo FROM dev_opcoes WHERE grupo=$1 AND codigo=$2', [grupo, codigo]);
  if (!r.rowCount) fail(`${label} inválido(a)`);
  return codigo;
}

export function devErrorHandler(e: any, _req: AuthRequest, res: Response, _next: NextFunction) {
  if (!e.status) console.error('Desenvolvimento:', e);
  const status = e.status || (e.code === '23505' ? 409 : e.code === '40001' ? 409 : 400);
  const message = e.code === '23505' ? 'Registro duplicado' :
    e.code === '23503' ? 'Registro referenciado inválido ou em uso' :
    e.code === '23514' ? 'Dados inválidos para a regra do banco' :
    e.code === 'LIMIT_FILE_SIZE' ? 'Arquivo excede o tamanho máximo permitido' :
    e.message || 'Erro no módulo de Desenvolvimento';
  res.status(status).json({ error: message });
}
