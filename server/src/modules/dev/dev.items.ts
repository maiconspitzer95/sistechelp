import path from 'path';
import { Router } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import {
  PRIORIDADES, fail, wrap, tx, id, optId, text, date, oneOf, ids, requirePerm, operatesAll, projectAccess, denyReadOnly, history,
  recalcProgress, notify, projectRecipients, optionExists,
} from './dev.common.js';
import { devUpload, bodyData, cleanupFiles, sendStoredFile } from './dev.uploads.js';
import { storeAttachments, assertActiveUser, touch } from './dev.projects.js';
import { projectFilters } from './dev.projects.js';

const router = Router();
const inviteLink = (mid: string) => `/reunioes/${mid}`;
const link = (pid: string, tab?: string) => `/dev/projetos/${pid}${tab ? '?aba=' + tab : ''}`;
const REQ_STATUS = ['em_levantamento', 'em_analise', 'validado', 'em_desenvolvimento', 'implementado', 'reprovado'] as const;
const TASK_STATUS = ['pendente', 'em_andamento', 'bloqueada', 'em_revisao', 'concluida'] as const;

async function contrib(req: AuthRequest, c?: any, lock = false) {
  const a = await projectAccess(req, req.params.id as string, c, lock);
  if (!a.canContribute) fail('Você não participa deste projeto', 403);
  return a;
}

// -----------------------------------------------------------------------------
// Requisitos
// -----------------------------------------------------------------------------
router.get('/projects/:id/requirements', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  denyReadOnly(a);
  const rows = (await query(`SELECT r.*, u.nome AS responsavel_nome,
      (SELECT json_agg(json_build_object('id', x.id, 'nome_original', x.nome_original)) FROM dev_anexos x WHERE x.entidade='requisito' AND x.entidade_id=r.id AND x.ativo) AS anexos
    FROM dev_requisitos r LEFT JOIN usuarios u ON u.id=r.responsavel_id WHERE r.projeto_id=$1 ORDER BY r.codigo`, [a.project.id])).rows;
  res.json({ requirements: rows });
}));

function reqFields(b: any) {
  return {
    titulo: text(b.titulo, { required: true, max: 255, label: 'Título' }), descricao: text(b.descricao),
    prioridade: oneOf(b.prioridade, PRIORIDADES as any, 'Prioridade', 'media' as any), responsavel_id: optId(b.responsavel_id, 'Responsável'),
    status: oneOf(b.status, REQ_STATUS, 'Status', 'em_levantamento'), criterios_aceitacao: text(b.criterios_aceitacao), observacoes: text(b.observacoes),
  };
}

router.post('/projects/:id/requirements', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    const b = bodyData(req);
    const row = await tx(async (c) => {
      const a = await contrib(req, c, true); // lock do projeto serializa a geração do código
      const f = reqFields(b);
      if (f.responsavel_id) await assertActiveUser(c, f.responsavel_id, 'Responsável');
      const n = (await c.query("SELECT COALESCE(max(substring(codigo from 5)::int),0)+1 AS n FROM dev_requisitos WHERE projeto_id=$1", [a.project.id])).rows[0].n;
      const codigo = `REQ-${String(n).padStart(3, '0')}`;
      const r = (await c.query(`INSERT INTO dev_requisitos(projeto_id, codigo, titulo, descricao, prioridade, responsavel_id, status, criterios_aceitacao, observacoes, created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`, [a.project.id, codigo, f.titulo, f.descricao, f.prioridade, f.responsavel_id, f.status, f.criterios_aceitacao, f.observacoes, req.user!.id])).rows[0];
      for (const file of files) {
        await c.query(`INSERT INTO dev_anexos(projeto_id, entidade, entidade_id, categoria, nome_original, caminho, mime_type, tamanho_bytes, interno, enviado_por_id)
          VALUES ($1,'requisito',$2,'requisitos',$3,$4,$5,$6,true,$7)`, [a.project.id, r.id, file.originalname.slice(0, 255), path.relative(process.cwd(), file.path), file.mimetype, file.size, req.user!.id]);
      }
      await history(c, a.project.id, req.user!.id, 'requisito', `Requisito ${codigo} cadastrado: ${f.titulo}`);
      await touch(c, a.project.id);
      return r;
    });
    res.status(201).json({ requirement: row });
  } catch (e) { cleanupFiles(files); throw e; }
}));

router.put('/projects/:id/requirements/:rid', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await contrib(req, c);
    const old = (await c.query('SELECT * FROM dev_requisitos WHERE id=$1 AND projeto_id=$2 FOR UPDATE', [id(req.params.rid), a.project.id])).rows[0];
    if (!old) fail('Requisito não encontrado', 404);
    const f = reqFields(req.body || {});
    if (f.responsavel_id) await assertActiveUser(c, f.responsavel_id, 'Responsável');
    await c.query(`UPDATE dev_requisitos SET titulo=$2, descricao=$3, prioridade=$4, responsavel_id=$5, status=$6, criterios_aceitacao=$7, observacoes=$8, updated_at=now() WHERE id=$1`,
      [old.id, f.titulo, f.descricao, f.prioridade, f.responsavel_id, f.status, f.criterios_aceitacao, f.observacoes]);
    if (old.status !== f.status) await history(c, a.project.id, req.user!.id, 'requisito', `Requisito ${old.codigo}: status ${old.status} → ${f.status}`);
    await touch(c, a.project.id);
  });
  res.json({ ok: true });
}));

