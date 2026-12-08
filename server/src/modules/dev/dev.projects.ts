import path from 'path';
import { Router } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import {
  ETAPAS, ETAPA_NOMES, SITUACAO_NOMES, PRIORIDADES, PRIORIDADE_NOMES, SITUACOES_ENCERRADAS,
  fail, wrap, tx, id, optId, text, date, oneOf, ids, requireInstalled, isInstalled, getPerms, requirePerm, requireAnyPerm, seesAll,
  projectAccess, history, syncIntervals, notify, projectRecipients, managerRecipients, nextProtocol, optionExists, Perms,
} from './dev.common.js';
import { devUpload, bodyData, cleanupFiles } from './dev.uploads.js';

const router = Router();
const idx = (e: string) => ETAPAS.indexOf(e as any);
const link = (pid: string) => `/dev/projetos/${pid}`;

// -----------------------------------------------------------------------------
// Consulta de projetos (fila, meus projetos, entregues, kanban)
// -----------------------------------------------------------------------------
export const PROJECT_SELECT = `
  SELECT p.id, p.protocolo, p.titulo, p.origem, p.tipo, p.complexidade, p.etapa, p.situacao, p.prioridade,
         p.prioridade_pontuacao, p.prioridade_manual, p.progresso, p.created_at, p.updated_at, p.previsao_entrega,
         p.data_inicio_real, p.data_conclusao_real, p.inicio_desenvolvimento_em, p.responsavel_id, p.solicitante_id,
         p.setor_solicitante_id, p.sistema_id, p.backlog_ordem, p.estimativa_horas, p.canal, p.cadastro_historico,
         p.revisao_pendente, p.revisao_motivo, p.versao, p.aprovado_em,
         oo.nome AS origem_nome, ot.nome AS tipo_nome, oc.nome AS complexidade_nome,
         s.nome AS setor_nome, r.nome AS responsavel_nome, so.nome AS solicitante_nome, si.nome AS sistema_nome,
         ch.protocolo AS chamado_protocolo, p.chamado_id,
         (SELECT string_agg(DISTINCT u.nome, ', ') FROM dev_projeto_equipe e JOIN usuarios u ON u.id=e.usuario_id WHERE e.projeto_id=p.id AND e.ativo) AS participantes,
         (SELECT string_agg(DISTINCT st.nome, ', ') FROM dev_projeto_setores ps JOIN setores st ON st.id=ps.setor_id WHERE ps.projeto_id=p.id) AS setores_beneficiados,
         (p.previsao_entrega IS NOT NULL AND p.previsao_entrega < CURRENT_DATE AND p.etapa <> 'entregue' AND p.situacao NOT IN ('reprovado','cancelado')) AS atrasado
  FROM dev_projetos p
  LEFT JOIN dev_opcoes oo ON oo.grupo='origem' AND oo.codigo=p.origem
  LEFT JOIN dev_opcoes ot ON ot.grupo='tipo_projeto' AND ot.codigo=p.tipo
  LEFT JOIN dev_opcoes oc ON oc.grupo='complexidade' AND oc.codigo=p.complexidade
  LEFT JOIN setores s ON s.id=p.setor_solicitante_id
  LEFT JOIN usuarios r ON r.id=p.responsavel_id
  LEFT JOIN usuarios so ON so.id=p.solicitante_id
  LEFT JOIN dev_sistemas si ON si.id=p.sistema_id
  LEFT JOIN chamados ch ON ch.id=p.chamado_id`;

