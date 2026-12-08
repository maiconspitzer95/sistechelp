import { Router } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { fail, wrap, tx, id, text, oneOf, isInstalled, history, notify } from './dev.common.js';

/**
 * Reuniões para as quais o usuário foi convidado — acesso restrito ao convite.
 * Não exige acesso ao módulo de Desenvolvimento nem ao projeto: exige a permissão
 * "reunioes_convidado" (ou "visualizar") E ser participante da reunião consultada.
 * Retorna somente dados destinados aos participantes (sem ata, decisões, pendências,
 * requisitos, tarefas, prioridade ou observações internas do projeto).
 */
const router = Router();

async function canSeeInvites(userId: string, c?: any): Promise<boolean> {
  const runner = c ?? { query };
  const r = await runner.query("SELECT dev_tem_permissao($1,'reunioes_convidado') OR dev_tem_permissao($1,'visualizar') AS ok", [userId]);
  return Boolean(r.rows[0]?.ok);
}

/** Início e término previstos, no fuso do banco (America/Sao_Paulo). Sem horário: o dia inteiro. */
const INICIO = `(r.data + COALESCE(r.hora, time '00:00'))`;
const LIMITE_RESPOSTA = `(r.data + COALESCE(r.hora, time '23:59:59'))`;
const TERMINO = `(r.data + COALESCE(r.hora_fim, time '23:59:59'))`;

const INVITE_SELECT = `SELECT r.id, r.titulo, r.data, to_char(r.hora,'HH24:MI') AS hora, to_char(r.hora_fim,'HH24:MI') AS hora_fim, r.local, r.pauta,
    r.observacoes_participantes, r.situacao, p.titulo AS projeto_titulo, p.protocolo, org.nome AS organizador,
    rp.resposta, rp.respondido_em, rp.justificativa,
    (${INICIO}) AT TIME ZONE current_setting('TimeZone') AS inicio, (${TERMINO}) AT TIME ZONE current_setting('TimeZone') AS termino,
    (r.situacao = 'agendada' AND LOCALTIMESTAMP < ${LIMITE_RESPOSTA}) AS pode_responder,
    (LOCALTIMESTAMP >= ${INICIO} AND LOCALTIMESTAMP < ${TERMINO}) AS em_andamento
  FROM dev_reuniao_participantes rp
  JOIN dev_reunioes r ON r.id = rp.reuniao_id
  JOIN dev_projetos p ON p.id = r.projeto_id
  LEFT JOIN usuarios org ON org.id = r.created_by`;

/** Lista: escopo "proximas" (padrão) = agendadas que ainda não terminaram; "todas" = todas as do usuário. */
router.get('/invites', wrap(async (req, res) => {
  if (!(await isInstalled()) || !(await canSeeInvites(req.user!.id))) return res.json({ meetings: [] });
  const todas = req.query.escopo === 'todas';
  const where = todas ? '' : `AND r.situacao = 'agendada' AND LOCALTIMESTAMP < ${TERMINO}`;
  const rows = (await query(`${INVITE_SELECT} WHERE rp.usuario_id = $1 ${where}
    ORDER BY ${todas ? `(r.situacao='agendada' AND LOCALTIMESTAMP < ${TERMINO}) DESC, CASE WHEN r.situacao='agendada' AND LOCALTIMESTAMP < ${TERMINO} THEN ${INICIO} END ASC, ${INICIO} DESC` : `${INICIO} ASC`}
    LIMIT 200`, [req.user!.id])).rows;
  res.json({ meetings: rows, agora: new Date().toISOString() });
}));

async function loadInvite(req: AuthRequest, c?: any, lock = false) {
  if (!(await isInstalled())) fail('Funcionalidade aguardando a aplicação da migration (npm run dev:migrate).', 503);
  const runner = c ?? { query };
  if (!(await canSeeInvites(req.user!.id, c))) fail('Você não possui autorização para consultar reuniões', 403);
  const meetingId = id(req.params.mid, 'Reunião');
  const m = (await runner.query(`${INVITE_SELECT} WHERE rp.reuniao_id = $1 AND rp.usuario_id = $2 ${lock ? 'FOR UPDATE OF rp' : ''}`, [meetingId, req.user!.id])).rows[0];
  // Mesma resposta para "não existe" e "não convidado", sem revelar reuniões de terceiros
  if (!m) fail('Reunião não encontrada ou você não foi convidado para ela', 404);
  return m;
}

router.get('/invites/:mid', wrap(async (req, res) => {
  const m = await loadInvite(req);
  const historico = (await query(`SELECT resposta, justificativa, created_at FROM dev_reuniao_respostas
    WHERE reuniao_id = $1 AND usuario_id = $2 ORDER BY created_at DESC`, [m.id, req.user!.id])).rows;
  res.json({ meeting: m, historico });
}));

router.post('/invites/:mid/response', wrap(async (req, res) => {
  const b = req.body || {};
  const resposta = oneOf(b.resposta, ['confirmado', 'recusado'] as const, 'Resposta');
  const justificativa = resposta === 'recusado' ? text(b.justificativa, { required: true, max: 1000, label: 'Motivo' }) : null;
  const result = await tx(async (c) => {
    const m = await loadInvite(req, c, true);
    if (m.situacao === 'cancelada') fail('Esta reunião foi cancelada', 409);
    if (m.situacao !== 'agendada' || !m.pode_responder) fail('A reunião já começou ou foi realizada; a resposta não pode mais ser alterada', 409);
    if (m.resposta === resposta && (resposta === 'confirmado' || m.justificativa === justificativa)) return { unchanged: true, respondido_em: m.respondido_em };
    const upd = (await c.query(`UPDATE dev_reuniao_participantes SET resposta=$3, justificativa=$4, respondido_em=now()
      WHERE reuniao_id=$1 AND usuario_id=$2 RETURNING respondido_em`, [m.id, req.user!.id, resposta, justificativa])).rows[0];
    await c.query('INSERT INTO dev_reuniao_respostas(reuniao_id, usuario_id, resposta, justificativa) VALUES ($1,$2,$3,$4)', [m.id, req.user!.id, resposta, justificativa]);
    const proj = (await c.query('SELECT r.projeto_id, r.created_by, p.protocolo FROM dev_reunioes r JOIN dev_projetos p ON p.id=r.projeto_id WHERE r.id=$1', [m.id])).rows[0];
    const nome = req.user!.nome || 'Participante';
    const alterou = m.resposta !== 'aguardando';
    await history(c, proj.projeto_id, req.user!.id, 'reuniao',
      `${nome} ${resposta === 'confirmado' ? 'confirmou presença' : 'informou que não poderá participar'} na reunião "${m.titulo}"${alterou ? ' (resposta alterada)' : ''}`,
      { justificativa, dados: { reuniao_id: m.id, resposta_anterior: m.resposta, resposta } });
    // O organizador é avisado das recusas e das mudanças de resposta (confirmações iniciais não geram aviso)
    if (resposta === 'recusado' || alterou) {
      await notify(c, 'reuniao', [proj.created_by], `${resposta === 'confirmado' ? 'Presença confirmada' : 'Participação recusada'} — ${proj.protocolo}`,
        `${nome}: ${m.titulo}${justificativa ? ` — motivo: ${justificativa}` : ''}`, `/dev/projetos/${proj.projeto_id}?aba=reunioes`, req.user!.id);
    }
    return { unchanged: false, respondido_em: upd.respondido_em };
  });
  res.json({ ok: true, ...result });
}));

export default router;