// -----------------------------------------------------------------------------
// Tarefas (com checklist e dependências) — progresso ponderado automático
// -----------------------------------------------------------------------------
router.get('/projects/:id/tasks', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  const tasks = (await query(`SELECT t.*, u.nome AS responsavel_nome,
      (SELECT json_agg(json_build_object('id', d.id, 'titulo', d.titulo, 'status', d.status)) FROM dev_tarefa_dependencias td JOIN dev_tarefas d ON d.id=td.depende_de_id WHERE td.tarefa_id=t.id) AS dependencias,
      (SELECT json_agg(json_build_object('id', k.id, 'texto', k.texto, 'concluido', k.concluido) ORDER BY k.ordem, k.texto) FROM dev_tarefa_checklist k WHERE k.tarefa_id=t.id) AS checklist,
      (SELECT COALESCE(sum(minutos),0) FROM dev_horas h WHERE h.tarefa_id=t.id AND h.ativo)::int AS minutos
    FROM dev_tarefas t LEFT JOIN usuarios u ON u.id=t.responsavel_id WHERE t.projeto_id=$1 AND t.ativo ORDER BY t.status='concluida', t.prazo NULLS LAST, t.created_at`, [a.project.id])).rows;
  res.json({ tasks, progresso: Number(a.project.progresso) });
}));

async function saveTaskRelations(c: any, taskId: string, projetoId: string, b: any) {
  if (Array.isArray(b.dependencias)) {
    const deps = ids(b.dependencias, 'Dependências').filter((d) => d !== taskId);
    if (deps.length) {
      const valid = (await c.query('SELECT id FROM dev_tarefas WHERE id = ANY($1::uuid[]) AND projeto_id=$2 AND ativo', [deps, projetoId])).rowCount;
      if (valid !== deps.length) fail('Dependência inválida: selecione tarefas do mesmo projeto');
      // Evita ciclo simples (A depende de B e B depende de A, direta ou indiretamente)
      const cycle = (await c.query(`WITH RECURSIVE ch(id) AS (SELECT unnest($1::uuid[]) UNION SELECT td.depende_de_id FROM dev_tarefa_dependencias td JOIN ch ON ch.id=td.tarefa_id)
        SELECT 1 FROM ch WHERE id=$2 LIMIT 1`, [deps, taskId])).rowCount;
      if (cycle) fail('Dependência circular entre tarefas');
    }
    await c.query('DELETE FROM dev_tarefa_dependencias WHERE tarefa_id=$1', [taskId]);
    for (const d of deps) await c.query('INSERT INTO dev_tarefa_dependencias(tarefa_id, depende_de_id) VALUES ($1,$2)', [taskId, d]);
  }
  if (Array.isArray(b.checklist)) {
    if (b.checklist.length > 100) fail('Checklist muito extensa');
    await c.query('DELETE FROM dev_tarefa_checklist WHERE tarefa_id=$1', [taskId]);
    let i = 0;
    for (const item of b.checklist) {
      const t = text(item?.texto, { max: 500 });
      if (t) await c.query('INSERT INTO dev_tarefa_checklist(tarefa_id, texto, concluido, ordem) VALUES ($1,$2,$3,$4)', [taskId, t, Boolean(item.concluido), i++]);
    }
  }
}
function taskFields(b: any) {
  const peso = b.peso === undefined || b.peso === '' ? 1 : Number(b.peso);
  if (!Number.isInteger(peso) || peso < 1 || peso > 100) fail('Peso da tarefa deve ser um inteiro entre 1 e 100');
  return {
    titulo: text(b.titulo, { required: true, max: 255, label: 'Título' }), descricao: text(b.descricao), responsavel_id: optId(b.responsavel_id, 'Responsável'),
    prioridade: oneOf(b.prioridade, PRIORIDADES as any, 'Prioridade', 'media' as any), data_inicio: date(b.data_inicio, 'Data de início'),
    prazo: date(b.prazo, 'Prazo'), peso, status: oneOf(b.status, TASK_STATUS, 'Status', 'pendente'), observacoes: text(b.observacoes),
  };
}

export async function createTask(c: any, req: AuthRequest, projetoId: string, b: any, origem?: string) {
  const f = taskFields(b);
  if (f.responsavel_id) await assertActiveUser(c, f.responsavel_id, 'Responsável');
  const t = (await c.query(`INSERT INTO dev_tarefas(projeto_id, titulo, descricao, responsavel_id, prioridade, data_inicio, prazo, peso, status, observacoes, concluida_em, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, CASE WHEN $9='concluida' THEN now() END, $11) RETURNING *`,
    [projetoId, f.titulo, f.descricao, f.responsavel_id, f.prioridade, f.data_inicio, f.prazo, f.peso, f.status, f.observacoes, req.user!.id])).rows[0];
  await saveTaskRelations(c, t.id, projetoId, b);
  await recalcProgress(c, projetoId);
  await history(c, projetoId, req.user!.id, 'tarefa', `Tarefa criada${origem ? ' ' + origem : ''}: ${f.titulo}`);
  const p = (await c.query('SELECT protocolo, titulo FROM dev_projetos WHERE id=$1', [projetoId])).rows[0];
  await notify(c, 'nova_tarefa', [f.responsavel_id], `Nova tarefa — ${p.protocolo}`, `${f.titulo} (projeto "${p.titulo}")`, link(projetoId, 'tarefas'), req.user!.id);
  await touch(c, projetoId);
  return t;
}

