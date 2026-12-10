/**
 * API REST interna de integração com o Sistema de Agendamento de Salas.
 * Montada em /api/integracoes/agendamento. Uso exclusivo entre backends:
 * autenticação por token próprio (AGENDAMENTO_INTEGRATION_TOKEN), sem sessão de usuário.
 *
 * Escopo do token (somente estas operações):
 *   GET  /health                      → verifica token e configuração
 *   PUT  /reservas/:reservaId         → sincroniza o estado da reserva (abre/atualiza/cancela a OS vinculada)
 *   GET  /reservas/:reservaId         → situação da OS vinculada à reserva
 */
import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { env } from '../../config/env.js';
import { logAudit } from '../../utils/audit.js';
import {
  IntegracaoError,
  chaveOrigem,
  registrarFalha,
  reservaIdSchema,
  reservaSchema,
  sincronizarReserva,
  situacaoReserva,
  CATEGORIA_SLUG,
} from './agendamento.service.js';
import { query } from '../../config/database.js';

const router = Router();

function ipDe(req: Request): string {
  return (req.headers['x-forwarded-for']?.toString().split(',')[0] || req.socket.remoteAddress || '').slice(0, 100);
}

function tokensIguais(recebido: string, esperado: string): boolean {
  const a = crypto.createHash('sha256').update(recebido, 'utf8').digest();
  const b = crypto.createHash('sha256').update(esperado, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

export function integrationAuth(req: Request, res: Response, next: NextFunction) {
  const esperado = env.AGENDAMENTO_INTEGRATION_TOKEN;
  if (!esperado || esperado.length < 32) {
    return res.status(503).json({ error: 'Integração com o Agendamento de Salas não configurada no SIC' });
  }
  const auth = req.headers.authorization;
  const recebido = auth && auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!recebido || !tokensIguais(recebido, esperado)) {
    registrarFalha(null, null, 'token_invalido', `Token de integração inválido (${req.method} ${req.originalUrl})`, ipDe(req));
    return res.status(401).json({ error: 'Token de integração inválido' });
  }
  return next();
}

router.use(integrationAuth);

router.get('/health', async (_req, res) => {
  try {
    const cat = await query('SELECT 1 FROM categorias WHERE slug = $1 AND ativo = true AND grupo_atendimento_id IS NOT NULL', [CATEGORIA_SLUG]);
    return res.json({ ok: true, categoria_configurada: (cat.rowCount || 0) > 0 });
  } catch {
    return res.status(503).json({ ok: false, error: 'Banco de dados do SIC indisponível ou migration da integração não aplicada' });
  }
});

router.put('/reservas/:reservaId', async (req: Request, res: Response) => {
  const ip = ipDe(req);
  const idCheck = reservaIdSchema.safeParse(req.params.reservaId);
  if (!idCheck.success) {
    return res.status(400).json({ error: 'Identificador da reserva inválido' });
  }
  const reservaId = idCheck.data;
  const parsed = reservaSchema.safeParse(req.body);
  if (!parsed.success) {
    const detalhes = parsed.error.issues.map((i) => `${i.path.join('.') || 'payload'}: ${i.message}`);
    await registrarFalha(chaveOrigem(reservaId), Number(req.body?.revisao) || null, 'validacao', detalhes.join('; '), ip);
    return res.status(400).json({ error: 'Dados da reserva inválidos', detalhes });
  }
  try {
    const r = await sincronizarReserva(reservaId, parsed.data, ip);
    if (!['sem_alteracao', 'ignorado_revisao_antiga', 'sem_os'].includes(r.acao)) {
      await logAudit(req, null, `integracao_agendamento_${r.acao}`, 'chamados', r.chamadoId, null, {
        chave_origem: chaveOrigem(reservaId),
        revisao: parsed.data.revisao,
        status_reserva: parsed.data.status_reserva,
        suporte_solicitado: parsed.data.suporte_solicitado,
      });
    }
    const chamado = await situacaoReserva(reservaId);
    return res.json({ ok: true, acao: r.acao, mensagem: r.mensagem, chave_origem: chaveOrigem(reservaId), chamado });
  } catch (e: any) {
    const status = e instanceof IntegracaoError ? e.status : 500;
    const msg = e instanceof IntegracaoError ? e.message : 'Erro interno ao processar a integração';
    console.error('Integração Agendamento de Salas:', e);
    await registrarFalha(chaveOrigem(reservaId), parsed.data.revisao, 'erro', e?.message || msg, ip);
    return res.status(status).json({ error: msg });
  }
});

router.get('/reservas/:reservaId', async (req: Request, res: Response) => {
  const idCheck = reservaIdSchema.safeParse(req.params.reservaId);
  if (!idCheck.success) return res.status(400).json({ error: 'Identificador da reserva inválido' });
  try {
    const chamado = await situacaoReserva(idCheck.data);
    return res.json({ ok: true, chave_origem: chaveOrigem(idCheck.data), chamado });
  } catch (e: any) {
    console.error('Integração Agendamento de Salas (consulta):', e);
    return res.status(500).json({ error: 'Erro ao consultar a OS vinculada' });
  }
});

export default router;