/** Monta WHERE de projetos a partir dos filtros e da visibilidade do usuário. */
export function projectFilters(q: any, userId: string, perms: Perms, alias = 'p') {
  const params: any[] = [];
  const where: string[] = [];
  const add = (sql: string, v: any) => { params.push(v); where.push(sql.replaceAll('?', `$${params.length}`)); };
  if (!seesAll(perms)) add(`(${alias}.responsavel_id = ? OR EXISTS (SELECT 1 FROM dev_projeto_equipe e WHERE e.projeto_id=${alias}.id AND e.usuario_id=? AND e.ativo))`, userId);
  if (q.responsavel) add(`${alias}.responsavel_id = ?::uuid`, id(q.responsavel, 'Responsável'));
  if (q.participante) add(`EXISTS (SELECT 1 FROM dev_projeto_equipe e WHERE e.projeto_id=${alias}.id AND e.usuario_id=?::uuid AND e.ativo)`, id(q.participante, 'Participante'));
  if (q.setor) add(`(${alias}.setor_solicitante_id = ?::uuid OR EXISTS (SELECT 1 FROM dev_projeto_setores ps WHERE ps.projeto_id=${alias}.id AND ps.setor_id=?::uuid))`, id(q.setor, 'Setor'));
  if (q.origem) add(`${alias}.origem = ?`, String(q.origem));
  if (q.tipo) add(`${alias}.tipo = ?`, String(q.tipo));
  if (q.etapa) add(`${alias}.etapa = ?`, oneOf(q.etapa, ETAPAS, 'Etapa'));
  if (q.situacao) add(`${alias}.situacao = ?`, String(q.situacao));
  if (q.prioridade) add(`${alias}.prioridade = ?`, oneOf(q.prioridade, PRIORIDADES, 'Prioridade'));
  if (q.sistema) add(`${alias}.sistema_id = ?::uuid`, id(q.sistema, 'Sistema'));
  if (q.de) add(`${alias}.created_at >= ?::date`, date(q.de, 'Data inicial'));
  if (q.ate) add(`${alias}.created_at < (?::date + 1)`, date(q.ate, 'Data final'));
  if (q.sem_responsavel === 'true') where.push(`${alias}.responsavel_id IS NULL`);
  if (q.atrasados === 'true') where.push(`(${alias}.previsao_entrega < CURRENT_DATE AND ${alias}.etapa <> 'entregue' AND ${alias}.situacao NOT IN ('reprovado','cancelado'))`);
  if (q.revisao === 'true') where.push(`${alias}.revisao_pendente`);
  if (q.abertos === 'true') where.push(`(${alias}.etapa <> 'entregue' AND ${alias}.situacao NOT IN ('reprovado','cancelado'))`);
  if (q.q) add(`(${alias}.protocolo ILIKE ? OR ${alias}.titulo ILIKE ?)`, `%${String(q.q).slice(0, 100)}%`);
  return { where: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

router.get('/projects', wrap(async (req, res) => {
  const perms = await requirePerm(req);
  const q = { ...req.query } as any;
  if (q.escopo === 'meus') { q.escopoMeus = true; }
  const f = projectFilters(q, req.user!.id, perms);
  let where = f.where;
  if (q.escopoMeus) {
    f.params.push(req.user!.id);
    const n = f.params.length;
    where += (where ? ' AND ' : 'WHERE ') + `(p.responsavel_id = $${n} OR EXISTS (SELECT 1 FROM dev_projeto_equipe e WHERE e.projeto_id=p.id AND e.usuario_id=$${n} AND e.ativo))`;
  }
  const rows = (await query(`${PROJECT_SELECT} ${where} ORDER BY p.updated_at DESC LIMIT 2000`, f.params)).rows;
  res.json({ projects: rows });
}));

// -----------------------------------------------------------------------------
// Metadados para formulários
// -----------------------------------------------------------------------------
router.get('/meta', wrap(async (req, res) => {
  await requireInstalled();
  const perms = await getPerms(req.user!.id);
  const options = (await query('SELECT grupo, codigo, nome, ordem, ativo FROM dev_opcoes ORDER BY grupo, ordem, nome')).rows;
  const sectors = (await query('SELECT id, nome FROM setores WHERE ativo ORDER BY nome')).rows;
  const systems = (await query("SELECT id, nome, sigla, situacao FROM dev_sistemas ORDER BY nome")).rows;
  let users: any[] = [];
  let eligible: any[] = [];
  if (perms.visualizar) {
    users = (await query("SELECT u.id, u.nome, u.login, s.nome AS setor FROM usuarios u LEFT JOIN setores s ON s.id=u.setor_id WHERE u.ativo ORDER BY u.nome LIMIT 5000")).rows;
    // Desenvolvedores elegíveis: carregados das permissões atuais (Master, Gestor de T.I. autorizado, perfil Desenvolvedor autorizado)
    eligible = (await query(`
      SELECT u.id, u.nome, u.login, pf.nome AS perfil FROM usuarios u JOIN perfis pf ON pf.id=u.perfil_id
      WHERE u.ativo AND dev_elegivel_desenvolvedor(u.id)
      ORDER BY u.nome LIMIT 1000`)).rows;
  }
  const matrix = (await query("SELECT valor FROM configuracoes WHERE chave='dev_prioridade_matriz'")).rows[0]?.valor;
  res.json({ permissions: perms, options, sectors, systems, users, eligible, matrix, etapas: ETAPAS.map((e) => ({ codigo: e, nome: ETAPA_NOMES[e] })), situacoes: SITUACAO_NOMES });
}));

router.get('/permissions', wrap(async (req, res) => {
  const installed = await isInstalled();
  res.json({ installed, permissions: installed ? await getPerms(req.user!.id) : {} });
}));

// -----------------------------------------------------------------------------
// Elegibilidade e helpers
// -----------------------------------------------------------------------------
async function assertEligible(c: any, userId: string, label = 'Responsável') {
  const r = await c.query('SELECT 1 FROM usuarios u WHERE u.id=$1 AND u.ativo AND dev_elegivel_desenvolvedor(u.id)', [userId]);
  if (!r.rowCount) fail(`${label} não pertence à equipe de desenvolvimento autorizada`);
}
async function assertActiveUser(c: any, userId: string, label = 'Usuário') {
  if (!(await c.query('SELECT 1 FROM usuarios WHERE id=$1 AND ativo', [userId])).rowCount) fail(`${label} inválido ou inativo`);
}
async function storeAttachments(c: any, files: Express.Multer.File[], projetoId: string, userId: string, entidade: string, interno: boolean, descricao: string | null = null, categoria = 'outros') {
  for (const f of files) {
    await c.query(`INSERT INTO dev_anexos(projeto_id, entidade, entidade_id, categoria, descricao, nome_original, caminho, mime_type, tamanho_bytes, interno, enviado_por_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [projetoId, entidade, projetoId, categoria, descricao, f.originalname.slice(0, 255), path.relative(process.cwd(), f.path), f.mimetype, f.size, interno, userId]);
  }
}
function checkVersion(project: any, versao: unknown) {
  if (versao !== undefined && versao !== null && Number(versao) !== Number(project.versao)) {
    fail('Este projeto foi alterado por outro usuário. Recarregue a página para ver a versão atual.', 409);
  }
}
async function touch(c: any, pid: string) {
  await c.query('UPDATE dev_projetos SET versao = versao + 1, updated_at = now() WHERE id=$1', [pid]);
}

// -----------------------------------------------------------------------------
// Cadastro interno (+ Novo Projeto)
// -----------------------------------------------------------------------------
router.post('/projects', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    const perms = await requirePerm(req, 'cadastrar');
    const b = bodyData(req);
    const result = await tx(async (c) => {
      const etapa = oneOf(b.etapa, ETAPAS, 'Etapa atual', 'solicitacao_recebida');
      const responsavel = optId(b.responsavel_id, 'Responsável');
      if (responsavel) {
        await assertEligible(c, responsavel);
        if (responsavel !== req.user!.id && !perms.atribuir) fail('Somente quem possui permissão de atribuir pode definir outro responsável');
      }
      const prioridade = oneOf(b.prioridade, PRIORIDADES as any, 'Prioridade', 'media' as any);
      const inicio = date(b.data_inicio_real, 'Data real de início');
      const conclusao = date(b.data_conclusao_real, 'Data real de conclusão');
      if (conclusao && etapa !== 'entregue') fail('A data real de conclusão só pode ser informada para projetos entregues');
      const protocolo = await nextProtocol(c);
      const p = (await c.query(`INSERT INTO dev_projetos(protocolo, titulo, descricao, objetivo, beneficios, origem, tipo, complexidade, setor_solicitante_id, sistema_id,
          responsavel_id, etapa, prioridade, prioridade_manual, data_inicio_real, previsao_entrega, data_conclusao_real, observacoes_internas, estimativa_horas,
          canal, cadastro_historico, created_by, inicio_desenvolvimento_em, backlog_ordem)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,'interno',$20,$21,$22,
          CASE WHEN $12='backlog' THEN (SELECT COALESCE(max(backlog_ordem),0)+1 FROM dev_projetos WHERE etapa='backlog') END)
        RETURNING *`, [
        protocolo, text(b.titulo, { required: true, max: 255, label: 'Nome do projeto' }), text(b.descricao, { label: 'Descrição' }),
        text(b.objetivo, { label: 'Objetivo' }), text(b.beneficios, { label: 'Benefícios esperados' }),
        await optionExists(c, 'origem', b.origem, 'Origem'), await optionExists(c, 'tipo_projeto', b.tipo, 'Tipo de projeto'),
        await optionExists(c, 'complexidade', b.complexidade, 'Complexidade', false),
        optId(b.setor_solicitante_id, 'Setor'), optId(b.sistema_id, 'Sistema'), responsavel, etapa, prioridade, b.prioridade ? true : false,
        inicio, date(b.previsao_entrega, 'Previsão de entrega'), conclusao, text(b.observacoes_internas, { label: 'Observações internas' }),
        b.estimativa_horas === '' || b.estimativa_horas == null ? null : Number(b.estimativa_horas),
        etapa === 'entregue', req.user!.id, etapa === 'em_desenvolvimento' && inicio ? inicio : null,
      ])).rows[0];
      for (const s of ids(b.setores, 'Setores beneficiados')) await c.query('INSERT INTO dev_projeto_setores(projeto_id, setor_id) VALUES ($1,$2)', [p.id, s]);
      for (const u of ids(b.participantes, 'Participantes')) {
        if (u === responsavel) continue;
        await assertEligible(c, u, 'Participante');
        await c.query("INSERT INTO dev_projeto_equipe(projeto_id, usuario_id, papel, adicionado_por) VALUES ($1,$2,'desenvolvedor',$3)", [p.id, u, req.user!.id]);
      }
      await history(c, p.id, req.user!.id, 'cadastro',
        `Projeto cadastrado internamente na etapa "${ETAPA_NOMES[etapa]}". Tempos de etapas anteriores ao cadastro não foram registrados.`,
        { etapa_nova: etapa, situacao_nova: 'ativo', dados: { origem: p.origem, tipo: p.tipo, historico: etapa === 'entregue' } });
      if (responsavel) await history(c, p.id, req.user!.id, 'responsavel', 'Responsável principal definido no cadastro', { dados: { responsavel_id: responsavel } });
      await syncIntervals(c, p.id);
      await storeAttachments(c, files, p.id, req.user!.id, 'projeto', true);
      await notify(c, 'atribuicao', [responsavel], `Projeto atribuído: ${protocolo}`, `Você é o responsável pelo projeto "${p.titulo}".`, link(p.id), req.user!.id);
      return p;
    });
    res.status(201).json({ project: result });
  } catch (e) {
    cleanupFiles(files);
    throw e;
  }
}));

// -----------------------------------------------------------------------------
// Detalhe e edição
// -----------------------------------------------------------------------------
router.get('/projects/:id', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  const project = (await query(`${PROJECT_SELECT} WHERE p.id=$1`, [a.project.id])).rows[0];
  const full = (await query(`SELECT descricao, objetivo, beneficios, processo_atual, problemas, funcionalidades, observacoes_internas, chamado_status_original FROM dev_projetos WHERE id=$1`, [a.project.id])).rows[0];
  const team = (await query(`SELECT e.*, u.nome, a.nome AS adicionado_por_nome, rm.nome AS removido_por_nome FROM dev_projeto_equipe e
      JOIN usuarios u ON u.id=e.usuario_id LEFT JOIN usuarios a ON a.id=e.adicionado_por LEFT JOIN usuarios rm ON rm.id=e.removido_por
      WHERE e.projeto_id=$1 ORDER BY e.ativo DESC, e.created_at`, [a.project.id])).rows;
  const setores = (await query('SELECT s.id, s.nome FROM dev_projeto_setores ps JOIN setores s ON s.id=ps.setor_id WHERE ps.projeto_id=$1 ORDER BY s.nome', [a.project.id])).rows;
  const evaluations = (await query(`SELECT a.*, u.nome AS usuario_nome FROM dev_avaliacoes_prioridade a LEFT JOIN usuarios u ON u.id=a.usuario_id WHERE projeto_id=$1 ORDER BY created_at DESC`, [a.project.id])).rows;
  const nextTasks = (await query(`SELECT t.id, t.titulo, t.prazo, t.status, u.nome AS responsavel_nome FROM dev_tarefas t LEFT JOIN usuarios u ON u.id=t.responsavel_id
      WHERE t.projeto_id=$1 AND t.ativo AND t.status <> 'concluida' ORDER BY t.prazo NULLS LAST, t.created_at LIMIT 8`, [a.project.id])).rows;
  const nextMeetings = (await query(`SELECT id, titulo, data, hora FROM dev_reunioes WHERE projeto_id=$1 AND situacao='agendada' AND data >= CURRENT_DATE ORDER BY data, hora LIMIT 5`, [a.project.id])).rows;
  const hours = (await query('SELECT COALESCE(sum(minutos),0)::int AS minutos FROM dev_horas WHERE projeto_id=$1 AND ativo', [a.project.id])).rows[0].minutos;
  const taskCount = (await query("SELECT count(*)::int AS total, count(*) FILTER (WHERE status='concluida')::int AS concluidas FROM dev_tarefas WHERE projeto_id=$1 AND ativo", [a.project.id])).rows[0];
  const access = { canEdit: a.canEdit, canContribute: a.canContribute, isResponsible: a.isResponsible, isMember: a.isMember, readOnly: a.readOnly, perms: a.perms };
  if (a.readOnly) {
    // Modo consulta: somente o andamento — sem observações internas, avaliações, reuniões ou horas.
    const { observacoes_internas, chamado_status_original, ...publicFull } = full;
    const { revisao_motivo, prioridade_manual, ...publicProject } = project;
    return res.json({
      project: { ...publicProject, ...publicFull }, team: team.filter((m: any) => m.ativo).map((m: any) => ({ id: m.id, nome: m.nome, papel: m.papel, ativo: m.ativo, created_at: m.created_at })),
      setores, evaluations: [], nextTasks, nextMeetings: [], minutos: null, tasks: taskCount, access,
    });
  }
  res.json({ project: { ...project, ...full }, team, setores, evaluations, nextTasks, nextMeetings, minutos: hours, tasks: taskCount, access });
}));

router.put('/projects/:id', wrap(async (req, res) => {
  const b = req.body || {};
  const updated = await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.canEdit) fail('Somente o responsável ou um gestor pode editar o projeto', 403);
    checkVersion(a.project, b.versao);
    const p = a.project;
    const next: Record<string, any> = {
      titulo: text(b.titulo, { required: true, max: 255, label: 'Nome do projeto' }),
      descricao: text(b.descricao, { label: 'Descrição' }), objetivo: text(b.objetivo, { label: 'Objetivo' }),
      beneficios: text(b.beneficios, { label: 'Benefícios' }), processo_atual: text(b.processo_atual), problemas: text(b.problemas),
      funcionalidades: text(b.funcionalidades), origem: await optionExists(c, 'origem', b.origem, 'Origem'),
      tipo: await optionExists(c, 'tipo_projeto', b.tipo, 'Tipo de projeto'),
      complexidade: await optionExists(c, 'complexidade', b.complexidade, 'Complexidade', false),
      setor_solicitante_id: optId(b.setor_solicitante_id, 'Setor'), sistema_id: optId(b.sistema_id, 'Sistema'),
      data_inicio_real: date(b.data_inicio_real, 'Data real de início'), previsao_entrega: date(b.previsao_entrega, 'Previsão de entrega'),
      data_conclusao_real: date(b.data_conclusao_real, 'Data real de conclusão'),
      observacoes_internas: text(b.observacoes_internas), estimativa_horas: b.estimativa_horas === '' || b.estimativa_horas == null ? null : Number(b.estimativa_horas),
    };
    if (next.estimativa_horas !== null && (!Number.isFinite(next.estimativa_horas) || next.estimativa_horas < 0)) fail('Estimativa de esforço inválida');
    if (next.data_conclusao_real && p.etapa !== 'entregue') fail('A data real de conclusão só pode ser informada após a entrega');
    const fmt = (v: any) => v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? null : String(v);
    const changed = Object.keys(next).filter((k) => fmt(p[k]) !== fmt(next[k]));
    if (changed.length) {
      const sets = changed.map((k, i) => `${k} = $${i + 2}`).join(', ');
      await c.query(`UPDATE dev_projetos SET ${sets} WHERE id=$1`, [p.id, ...changed.map((k) => next[k])]);
      if (changed.includes('previsao_entrega')) {
        await history(c, p.id, req.user!.id, 'prazo', `Previsão de entrega alterada de ${fmt(p.previsao_entrega) || 'não definida'} para ${next.previsao_entrega || 'não definida'}`,
          { justificativa: text(b.justificativa_prazo), dados: { anterior: fmt(p.previsao_entrega), nova: next.previsao_entrega } });
      }
      const others = changed.filter((k) => k !== 'previsao_entrega');
      if (others.length) await history(c, p.id, req.user!.id, 'edicao', `Dados do projeto atualizados: ${others.join(', ')}`, { dados: { campos: others } });
    }
    if (Array.isArray(b.setores)) {
      const want = ids(b.setores, 'Setores beneficiados');
      await c.query('DELETE FROM dev_projeto_setores WHERE projeto_id=$1 AND NOT (setor_id = ANY($2::uuid[]))', [p.id, want]);
      for (const s of want) await c.query('INSERT INTO dev_projeto_setores(projeto_id, setor_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [p.id, s]);
    }
    if (b.revisao_pendente === false && p.revisao_pendente) {
      await c.query('UPDATE dev_projetos SET revisao_pendente=false WHERE id=$1', [p.id]);
      await history(c, p.id, req.user!.id, 'revisao', 'Revisão da integração concluída pela equipe');
    }
    await touch(c, p.id);
    return (await c.query('SELECT versao FROM dev_projetos WHERE id=$1', [p.id])).rows[0];
  });
  res.json({ ok: true, versao: updated.versao });
}));

// -----------------------------------------------------------------------------
// Assumir, atribuir/transferir e equipe
// -----------------------------------------------------------------------------
router.post('/projects/:id/assume', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.perms.assumir) fail('Você não possui permissão para assumir projetos', 403);
    if (SITUACOES_ENCERRADAS.includes(a.project.situacao) || a.project.etapa === 'entregue') fail('Projeto encerrado não pode ser assumido');
    // Atualização condicional: impede que dois usuários assumam simultaneamente.
    const r = await c.query('UPDATE dev_projetos SET responsavel_id=$2, versao=versao+1, updated_at=now() WHERE id=$1 AND responsavel_id IS NULL', [a.project.id, req.user!.id]);
    if (!r.rowCount) fail('Este projeto já possui um responsável principal', 409);
    await c.query('UPDATE dev_projeto_equipe SET ativo=false, removido_em=now(), removido_por=$3 WHERE projeto_id=$1 AND usuario_id=$2 AND ativo AND papel=\'desenvolvedor\'', [a.project.id, req.user!.id, req.user!.id]);
    await history(c, a.project.id, req.user!.id, 'responsavel', `${req.user!.nome} assumiu o projeto como responsável principal`, { dados: { responsavel_id: req.user!.id } });
    await syncIntervals(c, a.project.id);
    await notify(c, 'atribuicao', [a.project.solicitante_id], `Solicitação ${a.project.protocolo} em análise`, `${req.user!.nome} assumiu a sua solicitação.`, `/collaborator/dev-requests/${a.project.id}`, req.user!.id);
  });
  res.json({ ok: true });
}));

router.post('/projects/:id/assign', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.perms.atribuir) fail('Você não possui permissão para atribuir ou transferir projetos', 403);
    checkVersion(a.project, req.body?.versao);
    const novo = optId(req.body?.responsavel_id, 'Responsável');
    const motivo = text(req.body?.motivo, { max: 2000, label: 'Motivo' });
    const anterior = a.project.responsavel_id;
    if (novo === anterior) fail('O usuário selecionado já é o responsável');
    if (anterior && !motivo) fail('Informe o motivo da transferência');
    if (novo) await assertEligible(c, novo);
    await c.query('UPDATE dev_projetos SET responsavel_id=$2, versao=versao+1, updated_at=now() WHERE id=$1', [a.project.id, novo]);
    if (novo) await c.query("UPDATE dev_projeto_equipe SET ativo=false, removido_em=now(), removido_por=$3 WHERE projeto_id=$1 AND usuario_id=$2 AND ativo AND papel='desenvolvedor'", [a.project.id, novo, req.user!.id]);
    const names = (await c.query('SELECT id, nome FROM usuarios WHERE id = ANY($1::uuid[])', [[novo, anterior].filter(Boolean)])).rows;
    const nm = (u: string | null) => names.find((n: any) => n.id === u)?.nome || 'ninguém';
    await history(c, a.project.id, req.user!.id, anterior ? 'transferencia' : 'responsavel',
      anterior ? `Responsabilidade transferida de ${nm(anterior)} para ${nm(novo)}` : `Responsável principal atribuído: ${nm(novo)}`,
      { justificativa: motivo, dados: { anterior, novo } });
    await syncIntervals(c, a.project.id);
    await notify(c, 'atribuicao', [novo], `Projeto atribuído: ${a.project.protocolo}`, `Você agora é o responsável pelo projeto "${a.project.titulo}".`, link(a.project.id), req.user!.id);
    if (anterior) await notify(c, 'transferencia', [anterior], `Projeto transferido: ${a.project.protocolo}`, `O projeto "${a.project.titulo}" foi transferido para ${nm(novo)}.`, link(a.project.id), req.user!.id);
  });
  res.json({ ok: true });
}));

router.post('/projects/:id/team', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.canEdit) fail('Somente o responsável ou um gestor pode alterar a equipe', 403);
    const usuario = id(req.body?.usuario_id, 'Usuário');
    const papel = oneOf(req.body?.papel, ['desenvolvedor', 'homologacao', 'representante'] as const, 'Papel');
    if (papel === 'desenvolvedor') { await assertEligible(c, usuario, 'Desenvolvedor'); if (usuario === a.project.responsavel_id) fail('O responsável principal já faz parte do projeto'); }
    else await assertActiveUser(c, usuario);
    await c.query('INSERT INTO dev_projeto_equipe(projeto_id, usuario_id, papel, adicionado_por) VALUES ($1,$2,$3,$4)', [a.project.id, usuario, papel, req.user!.id]);
    const nome = (await c.query('SELECT nome FROM usuarios WHERE id=$1', [usuario])).rows[0].nome;
    const papelNome = { desenvolvedor: 'desenvolvedor participante', homologacao: 'responsável pela homologação', representante: 'representante do setor' }[papel];
    await history(c, a.project.id, req.user!.id, 'equipe', `${nome} adicionado(a) como ${papelNome}`, { dados: { usuario_id: usuario, papel } });
    await touch(c, a.project.id);
    await notify(c, 'atribuicao', [usuario], `Participação no projeto ${a.project.protocolo}`, `Você foi adicionado(a) como ${papelNome} em "${a.project.titulo}".`, link(a.project.id), req.user!.id);
  });
  res.json({ ok: true });
}));

router.delete('/projects/:id/team/:memberId', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.canEdit) fail('Somente o responsável ou um gestor pode alterar a equipe', 403);
    const m = (await c.query('SELECT e.*, u.nome FROM dev_projeto_equipe e JOIN usuarios u ON u.id=e.usuario_id WHERE e.id=$1 AND e.projeto_id=$2 AND e.ativo', [id(req.params.memberId), a.project.id])).rows[0];
    if (!m) fail('Participante não encontrado', 404);
    await c.query('UPDATE dev_projeto_equipe SET ativo=false, removido_em=now(), removido_por=$2 WHERE id=$1', [m.id, req.user!.id]);
    await history(c, a.project.id, req.user!.id, 'equipe', `${m.nome} removido(a) da equipe (${m.papel})`, { justificativa: text(req.body?.motivo), dados: { usuario_id: m.usuario_id, papel: m.papel } });
    await touch(c, a.project.id);
  });
  res.json({ ok: true });
}));

// -----------------------------------------------------------------------------
// Fluxo de etapas e situações
// -----------------------------------------------------------------------------
type Acao = 'mover' | 'aprovar' | 'reprovar' | 'aguardar_info' | 'suspender' | 'retomar' | 'cancelar' | 'reativar' | 'entregar';
const ACOES: Acao[] = ['mover', 'aprovar', 'reprovar', 'aguardar_info', 'suspender', 'retomar', 'cancelar', 'reativar', 'entregar'];

export async function transition(c: any, req: AuthRequest, projectId: string, body: any) {
  const a = await projectAccess(req, projectId, c, true);
  const p = a.project;
  checkVersion(p, body?.versao);
  let acao = oneOf(body?.acao, ACOES, 'Ação');
  const just = text(body?.justificativa, { max: 4000, label: 'Justificativa' });
  let etapa: string = p.etapa;
  let situacao: string = p.situacao;
  const extra: Record<string, any> = {};
  let target = body?.etapa ? oneOf(body.etapa, ETAPAS, 'Etapa') : null;
  if (acao === 'mover' && target === 'entregue') acao = 'entregar';
  const encerrado = SITUACOES_ENCERRADAS.includes(p.situacao);
  const requireJust = (msg: string) => { if (!just) fail(msg); };
  const canManage = a.canEdit;
  let tipoHist = 'etapa';
  let descricao = '';
  let evento = 'etapa';

  switch (acao) {
    case 'mover': {
      if (!target) fail('Informe a nova etapa');
      if (encerrado) fail('Projeto reprovado ou cancelado. Reative-o antes de movimentar.');
      if (p.situacao !== 'ativo') fail('Retome o projeto antes de alterar a etapa (a etapa está preservada durante a espera/suspensão).');
      if (target === p.etapa) fail('O projeto já está nesta etapa');
      const from = idx(p.etapa), to = idx(target);
      const crossesApproval = from < idx('backlog') && to >= idx('backlog');
      if (crossesApproval) {
        if (!a.perms.aprovar) fail('Encaminhar para o backlog ou etapas seguintes exige aprovação de um gestor autorizado', 403);
        extra.aprovado_em = new Date(); extra.aprovado_por = req.user!.id;
        tipoHist = 'aprovacao'; evento = 'aprovacao';
      } else if (!canManage) fail('Somente o responsável ou um gestor pode alterar a etapa', 403);
      if (to < from) {
        requireJust('Retornos de etapa exigem justificativa');
        if (p.etapa === 'entregue' && !a.perms.atribuir) fail('Somente gestores podem reabrir projetos entregues', 403);
        tipoHist = 'retorno';
      }
      if (p.etapa === 'entregue') extra.data_conclusao_real = null;
      etapa = target;
      descricao = `${tipoHist === 'retorno' ? 'Retorno de etapa' : crossesApproval ? 'Projeto aprovado e movido' : 'Etapa alterada'}: ${ETAPA_NOMES[p.etapa]} → ${ETAPA_NOMES[target]}`;
      break;
    }
    case 'aprovar':
      if (!a.perms.aprovar) fail('Você não possui permissão para aprovar projetos', 403);
      if (encerrado || p.situacao !== 'ativo') fail('Somente projetos ativos podem ser aprovados');
      if (idx(p.etapa) >= idx('backlog')) fail('Projeto já aprovado');
      etapa = 'backlog'; extra.aprovado_em = new Date(); extra.aprovado_por = req.user!.id;
      tipoHist = 'aprovacao'; evento = 'aprovacao';
      descricao = `Projeto aprovado e encaminhado ao backlog (etapa anterior: ${ETAPA_NOMES[p.etapa]}). A aprovação não inicia o desenvolvimento.`;
      break;
    case 'reprovar':
      if (!a.perms.aprovar) fail('Você não possui permissão para reprovar projetos', 403);
      if (encerrado || p.etapa === 'entregue') fail('Projeto já encerrado');
      requireJust('Informe a justificativa da reprovação');
      situacao = 'reprovado'; tipoHist = 'reprovacao'; evento = 'aprovacao';
      descricao = `Projeto reprovado na etapa "${ETAPA_NOMES[p.etapa]}"`;
      break;
    case 'aguardar_info':
      if (!canManage) fail('Somente o responsável ou um gestor pode alterar a situação', 403);
      if (p.situacao !== 'ativo' || p.etapa === 'entregue') fail('Somente projetos ativos podem aguardar informações');
      situacao = 'aguardando_informacoes'; tipoHist = 'espera';
      descricao = `Aguardando informações do solicitante (etapa preservada: ${ETAPA_NOMES[p.etapa]})`;
      break;
    case 'suspender':
      if (!canManage) fail('Somente o responsável ou um gestor pode suspender', 403);
      if (encerrado || p.situacao === 'suspenso' || p.etapa === 'entregue') fail('Projeto não pode ser suspenso nesta situação');
      requireJust('Informe a justificativa da suspensão');
      situacao = 'suspenso'; tipoHist = 'suspensao';
      descricao = `Projeto suspenso (etapa preservada: ${ETAPA_NOMES[p.etapa]})`;
      break;
    case 'retomar':
      if (!canManage) fail('Somente o responsável ou um gestor pode retomar', 403);
      if (!['aguardando_informacoes', 'suspenso'].includes(p.situacao)) fail('O projeto não está em espera ou suspenso');
      situacao = 'ativo'; tipoHist = 'retomada';
      descricao = `Projeto retomado na etapa "${ETAPA_NOMES[p.etapa]}"`;
      break;
    case 'cancelar':
      if (!canManage) fail('Somente o responsável ou um gestor pode cancelar', 403);
      if (encerrado || p.etapa === 'entregue') fail('Projeto já encerrado');
      requireJust('Informe a justificativa do cancelamento');
      situacao = 'cancelado'; tipoHist = 'cancelamento';
      descricao = `Projeto cancelado na etapa "${ETAPA_NOMES[p.etapa]}"`;
      break;
    case 'reativar':
      if (!(a.perms.atribuir || a.perms.aprovar)) fail('Somente gestores podem reativar projetos', 403);
      if (!encerrado) fail('Somente projetos reprovados ou cancelados podem ser reativados');
      requireJust('Informe a justificativa da reativação');
      situacao = 'ativo'; tipoHist = 'retomada';
      descricao = `Projeto reativado na etapa "${ETAPA_NOMES[p.etapa]}"`;
      break;
    case 'entregar': {
      if (!canManage) fail('A entrega deve ser confirmada pelo responsável ou por um gestor autorizado', 403);
      if (encerrado || p.situacao !== 'ativo') fail('Retome o projeto antes de confirmar a entrega');
      if (p.etapa === 'entregue') fail('Projeto já entregue');
      if (idx(p.etapa) < idx('em_desenvolvimento')) fail('A entrega só pode ser confirmada a partir da etapa Em desenvolvimento');
      etapa = 'entregue';
      extra.data_conclusao_real = date(body?.data_conclusao_real, 'Data real de conclusão') || new Date().toISOString().slice(0, 10);
      tipoHist = 'entrega'; evento = 'entrega';
      descricao = `Entrega confirmada (etapa anterior: ${ETAPA_NOMES[p.etapa]})`;
      break;
    }
  }

  const sets: string[] = ['etapa=$2', 'situacao=$3', 'versao=versao+1', 'updated_at=now()'];
  const vals: any[] = [p.id, etapa, situacao];
  for (const [k, v] of Object.entries(extra)) { vals.push(v); sets.push(`${k}=$${vals.length}`); }
  if (etapa === 'em_desenvolvimento' && !p.inicio_desenvolvimento_em) sets.push('inicio_desenvolvimento_em=now()');
  if (etapa === 'backlog' && p.etapa !== 'backlog') sets.push("backlog_ordem=(SELECT COALESCE(max(backlog_ordem),0)+1 FROM dev_projetos WHERE etapa='backlog')");
  if (etapa !== 'backlog' && p.etapa === 'backlog') sets.push('backlog_ordem=NULL');
  await c.query(`UPDATE dev_projetos SET ${sets.join(', ')} WHERE id=$1`, vals);
  await history(c, p.id, req.user!.id, tipoHist, descricao, {
    etapa_anterior: p.etapa, etapa_nova: etapa, situacao_anterior: p.situacao, situacao_nova: situacao, justificativa: just,
  });
  await syncIntervals(c, p.id);
  const msg = situacao !== p.situacao ? `${SITUACAO_NOMES[situacao]}: "${p.titulo}"` : `Nova etapa: ${ETAPA_NOMES[etapa]} — "${p.titulo}"`;
  await notify(c, evento, await projectRecipients(c, p.id), `${p.protocolo} — ${evento === 'entrega' ? 'Projeto entregue' : evento === 'aprovacao' ? (situacao === 'reprovado' ? 'Projeto reprovado' : 'Projeto aprovado') : 'Atualização de etapa'}`, msg + (just ? ` Justificativa: ${just}` : ''), link(p.id), req.user!.id);
  await notify(c, evento, [p.solicitante_id], `Sua solicitação ${p.protocolo} foi atualizada`, msg, `/collaborator/dev-requests/${p.id}`, req.user!.id);
  if (etapa === 'aguardando_aprovacao' && p.etapa !== 'aguardando_aprovacao') {
    await notify(c, 'aprovacao', await managerRecipients(c, 'aprovar'), `Aprovação solicitada: ${p.protocolo}`, `O projeto "${p.titulo}" aguarda aprovação.`, link(p.id), req.user!.id);
  }
  return { etapa, situacao };
}

router.post('/projects/:id/transition', wrap(async (req, res) => {
  const r = await tx((c) => transition(c, req, req.params.id as string, req.body));
  res.json({ ok: true, ...r });
}));

// -----------------------------------------------------------------------------
// Prioridade (matriz ponderada e ajuste manual justificado)
// -----------------------------------------------------------------------------
export function classify(score: number, faixas: { media: number; alta: number; critica: number }) {
  return score >= faixas.critica ? 'critica' : score >= faixas.alta ? 'alta' : score >= faixas.media ? 'media' : 'baixa';
}

router.post('/projects/:id/priority', wrap(async (req, res) => {
  const out = await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.perms.priorizar) fail('Você não possui permissão para definir prioridades', 403);
    const p = a.project;
    const b = req.body || {};
    if (b.notas) {
      const matrix = (await c.query("SELECT valor FROM configuracoes WHERE chave='dev_prioridade_matriz'")).rows[0]?.valor;
      const criterios = (matrix?.criterios || []).filter((x: any) => x.ativo !== false);
      if (!criterios.length) fail('Matriz de priorização não configurada');
      let score = 0;
      const notas: Record<string, number> = {};
      for (const cr of criterios) {
        const n = Number(b.notas[cr.codigo]);
        if (!Number.isInteger(n) || n < 0 || n > 5) fail(`Nota inválida para "${cr.nome}" (0 a 5)`);
        notas[cr.codigo] = n;
        score += (n / 5) * Number(cr.peso);
      }
      score = Math.round(score * 100) / 100;
      const cls = classify(score, matrix.faixas);
      await c.query('INSERT INTO dev_avaliacoes_prioridade(projeto_id, notas, criterios, pontuacao, classificacao, usuario_id) VALUES ($1,$2,$3,$4,$5,$6)',
        [p.id, JSON.stringify(notas), JSON.stringify(criterios), score, cls, req.user!.id]);
      const keepManual = p.prioridade_manual && !b.aplicar_classificacao;
      await c.query(`UPDATE dev_projetos SET prioridade_pontuacao=$2 ${keepManual ? '' : ', prioridade=$3, prioridade_manual=false'}, versao=versao+1, updated_at=now() WHERE id=$1`,
        keepManual ? [p.id, score] : [p.id, score, cls]);
      await history(c, p.id, req.user!.id, 'prioridade', `Avaliação de prioridade registrada: ${score} pontos (${PRIORIDADE_NOMES[cls]})${keepManual ? '. Prioridade manual mantida.' : ''}`,
        { dados: { notas, pontuacao: score, classificacao: cls, anterior: p.prioridade } });
      return { pontuacao: score, classificacao: cls };
    }
    const prioridade = oneOf(b.prioridade, PRIORIDADES as any, 'Prioridade');
    const just = text(b.justificativa, { required: true, max: 2000, label: 'Justificativa da alteração manual' });
    await c.query('UPDATE dev_projetos SET prioridade=$2, prioridade_manual=true, versao=versao+1, updated_at=now() WHERE id=$1', [p.id, prioridade]);
    await history(c, p.id, req.user!.id, 'prioridade', `Prioridade alterada manualmente de ${PRIORIDADE_NOMES[p.prioridade]} para ${PRIORIDADE_NOMES[prioridade]}`,
      { justificativa: just, dados: { anterior: p.prioridade, nova: prioridade, pontuacao: p.prioridade_pontuacao } });
    return { prioridade };
  });
  res.json({ ok: true, ...out });
}));

// -----------------------------------------------------------------------------
// Histórico e tempos
// -----------------------------------------------------------------------------
const HISTORICO_CONSULTA = ['cadastro', 'etapa', 'aprovacao', 'retorno', 'reprovacao', 'espera', 'suspensao', 'retomada', 'cancelamento',
  'entrega', 'prazo', 'responsavel', 'transferencia', 'equipe', 'tarefa', 'versao'];
router.get('/projects/:id/history', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  if (a.readOnly) {
    // Histórico destinado à consulta: somente eventos de andamento, sem dados técnicos internos.
    return res.json({
      history: (await query(`SELECT h.id, h.projeto_id, h.usuario_id, h.tipo, h.descricao, h.etapa_anterior, h.etapa_nova, h.situacao_anterior, h.situacao_nova,
          h.justificativa, h.created_at, u.nome AS usuario_nome
        FROM dev_historico h LEFT JOIN usuarios u ON u.id=h.usuario_id WHERE h.projeto_id=$1 AND h.tipo = ANY($2::text[]) ORDER BY h.created_at DESC, h.id`,
        [a.project.id, HISTORICO_CONSULTA])).rows,
    });
  }
  res.json({
    history: (await query(`SELECT h.*, u.nome AS usuario_nome FROM dev_historico h LEFT JOIN usuarios u ON u.id=h.usuario_id WHERE h.projeto_id=$1 ORDER BY h.created_at DESC, h.id`, [a.project.id])).rows,
  });
}));

router.get('/projects/:id/times', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  const intervals = (await query('SELECT * FROM dev_intervalos WHERE projeto_id=$1 ORDER BY inicio', [a.project.id])).rows;
  const summary = (await query(`SELECT tipo, fase, sum(EXTRACT(EPOCH FROM (COALESCE(fim, now()) - inicio)))::bigint AS segundos, bool_or(fim IS NULL) AS em_curso
      FROM dev_intervalos WHERE projeto_id=$1 GROUP BY tipo, fase`, [a.project.id])).rows;
  const minutos = (await query('SELECT COALESCE(sum(minutos),0)::int AS m FROM dev_horas WHERE projeto_id=$1 AND ativo', [a.project.id])).rows[0].m;
  res.json({ intervals, summary, minutos_trabalhados: minutos, cadastro_historico: a.project.cadastro_historico, created_at: a.project.created_at });
}));

// -----------------------------------------------------------------------------
// Backlog
// -----------------------------------------------------------------------------
router.get('/backlog', wrap(async (req, res) => {
  const perms = await requirePerm(req);
  const f = projectFilters({}, req.user!.id, perms);
  const where = (f.where ? f.where + ' AND ' : 'WHERE ') + "p.etapa='backlog' AND p.situacao NOT IN ('reprovado','cancelado')";
  const rows = (await query(`SELECT x.*, (SELECT string_agg(DISTINCT d.titulo, ', ') FROM dev_tarefa_dependencias td JOIN dev_tarefas t ON t.id=td.tarefa_id JOIN dev_tarefas d ON d.id=td.depende_de_id WHERE t.projeto_id=x.id AND d.projeto_id<>x.id) AS dependencias_externas,
      (SELECT min(h.created_at) FROM dev_historico h WHERE h.projeto_id=x.id AND h.etapa_nova='backlog') AS entrou_backlog_em
      FROM (${PROJECT_SELECT} ${where}) x ORDER BY x.backlog_ordem NULLS LAST, x.prioridade_pontuacao DESC NULLS LAST, x.created_at`, f.params)).rows;
  res.json({ projects: rows });
}));

router.put('/backlog/order', wrap(async (req, res) => {
  await requireAnyPerm(req, 'priorizar', 'atribuir');
  const list = ids(req.body?.ids, 'Ordem do backlog');
  await tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext('dev_backlog_order'))");
    const current = (await c.query("SELECT id FROM dev_projetos WHERE etapa='backlog' AND id = ANY($1::uuid[]) FOR UPDATE", [list])).rows.map((r: any) => r.id);
    if (current.length !== list.length) fail('A lista contém projetos que não estão no backlog. Recarregue a página.', 409);
    for (let i = 0; i < list.length; i++) await c.query('UPDATE dev_projetos SET backlog_ordem=$2 WHERE id=$1', [list[i], i + 1]);
    await c.query("INSERT INTO auditoria(usuario_id, acao, entidade, dados_novos) VALUES ($1,'dev_backlog_ordem','dev_projetos',$2)", [req.user!.id, JSON.stringify(list)]);
  });
  res.json({ ok: true });
}));

// -----------------------------------------------------------------------------
// Projetos da Equipe
// -----------------------------------------------------------------------------
router.get('/team-overview', wrap(async (req, res) => {
  await requirePerm(req, 'ver_equipe');
  const rows = (await query(`
    WITH pessoas AS (
      SELECT usuario_id AS id FROM dev_equipe WHERE ativo
      UNION SELECT responsavel_id FROM dev_projetos WHERE responsavel_id IS NOT NULL
      UNION SELECT usuario_id FROM dev_projeto_equipe WHERE ativo AND papel='desenvolvedor'
    ), vinc AS (
      SELECT DISTINCT p.*, pe.id AS pessoa FROM pessoas pe JOIN dev_projetos p ON p.responsavel_id=pe.id
        OR EXISTS (SELECT 1 FROM dev_projeto_equipe e WHERE e.projeto_id=p.id AND e.usuario_id=pe.id AND e.ativo)
    )
    SELECT u.id, u.nome, d.funcao, COALESCE(d.ativo, false) AS na_equipe,
      (SELECT count(*) FROM vinc v WHERE v.pessoa=u.id AND v.responsavel_id=u.id AND v.etapa<>'entregue' AND v.situacao NOT IN ('reprovado','cancelado'))::int AS atribuidos,
      (SELECT count(*) FROM vinc v WHERE v.pessoa=u.id AND v.etapa IN ('em_desenvolvimento','testes_homologacao','implantacao','levantamento_requisitos','analise_inicial','analise_viabilidade') AND v.situacao='ativo')::int AS em_andamento,
      (SELECT count(*) FROM vinc v WHERE v.pessoa=u.id AND v.etapa='backlog' AND v.situacao='ativo')::int AS backlog,
      (SELECT count(*) FROM vinc v WHERE v.pessoa=u.id AND v.situacao IN ('suspenso','aguardando_informacoes'))::int AS suspensos,
      (SELECT count(*) FROM vinc v WHERE v.pessoa=u.id AND v.etapa='entregue')::int AS entregues,
      (SELECT count(*) FROM dev_tarefas t WHERE t.responsavel_id=u.id AND t.ativo AND t.status<>'concluida')::int AS tarefas_pendentes,
      (SELECT COALESCE(sum(minutos),0) FROM dev_horas h WHERE h.usuario_id=u.id AND h.ativo)::int AS minutos,
      (SELECT json_agg(x ORDER BY x.previsao_entrega) FROM (SELECT v.id, v.protocolo, v.titulo, v.previsao_entrega FROM vinc v WHERE v.pessoa=u.id AND v.previsao_entrega IS NOT NULL AND v.etapa<>'entregue' AND v.situacao NOT IN ('reprovado','cancelado') ORDER BY v.previsao_entrega LIMIT 3) x) AS proximas_entregas
    FROM pessoas pe JOIN usuarios u ON u.id=pe.id LEFT JOIN dev_equipe d ON d.usuario_id=u.id
    ORDER BY u.nome`)).rows;
  res.json({ team: rows });
}));

// -----------------------------------------------------------------------------
// Solicitações do colaborador (portal)
// -----------------------------------------------------------------------------
const REQUEST_TYPES = ['novo_software', 'melhoria_software', 'automacao_processos', 'integracao_sistemas'] as const;

router.get('/requests/meta', wrap(async (req, res) => {
  await requireInstalled();
  res.json({
    types: (await query("SELECT codigo, nome FROM dev_opcoes WHERE grupo='tipo_projeto' AND codigo = ANY($1::text[]) ORDER BY ordem", [REQUEST_TYPES as unknown as string[]])).rows,
    systems: (await query("SELECT id, nome, sigla FROM dev_sistemas WHERE situacao <> 'descontinuado' ORDER BY nome")).rows,
  });
}));

router.post('/requests', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    await requireInstalled();
    const b = bodyData(req);
    const p = await tx(async (c) => {
      const tipo = oneOf(b.tipo, REQUEST_TYPES, 'Tipo de solicitação');
      const setor = id(b.setor_solicitante_id, 'Setor solicitante');
      if (!(await c.query('SELECT 1 FROM setores WHERE id=$1 AND ativo', [setor])).rowCount) fail('Setor solicitante inválido');
      const sistema = optId(b.sistema_id, 'Sistema relacionado');
      const protocolo = await nextProtocol(c);
      const row = (await c.query(`INSERT INTO dev_projetos(protocolo, titulo, descricao, processo_atual, problemas, funcionalidades, beneficios, origem, tipo,
          setor_solicitante_id, solicitante_id, sistema_id, etapa, canal, created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,'solicitacao_colaborador',$8,$9,$10,$11,'solicitacao_recebida','portal',$10) RETURNING *`, [
        protocolo, text(b.titulo, { required: true, max: 255, label: 'Título da solicitação' }),
        text(b.descricao, { required: true, label: 'Descrição da necessidade' }), text(b.processo_atual, { label: 'Processo atual' }),
        text(b.problemas, { label: 'Problemas encontrados' }), text(b.funcionalidades, { label: 'Funcionalidades desejadas' }),
        text(b.beneficios, { label: 'Benefícios esperados' }), tipo, setor, req.user!.id, sistema,
      ])).rows[0];
      await c.query('INSERT INTO dev_projeto_setores(projeto_id, setor_id) VALUES ($1,$2)', [row.id, setor]);
      await history(c, row.id, req.user!.id, 'cadastro', 'Solicitação registrada pelo colaborador no portal', { etapa_nova: 'solicitacao_recebida', situacao_nova: 'ativo' });
      await syncIntervals(c, row.id);
      await storeAttachments(c, files, row.id, req.user!.id, 'solicitacao', false, 'Anexo da solicitação');
      const managers = [...new Set([...(await managerRecipients(c, 'atribuir'))])];
      await notify(c, 'nova_solicitacao', managers, `Nova solicitação de desenvolvimento: ${protocolo}`, `${req.user!.nome} solicitou: "${row.titulo}".`, link(row.id), req.user!.id);
      return row;
    });
    res.status(201).json({ id: p.id, protocolo: p.protocolo });
  } catch (e) {
    cleanupFiles(files);
    throw e;
  }
}));

router.get('/requests/mine', wrap(async (req, res) => {
  await requireInstalled();
  const rows = (await query(`SELECT p.id, p.protocolo, p.titulo, p.etapa, p.situacao, p.progresso, p.previsao_entrega, p.created_at, p.updated_at,
      ot.nome AS tipo_nome, r.nome AS responsavel_nome, ch.protocolo AS chamado_protocolo
    FROM dev_projetos p LEFT JOIN dev_opcoes ot ON ot.grupo='tipo_projeto' AND ot.codigo=p.tipo LEFT JOIN usuarios r ON r.id=p.responsavel_id
    LEFT JOIN chamados ch ON ch.id=p.chamado_id
    WHERE p.solicitante_id=$1 ORDER BY p.created_at DESC`, [req.user!.id])).rows;
  res.json({ requests: rows });
}));

async function requesterProject(req: AuthRequest, c?: any) {
  await requireInstalled();
  const runner = c ?? { query };
  const p = (await runner.query('SELECT * FROM dev_projetos WHERE id=$1', [id(req.params.id, 'Solicitação')])).rows[0];
  if (!p || p.solicitante_id !== req.user!.id) fail('Solicitação não encontrada', 404);
  return p;
}

router.get('/requests/:id', wrap(async (req, res) => {
  const p = await requesterProject(req);
  const detail = (await query(`SELECT p.id, p.protocolo, p.titulo, p.descricao, p.processo_atual, p.problemas, p.funcionalidades, p.beneficios, p.etapa, p.situacao,
      p.progresso, p.previsao_entrega, p.data_conclusao_real, p.created_at, p.updated_at, ot.nome AS tipo_nome, s.nome AS setor_nome, r.nome AS responsavel_nome,
      si.nome AS sistema_nome, ch.protocolo AS chamado_protocolo, p.chamado_id
    FROM dev_projetos p LEFT JOIN dev_opcoes ot ON ot.grupo='tipo_projeto' AND ot.codigo=p.tipo LEFT JOIN setores s ON s.id=p.setor_solicitante_id
    LEFT JOIN usuarios r ON r.id=p.responsavel_id LEFT JOIN dev_sistemas si ON si.id=p.sistema_id LEFT JOIN chamados ch ON ch.id=p.chamado_id WHERE p.id=$1`, [p.id])).rows[0];
  const messages = (await query(`SELECT m.id, m.conteudo, m.created_at, u.nome AS autor_nome, m.autor_id FROM dev_mensagens m JOIN usuarios u ON u.id=m.autor_id
    WHERE m.projeto_id=$1 AND NOT m.interna ORDER BY m.created_at`, [p.id])).rows;
  const attachments = (await query('SELECT id, nome_original, descricao, created_at, tamanho_bytes FROM dev_anexos WHERE projeto_id=$1 AND ativo AND NOT interno ORDER BY created_at', [p.id])).rows;
  const timeline = (await query(`SELECT h.tipo, h.descricao, h.etapa_nova, h.situacao_nova, h.created_at,
      CASE WHEN h.tipo IN ('reprovacao','cancelamento','espera','suspensao') THEN h.justificativa END AS justificativa
    FROM dev_historico h WHERE h.projeto_id=$1 AND h.tipo IN ('cadastro','etapa','aprovacao','reprovacao','cancelamento','espera','suspensao','retomada','entrega','responsavel','retorno','integracao')
    ORDER BY h.created_at`, [p.id])).rows;
  res.json({ request: detail, messages, attachments, timeline });
}));

router.post('/requests/:id/messages', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    const b = bodyData(req);
    await tx(async (c) => {
      const p = await requesterProject(req, c);
      const conteudo = text(b.conteudo, { required: true, label: 'Mensagem' })!;
      await c.query('INSERT INTO dev_mensagens(projeto_id, autor_id, conteudo, interna) VALUES ($1,$2,$3,false)', [p.id, req.user!.id, conteudo]);
      await storeAttachments(c, files, p.id, req.user!.id, 'solicitacao', false, 'Enviado pelo solicitante');
      await c.query('UPDATE dev_projetos SET updated_at=now() WHERE id=$1', [p.id]);
      await notify(c, 'mensagem', [...(await projectRecipients(c, p.id))], `Mensagem do solicitante — ${p.protocolo}`, conteudo.slice(0, 200), link(p.id), req.user!.id);
    });
    res.status(201).json({ ok: true });
  } catch (e) { cleanupFiles(files); throw e; }
}));

export { storeAttachments, assertEligible, assertActiveUser, touch, checkVersion };
export default router;