router.post('/projects/:id/tasks', wrap(async (req, res) => {
  const t = await tx(async (c) => { const a = await contrib(req, c, true); return createTask(c, req, a.project.id, req.body || {}); });
  res.status(201).json({ task: t });
}));

router.put('/projects/:id/tasks/:tid', wrap(async (req, res) => {
  const out = await tx(async (c) => {
    const a = await contrib(req, c, true);
    const old = (await c.query('SELECT * FROM dev_tarefas WHERE id=$1 AND projeto_id=$2 AND ativo FOR UPDATE', [id(req.params.tid), a.project.id])).rows[0];
    if (!old) fail('Tarefa não encontrada', 404);
    const b = req.body || {};
    // Atualização rápida apenas do status/checklist
    const f = b.somente_status ? { ...old, status: oneOf(b.status, TASK_STATUS, 'Status') } : taskFields(b);
    if (f.status === 'concluida' && old.status !== 'concluida') {
      const pend = (await c.query("SELECT d.titulo FROM dev_tarefa_dependencias td JOIN dev_tarefas d ON d.id=td.depende_de_id WHERE td.tarefa_id=$1 AND d.status<>'concluida' AND d.ativo LIMIT 1", [old.id])).rows[0];
      if (pend) fail(`Conclua antes a tarefa da qual esta depende: ${pend.titulo}`);
    }
    if (!b.somente_status && f.responsavel_id) await assertActiveUser(c, f.responsavel_id, 'Responsável');
    await c.query(`UPDATE dev_tarefas SET titulo=$2, descricao=$3, responsavel_id=$4, prioridade=$5, data_inicio=$6, prazo=$7, peso=$8, status=$9, observacoes=$10,
      concluida_em = CASE WHEN $9='concluida' THEN COALESCE(concluida_em, now()) ELSE NULL END, updated_at=now() WHERE id=$1`,
      [old.id, f.titulo, f.descricao, f.responsavel_id, f.prioridade, f.data_inicio, f.prazo, f.peso, f.status, f.observacoes]);
    if (!b.somente_status) await saveTaskRelations(c, old.id, a.project.id, b);
    else if (Array.isArray(b.checklist)) await saveTaskRelations(c, old.id, a.project.id, { checklist: b.checklist });
    await recalcProgress(c, a.project.id);
    if (old.status !== f.status) await history(c, a.project.id, req.user!.id, 'tarefa', `Tarefa "${old.titulo}": ${old.status} → ${f.status}`);
    if (!b.somente_status && f.responsavel_id && f.responsavel_id !== old.responsavel_id) {
      await notify(c, 'nova_tarefa', [f.responsavel_id], `Tarefa atribuída — ${a.project.protocolo}`, f.titulo, link(a.project.id, 'tarefas'), req.user!.id);
    }
    await touch(c, a.project.id);
    return (await c.query('SELECT progresso FROM dev_projetos WHERE id=$1', [a.project.id])).rows[0];
  });
  res.json({ ok: true, progresso: Number(out.progresso) });
}));

router.delete('/projects/:id/tasks/:tid', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await contrib(req, c, true);
    const t = (await c.query('SELECT * FROM dev_tarefas WHERE id=$1 AND projeto_id=$2 AND ativo', [id(req.params.tid), a.project.id])).rows[0];
    if (!t) fail('Tarefa não encontrada', 404);
    // Exclusão lógica: horas e histórico vinculados são preservados
    await c.query('UPDATE dev_tarefas SET ativo=false, updated_at=now() WHERE id=$1', [t.id]);
    await c.query('DELETE FROM dev_tarefa_dependencias WHERE depende_de_id=$1', [t.id]);
    await recalcProgress(c, a.project.id);
    await history(c, a.project.id, req.user!.id, 'tarefa', `Tarefa removida: ${t.titulo}`, { justificativa: text(req.body?.motivo) });
    await touch(c, a.project.id);
  });
  res.json({ ok: true });
}));

// -----------------------------------------------------------------------------
// Reuniões (por projeto) e agenda centralizada
// -----------------------------------------------------------------------------
const MEETING_SELECT = `SELECT r.*, p.protocolo, p.titulo AS projeto_titulo, u.nome AS criado_por_nome,
  (SELECT json_agg(json_build_object('id', pu.id, 'nome', pu.nome, 'resposta', rp.resposta, 'respondido_em', rp.respondido_em, 'justificativa', rp.justificativa) ORDER BY pu.nome)
     FROM dev_reuniao_participantes rp JOIN usuarios pu ON pu.id=rp.usuario_id WHERE rp.reuniao_id=r.id) AS participantes,
  (SELECT json_agg(json_build_object('id', pd.id, 'descricao', pd.descricao, 'responsavel_id', pd.responsavel_id, 'responsavel_nome', ru.nome, 'prazo', pd.prazo, 'tarefa_id', pd.tarefa_id) ORDER BY pd.created_at)
     FROM dev_reuniao_pendencias pd LEFT JOIN usuarios ru ON ru.id=pd.responsavel_id WHERE pd.reuniao_id=r.id) AS pendencias,
  (SELECT json_agg(json_build_object('id', x.id, 'nome_original', x.nome_original)) FROM dev_anexos x WHERE x.entidade='reuniao' AND x.entidade_id=r.id AND x.ativo) AS anexos
  FROM dev_reunioes r JOIN dev_projetos p ON p.id=r.projeto_id LEFT JOIN usuarios u ON u.id=r.created_by`;

router.get('/projects/:id/meetings', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  denyReadOnly(a);
  res.json({ meetings: (await query(`${MEETING_SELECT} WHERE r.projeto_id=$1 ORDER BY r.data DESC, r.hora DESC NULLS LAST`, [a.project.id])).rows });
}));

router.get('/meetings', wrap(async (req, res) => {
  const perms = await requirePerm(req);
  // Agenda completa somente para quem opera os projetos; no modo consulta, apenas as reuniões em que foi convidado.
  const fullAgenda = operatesAll(perms);
  const f = projectFilters({}, req.user!.id, fullAgenda ? perms : { ...perms, consultar: false });
  const params = [...f.params];
  const where: string[] = f.where ? [f.where.replace(/^WHERE /, '')] : [];
  if (req.query.de) { params.push(date(req.query.de, 'Data inicial')); where.push(`r.data >= $${params.length}`); }
  if (req.query.ate) { params.push(date(req.query.ate, 'Data final')); where.push(`r.data <= $${params.length}`); }
  if (req.query.situacao) { params.push(String(req.query.situacao)); where.push(`r.situacao = $${params.length}`); }
  // Participantes de reuniões também enxergam as reuniões em que foram convidados
  if (!fullAgenda) {
    params.push(req.user!.id);
    const clause = where.shift();
    where.unshift(`(${clause} OR EXISTS (SELECT 1 FROM dev_reuniao_participantes rp WHERE rp.reuniao_id=r.id AND rp.usuario_id=$${params.length}))`);
  }
  const rows = (await query(`${MEETING_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.data, r.hora NULLS LAST LIMIT 1000`, params)).rows;
  res.json({ meetings: rows });
}));

const hhmm = (v: any, label: string) => (v ? (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d/.test(v) ? v.slice(0, 5) : fail(`${label} inválido`)) : null);
function meetingFields(b: any) {
  const hora = hhmm(b.hora, 'Horário de início');
  const hora_fim = hhmm(b.hora_fim, 'Horário de término');
  if (hora_fim && !hora) fail('Informe o horário de início para registrar o término previsto');
  if (hora && hora_fim && hora_fim <= hora) fail('O término previsto deve ser posterior ao início');
  return {
    titulo: text(b.titulo, { required: true, max: 255, label: 'Título' })!, data: date(b.data, 'Data', true)!,
    hora, hora_fim, observacoes_participantes: text(b.observacoes_participantes, { max: 5000, label: 'Observações aos participantes' }),
    local: text(b.local, { max: 255 }), pauta: text(b.pauta), ata: text(b.ata), decisoes: text(b.decisoes),
    situacao: oneOf(b.situacao, ['agendada', 'realizada', 'cancelada'] as const, 'Situação', 'agendada'),
    proxima_reuniao: b.proxima_reuniao ? (Number.isNaN(Date.parse(b.proxima_reuniao)) ? fail('Próxima reunião inválida') : b.proxima_reuniao) : null,
  };
}
async function savePending(c: any, meetingId: string, list: any) {
  if (!Array.isArray(list)) return;
  if (list.length > 100) fail('Pendências em excesso');
  const keep: string[] = [];
  for (const p of list) {
    const descricao = text(p?.descricao, { max: 1000 });
    if (!descricao) continue;
    const resp = optId(p.responsavel_id, 'Responsável da pendência');
    if (resp) await assertActiveUser(c, resp, 'Responsável da pendência');
    if (p.id) {
      const r = await c.query('UPDATE dev_reuniao_pendencias SET descricao=$3, responsavel_id=$4, prazo=$5 WHERE id=$1 AND reuniao_id=$2 RETURNING id', [id(p.id), meetingId, descricao, resp, date(p.prazo, 'Prazo da pendência')]);
      if (r.rowCount) keep.push(r.rows[0].id);
    } else {
      keep.push((await c.query('INSERT INTO dev_reuniao_pendencias(reuniao_id, descricao, responsavel_id, prazo) VALUES ($1,$2,$3,$4) RETURNING id', [meetingId, descricao, resp, date(p.prazo, 'Prazo da pendência')])).rows[0].id);
    }
  }
  // Pendências já convertidas em tarefa não são removidas
  await c.query('DELETE FROM dev_reuniao_pendencias WHERE reuniao_id=$1 AND tarefa_id IS NULL AND NOT (id = ANY($2::uuid[]))', [meetingId, keep]);
}
async function saveParticipants(c: any, meetingId: string, list: any): Promise<string[]> {
  if (!Array.isArray(list)) return [];
  const want = ids(list, 'Participantes');
  const before = (await c.query('SELECT usuario_id FROM dev_reuniao_participantes WHERE reuniao_id=$1', [meetingId])).rows.map((r: any) => r.usuario_id);
  for (const u of want) await assertActiveUser(c, u, 'Participante');
  await c.query('DELETE FROM dev_reuniao_participantes WHERE reuniao_id=$1 AND NOT (usuario_id = ANY($2::uuid[]))', [meetingId, want]);
  for (const u of want) await c.query('INSERT INTO dev_reuniao_participantes(reuniao_id, usuario_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [meetingId, u]);
  return want.filter((u) => !before.includes(u));
}

router.post('/projects/:id/meetings', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    const b = bodyData(req);
    const m = await tx(async (c) => {
      const a = await contrib(req, c, true);
      const f = meetingFields(b);
      const m = (await c.query(`INSERT INTO dev_reunioes(projeto_id, titulo, data, hora, local, pauta, ata, decisoes, situacao, proxima_reuniao, created_by, hora_fim, observacoes_participantes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`, [a.project.id, f.titulo, f.data, f.hora, f.local, f.pauta, f.ata, f.decisoes, f.situacao, f.proxima_reuniao, req.user!.id, f.hora_fim, f.observacoes_participantes])).rows[0];
      const novos = await saveParticipants(c, m.id, b.participantes);
      await savePending(c, m.id, b.pendencias);
      for (const file of files) {
        await c.query(`INSERT INTO dev_anexos(projeto_id, entidade, entidade_id, categoria, nome_original, caminho, mime_type, tamanho_bytes, interno, enviado_por_id)
          VALUES ($1,'reuniao',$2,'atas',$3,$4,$5,$6,true,$7)`, [a.project.id, m.id, file.originalname.slice(0, 255), path.relative(process.cwd(), file.path), file.mimetype, file.size, req.user!.id]);
      }
      await history(c, a.project.id, req.user!.id, 'reuniao', `${f.situacao === 'realizada' ? 'Reunião registrada' : 'Reunião agendada'}: ${f.titulo} (${f.data}${f.hora ? ' ' + f.hora : ''})`);
      if (f.situacao === 'agendada') await notify(c, 'reuniao', novos, `Convite para reunião — ${a.project.protocolo}`, `${f.titulo} em ${f.data.split('-').reverse().join('/')}${f.hora ? ' às ' + f.hora : ''}${f.local ? ' — ' + f.local : ''}. Confirme sua presença.`, inviteLink(m.id), req.user!.id);
      await touch(c, a.project.id);
      return m;
    });
    res.status(201).json({ meeting: m });
  } catch (e) { cleanupFiles(files); throw e; }
}));

router.put('/projects/:id/meetings/:mid', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await contrib(req, c, true);
    const old = (await c.query('SELECT * FROM dev_reunioes WHERE id=$1 AND projeto_id=$2 FOR UPDATE', [id(req.params.mid), a.project.id])).rows[0];
    if (!old) fail('Reunião não encontrada', 404);
    const b = req.body || {};
    const f = meetingFields(b);
    if (f.situacao === 'cancelada' && old.situacao !== 'cancelada' && !text(b.motivo_cancelamento)) fail('Informe o motivo do cancelamento');
    await c.query(`UPDATE dev_reunioes SET titulo=$2, data=$3, hora=$4, local=$5, pauta=$6, ata=$7, decisoes=$8, situacao=$9, proxima_reuniao=$10,
      motivo_cancelamento=COALESCE($11, motivo_cancelamento), hora_fim=$12, observacoes_participantes=$13, updated_at=now() WHERE id=$1`,
      [old.id, f.titulo, f.data, f.hora, f.local, f.pauta, f.ata, f.decisoes, f.situacao, f.proxima_reuniao, text(b.motivo_cancelamento), f.hora_fim, f.observacoes_participantes]);
    const novos = await saveParticipants(c, old.id, b.participantes);
    await savePending(c, old.id, b.pendencias);
    const fmtD = (d: any) => d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);
    const reagendada = fmtD(old.data) !== f.data || String(old.hora || '').slice(0, 5) !== String(f.hora || '');
    const todos = (await c.query('SELECT usuario_id FROM dev_reuniao_participantes WHERE reuniao_id=$1', [old.id])).rows.map((r: any) => r.usuario_id);
    if (f.situacao === 'cancelada' && old.situacao !== 'cancelada') {
      await history(c, a.project.id, req.user!.id, 'reuniao', `Reunião cancelada: ${f.titulo}`, { justificativa: text(b.motivo_cancelamento) });
      await notify(c, 'reuniao', todos, `Reunião cancelada — ${a.project.protocolo}`, f.titulo, inviteLink(old.id), req.user!.id);
    } else if (reagendada && f.situacao === 'agendada') {
      await history(c, a.project.id, req.user!.id, 'reuniao', `Reunião reagendada: ${f.titulo} de ${fmtD(old.data)} para ${f.data}${f.hora ? ' ' + f.hora : ''}`);
      // As respostas valiam para a data anterior: voltam a "Aguardando confirmação" (o histórico das respostas é preservado)
      const reset = (await c.query(`UPDATE dev_reuniao_participantes SET resposta='aguardando', justificativa=NULL, respondido_em=NULL
        WHERE reuniao_id=$1 AND resposta <> 'aguardando' RETURNING usuario_id`, [old.id])).rows;
      for (const r of reset) await c.query(`INSERT INTO dev_reuniao_respostas(reuniao_id, usuario_id, resposta, justificativa) VALUES ($1,$2,'reiniciada','Reunião reagendada')`, [old.id, r.usuario_id]);
      await notify(c, 'reuniao', todos, `Reunião reagendada — ${a.project.protocolo}`, `${f.titulo}: nova data ${f.data.split('-').reverse().join('/')}${f.hora ? ' às ' + f.hora : ''}. Confirme novamente sua presença.`, inviteLink(old.id), req.user!.id);
    } else if (f.situacao === 'realizada' && old.situacao !== 'realizada') {
      await history(c, a.project.id, req.user!.id, 'reuniao', `Ata registrada: ${f.titulo}`);
    } else if (novos.length && f.situacao === 'agendada') {
      await notify(c, 'reuniao', novos, `Convite para reunião — ${a.project.protocolo}`, `${f.titulo} em ${f.data.split('-').reverse().join('/')}${f.hora ? ' às ' + f.hora : ''}. Confirme sua presença.`, inviteLink(old.id), req.user!.id);
    }
    await touch(c, a.project.id);
  });
  res.json({ ok: true });
}));

router.post('/projects/:id/meetings/:mid/pending/:pid/task', wrap(async (req, res) => {
  const t = await tx(async (c) => {
    const a = await contrib(req, c, true);
    const pend = (await c.query(`SELECT pd.* FROM dev_reuniao_pendencias pd JOIN dev_reunioes r ON r.id=pd.reuniao_id
      WHERE pd.id=$1 AND r.id=$2 AND r.projeto_id=$3 FOR UPDATE OF pd`, [id(req.params.pid), id(req.params.mid), a.project.id])).rows[0];
    if (!pend) fail('Pendência não encontrada', 404);
    if (pend.tarefa_id) fail('Esta pendência já foi transformada em tarefa', 409);
    const task = await createTask(c, req, a.project.id, {
      titulo: pend.descricao.slice(0, 255), descricao: pend.descricao, responsavel_id: pend.responsavel_id,
      prazo: pend.prazo ? (pend.prazo instanceof Date ? pend.prazo.toISOString().slice(0, 10) : String(pend.prazo).slice(0, 10)) : null,
    }, 'a partir de pendência de reunião');
    await c.query('UPDATE dev_reuniao_pendencias SET tarefa_id=$2 WHERE id=$1', [pend.id, task.id]);
    return task;
  });
  res.status(201).json({ task: t });
}));

// -----------------------------------------------------------------------------
// Comunicação
// -----------------------------------------------------------------------------
router.get('/projects/:id/messages', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  denyReadOnly(a);
  res.json({ messages: (await query(`SELECT m.*, u.nome AS autor_nome FROM dev_mensagens m JOIN usuarios u ON u.id=m.autor_id WHERE m.projeto_id=$1 ORDER BY m.created_at`, [a.project.id])).rows });
}));

router.post('/projects/:id/messages', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await contrib(req, c);
    const conteudo = text(req.body?.conteudo, { required: true, label: 'Mensagem' })!;
    const interna = req.body?.interna !== false;
    await c.query('INSERT INTO dev_mensagens(projeto_id, autor_id, conteudo, interna) VALUES ($1,$2,$3,$4)', [a.project.id, req.user!.id, conteudo, interna]);
    await c.query('UPDATE dev_projetos SET updated_at=now() WHERE id=$1', [a.project.id]);
    await notify(c, 'mensagem', await projectRecipients(c, a.project.id), `${interna ? 'Observação interna' : 'Nova mensagem'} — ${a.project.protocolo}`, conteudo.slice(0, 200), link(a.project.id, 'comunicacao'), req.user!.id);
    if (!interna) await notify(c, 'mensagem', [a.project.solicitante_id], `Resposta da T.I. — ${a.project.protocolo}`, conteudo.slice(0, 200), `/collaborator/dev-requests/${a.project.id}`, req.user!.id);
  });
  res.status(201).json({ ok: true });
}));

// -----------------------------------------------------------------------------
// Documentos / anexos
// -----------------------------------------------------------------------------
const DOC_CATEGORIES = ['requisitos', 'manuais', 'atas', 'diagramas', 'planilhas', 'imagens', 'documentos', 'outros'] as const;

router.get('/projects/:id/attachments', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  // Modo consulta: somente documentos não internos
  res.json({ attachments: (await query(`SELECT x.id, x.entidade, x.entidade_id, x.categoria, x.descricao, x.nome_original, x.mime_type, x.tamanho_bytes, x.interno, x.created_at, u.nome AS enviado_por_nome
    FROM dev_anexos x LEFT JOIN usuarios u ON u.id=x.enviado_por_id WHERE x.projeto_id=$1 AND x.ativo ${a.readOnly ? "AND NOT x.interno AND x.entidade='projeto'" : ''} ORDER BY x.created_at DESC`, [a.project.id])).rows });
}));

router.post('/projects/:id/attachments', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    if (!files.length) fail('Selecione ao menos um arquivo');
    const b = bodyData(req);
    await tx(async (c) => {
      const a = await contrib(req, c);
      const categoria = oneOf(b.categoria, DOC_CATEGORIES, 'Categoria', 'outros');
      await storeAttachments(c, files, a.project.id, req.user!.id, 'projeto', b.interno !== false && b.interno !== 'false', text(b.descricao, { max: 1000 }), categoria);
      await history(c, a.project.id, req.user!.id, 'documento', `${files.length} documento(s) anexado(s): ${files.map((f) => f.originalname).join(', ')}`.slice(0, 1000));
      await touch(c, a.project.id);
    });
    res.status(201).json({ ok: true });
  } catch (e) { cleanupFiles(files); throw e; }
}));

router.delete('/projects/:id/attachments/:aid', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await contrib(req, c);
    const x = (await c.query('SELECT * FROM dev_anexos WHERE id=$1 AND projeto_id=$2 AND ativo', [id(req.params.aid), a.project.id])).rows[0];
    if (!x) fail('Documento não encontrado', 404);
    if (x.enviado_por_id !== req.user!.id && !a.canEdit) fail('Somente o autor ou o responsável pode remover o documento', 403);
    await c.query('UPDATE dev_anexos SET ativo=false WHERE id=$1', [x.id]); // arquivo preservado em disco para auditoria
    await history(c, a.project.id, req.user!.id, 'documento', `Documento removido da lista: ${x.nome_original}`);
  });
  res.json({ ok: true });
}));

/** Download/visualização com controle de acesso (equipe do projeto ou solicitante para anexos públicos). */
router.get('/attachments/:aid/:mode', wrap(async (req, res) => {
  const x = (await query('SELECT * FROM dev_anexos WHERE id=$1 AND ativo', [id(req.params.aid, 'Anexo')])).rows[0];
  if (!x) fail('Anexo não encontrado', 404);
  if (x.projeto_id) {
    const p = (await query('SELECT solicitante_id FROM dev_projetos WHERE id=$1', [x.projeto_id])).rows[0];
    const requesterAllowed = p?.solicitante_id === req.user!.id && !x.interno;
    if (!requesterAllowed) {
      (req.params as any).id = x.projeto_id;
      const a = await projectAccess(req, x.projeto_id);
      if (a.readOnly && (x.interno || x.entidade !== 'projeto')) fail('Documento interno do projeto', 403);
    }
  } else {
    await requirePerm(req);
  }
  sendStoredFile(res, x.caminho, x.nome_original, x.mime_type, req.params.mode === 'download');
}));

// -----------------------------------------------------------------------------
// Entregas / versões
// -----------------------------------------------------------------------------
router.get('/projects/:id/deliveries', wrap(async (req, res) => {
  const a = await projectAccess(req, req.params.id as string);
  denyReadOnly(a);
  res.json({ deliveries: (await query(`SELECT d.*, u.nome AS responsavel_nome,
      (SELECT json_agg(json_build_object('id', x.id, 'nome_original', x.nome_original)) FROM dev_anexos x WHERE x.entidade='entrega' AND x.entidade_id=d.id AND x.ativo) AS anexos
    FROM dev_entregas d LEFT JOIN usuarios u ON u.id=d.responsavel_id WHERE d.projeto_id=$1 ORDER BY d.data DESC, d.created_at DESC`, [a.project.id])).rows });
}));

router.post('/projects/:id/deliveries', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    const b = bodyData(req);
    const d = await tx(async (c) => {
      const a = await projectAccess(req, req.params.id as string, c, true);
      if (!a.canEdit) fail('Somente o responsável ou um gestor pode registrar entregas', 403);
      const resp = optId(b.responsavel_id, 'Responsável') || req.user!.id;
      await assertActiveUser(c, resp, 'Responsável');
      const d = (await c.query(`INSERT INTO dev_entregas(projeto_id, versao, data, tipo, descricao, funcionalidades, responsavel_id, observacoes, documentacao, resultado_homologacao, created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`, [a.project.id, text(b.versao, { required: true, max: 50, label: 'Versão' }), date(b.data, 'Data', true),
        oneOf(b.tipo, ['parcial', 'final'] as const, 'Tipo', 'parcial'), text(b.descricao, { required: true, label: 'Descrição da entrega' }), text(b.funcionalidades),
        resp, text(b.observacoes), text(b.documentacao), oneOf(b.resultado_homologacao, ['pendente', 'aprovada', 'aprovada_ressalvas', 'reprovada', 'nao_aplicavel'] as const, 'Resultado da homologação', 'pendente'), req.user!.id])).rows[0];
      for (const file of files) {
        await c.query(`INSERT INTO dev_anexos(projeto_id, entidade, entidade_id, categoria, nome_original, caminho, mime_type, tamanho_bytes, interno, enviado_por_id)
          VALUES ($1,'entrega',$2,'documentos',$3,$4,$5,$6,true,$7)`, [a.project.id, d.id, file.originalname.slice(0, 255), path.relative(process.cwd(), file.path), file.mimetype, file.size, req.user!.id]);
      }
      if (b.atualizar_sistema && a.project.sistema_id) {
        await c.query('UPDATE dev_sistemas SET versao_atual=$2, updated_at=now() WHERE id=$1', [a.project.sistema_id, d.versao]);
        await c.query('INSERT INTO dev_sistema_versoes(sistema_id, versao, data, descricao, projeto_id, entrega_id, usuario_id) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [a.project.sistema_id, d.versao, d.data, d.descricao, a.project.id, d.id, req.user!.id]);
      }
      await history(c, a.project.id, req.user!.id, 'versao', `Entrega ${d.tipo} registrada: versão ${d.versao}`, { dados: { entrega_id: d.id, resultado: d.resultado_homologacao } });
      await notify(c, 'entrega', [...(await projectRecipients(c, a.project.id)), a.project.solicitante_id], `Nova versão — ${a.project.protocolo}`, `Versão ${d.versao} (${d.tipo}) registrada para "${a.project.titulo}".`, link(a.project.id, 'entregas'), req.user!.id);
      await touch(c, a.project.id);
      return d;
    });
    res.status(201).json({ delivery: d });
  } catch (e) { cleanupFiles(files); throw e; }
}));

router.put('/projects/:id/deliveries/:did', wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await projectAccess(req, req.params.id as string, c, true);
    if (!a.canEdit) fail('Somente o responsável ou um gestor pode alterar entregas', 403);
    const old = (await c.query('SELECT * FROM dev_entregas WHERE id=$1 AND projeto_id=$2', [id(req.params.did), a.project.id])).rows[0];
    if (!old) fail('Entrega não encontrada', 404);
    const b = req.body || {};
    const resultado = oneOf(b.resultado_homologacao, ['pendente', 'aprovada', 'aprovada_ressalvas', 'reprovada', 'nao_aplicavel'] as const, 'Resultado da homologação', old.resultado_homologacao);
    await c.query('UPDATE dev_entregas SET resultado_homologacao=$2, observacoes=$3, documentacao=$4 WHERE id=$1', [old.id, resultado, text(b.observacoes), text(b.documentacao)]);
    if (resultado !== old.resultado_homologacao) await history(c, a.project.id, req.user!.id, 'versao', `Homologação da versão ${old.versao}: ${resultado}`);
  });
  res.json({ ok: true });
}));

// -----------------------------------------------------------------------------
// Registro de atividades / horas trabalhadas (opcional)
// -----------------------------------------------------------------------------
router.get('/hours', wrap(async (req, res) => {
  const perms = await requirePerm(req);
  const q = req.query as any;
  const params: any[] = [];
  const where: string[] = ['h.ativo'];
  const add = (sql: string, v: any) => { params.push(v); where.push(sql.replaceAll('?', `$${params.length}`)); };
  // Sem visão de equipe, o profissional consulta apenas os próprios registros
  if (!(perms.ver_equipe || perms.indicadores)) add('h.usuario_id = ?', req.user!.id);
  if (q.projeto) add('h.projeto_id = ?::uuid', id(q.projeto, 'Projeto'));
  if (q.usuario) add('h.usuario_id = ?::uuid', id(q.usuario, 'Profissional'));
  if (q.tipo) add('h.tipo_atividade = ?', String(q.tipo));
  if (q.de) add('h.data >= ?::date', date(q.de, 'Data inicial'));
  if (q.ate) add('h.data <= ?::date', date(q.ate, 'Data final'));
  const rows = (await query(`SELECT h.*, u.nome AS usuario_nome, p.protocolo, p.titulo AS projeto_titulo, t.titulo AS tarefa_titulo, o.nome AS tipo_nome
    FROM dev_horas h JOIN usuarios u ON u.id=h.usuario_id JOIN dev_projetos p ON p.id=h.projeto_id LEFT JOIN dev_tarefas t ON t.id=h.tarefa_id
    LEFT JOIN dev_opcoes o ON o.grupo='tipo_atividade' AND o.codigo=h.tipo_atividade
    WHERE ${where.join(' AND ')} ORDER BY h.data DESC, h.created_at DESC LIMIT 3000`, params)).rows;
  res.json({ hours: rows, total_minutos: rows.reduce((n: number, r: any) => n + Number(r.minutos), 0) });
}));

router.post('/hours', wrap(async (req, res) => {
  const b = req.body || {};
  const h = await tx(async (c) => {
    (req.params as any).id = id(b.projeto_id, 'Projeto');
    const a = await contrib(req, c);
    const horas = Number(b.horas || 0), minutos = Number(b.minutos || 0);
    if (!Number.isInteger(horas) || !Number.isInteger(minutos) || horas < 0 || minutos < 0 || minutos > 59) fail('Informe horas e minutos válidos');
    const total = horas * 60 + minutos;
    if (total < 1 || total > 1440) fail('O registro deve ter entre 1 minuto e 24 horas');
    const data = date(b.data, 'Data', true)!;
    if (data > new Date().toISOString().slice(0, 10)) fail('Não é possível registrar horas em data futura');
    const tarefa = optId(b.tarefa_id, 'Tarefa');
    if (tarefa && !(await c.query('SELECT 1 FROM dev_tarefas WHERE id=$1 AND projeto_id=$2', [tarefa, a.project.id])).rowCount) fail('Tarefa não pertence ao projeto');
    const dia = (await c.query('SELECT COALESCE(sum(minutos),0)::int AS m FROM dev_horas WHERE usuario_id=$1 AND data=$2 AND ativo', [req.user!.id, data])).rows[0].m;
    if (dia + total > 1440) fail('O total registrado no dia excede 24 horas');
    return (await c.query('INSERT INTO dev_horas(projeto_id, tarefa_id, usuario_id, data, minutos, tipo_atividade, descricao) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [a.project.id, tarefa, req.user!.id, data, total, await optionExists(c, 'tipo_atividade', b.tipo_atividade, 'Tipo de atividade'), text(b.descricao, { max: 2000 })])).rows[0];
  });
  res.status(201).json({ entry: h });
}));

router.delete('/hours/:hid', wrap(async (req, res) => {
  await requirePerm(req);
  const r = await query('UPDATE dev_horas SET ativo=false WHERE id=$1 AND usuario_id=$2 AND ativo', [id(req.params.hid), req.user!.id]);
  if (!r.rowCount) fail('Registro não encontrado ou pertencente a outro profissional', 404);
  res.json({ ok: true });
}));

export default router;
