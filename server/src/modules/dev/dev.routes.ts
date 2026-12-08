import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.js';
import { tx, isInstalled, notify, notifyConfig, devErrorHandler } from './dev.common.js';
import projectsRouter from './dev.projects.js';
import itemsRouter from './dev.items.js';
import systemsRouter from './dev.systems.js';
import reportsRouter from './dev.reports.js';
import configRouter from './dev.config.js';
import invitesRouter from './dev.invites.js';

// Módulo Gestão de Desenvolvimento — montado em /api/dev
const router = Router();
router.use(authMiddleware);
router.use(invitesRouter); // convites de reunião: não exige acesso ao módulo
router.use(projectsRouter);
router.use(itemsRouter);
router.use(systemsRouter);
router.use(reportsRouter);
router.use(configRouter);
router.use(devErrorHandler);

/**
 * Avisos automáticos de prazo próximo / vencido (projetos e tarefas).
 * Cada aviso é enviado uma única vez por item e data de prazo (dev_notificacoes_enviadas).
 */
export async function checkDeadlines() {
  if (!(await isInstalled())) return 0;
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext('dev_deadline_check'))");
    const cfg = await notifyConfig(c);
    if (cfg.prazo === false) return 0;
    const dias = Number.isInteger(cfg.dias_prazo_proximo) ? cfg.dias_prazo_proximo : 3;
    let sent = 0;
    const projects = (await c.query(`SELECT p.id, p.protocolo, p.titulo, p.previsao_entrega::text AS prazo, p.responsavel_id,
        CASE WHEN p.previsao_entrega < CURRENT_DATE THEN 'vencido' ELSE 'proximo' END AS tipo
      FROM dev_projetos p WHERE p.previsao_entrega IS NOT NULL AND p.etapa <> 'entregue' AND p.situacao NOT IN ('reprovado','cancelado')
        AND p.previsao_entrega <= CURRENT_DATE + $1::int`, [dias])).rows;
    for (const p of projects) {
      const key = `projeto:${p.id}:${p.tipo}:${p.prazo}`;
      if (!(await c.query('INSERT INTO dev_notificacoes_enviadas(chave) VALUES ($1) ON CONFLICT DO NOTHING', [key])).rowCount) continue;
      const team = (await c.query('SELECT usuario_id FROM dev_projeto_equipe WHERE projeto_id=$1 AND ativo AND papel=\'desenvolvedor\'', [p.id])).rows.map((r: any) => r.usuario_id);
      const quando = p.prazo.split('-').reverse().join('/');
      await notify(c, 'prazo', [p.responsavel_id, ...team], `${p.tipo === 'vencido' ? 'Prazo vencido' : 'Prazo próximo'} — ${p.protocolo}`,
        `A previsão de entrega de "${p.titulo}" ${p.tipo === 'vencido' ? 'venceu em' : 'é'} ${quando}.`, `/dev/projetos/${p.id}`);
      sent++;
    }
    const tasks = (await c.query(`SELECT t.id, t.titulo, t.prazo::text AS prazo, t.responsavel_id, p.id AS projeto_id, p.protocolo,
        CASE WHEN t.prazo < CURRENT_DATE THEN 'vencido' ELSE 'proximo' END AS tipo
      FROM dev_tarefas t JOIN dev_projetos p ON p.id=t.projeto_id
      WHERE t.ativo AND t.status <> 'concluida' AND t.prazo IS NOT NULL AND t.responsavel_id IS NOT NULL AND t.prazo <= CURRENT_DATE + $1::int
        AND p.etapa <> 'entregue' AND p.situacao NOT IN ('reprovado','cancelado')`, [dias])).rows;
    for (const t of tasks) {
      const key = `tarefa:${t.id}:${t.tipo}:${t.prazo}`;
      if (!(await c.query('INSERT INTO dev_notificacoes_enviadas(chave) VALUES ($1) ON CONFLICT DO NOTHING', [key])).rowCount) continue;
      await notify(c, 'prazo', [t.responsavel_id], `${t.tipo === 'vencido' ? 'Tarefa vencida' : 'Tarefa com prazo próximo'} — ${t.protocolo}`,
        `${t.titulo} — prazo ${t.prazo.split('-').reverse().join('/')}`, `/dev/projetos/${t.projeto_id}?aba=tarefas`);
      sent++;
    }
    return sent;
  });
}

let timer: NodeJS.Timeout | null = null;
export function startDeadlineScheduler() {
  if (timer || process.env.NODE_ENV === 'test' || process.env.DEV_DEADLINE_JOB === 'off') return;
  const run = () => { checkDeadlines().catch((e) => console.warn('Desenvolvimento: verificação de prazos falhou:', e.message)); };
  setTimeout(run, 60_000).unref();
  timer = setInterval(run, 60 * 60 * 1000);
  timer.unref();
}
startDeadlineScheduler();

export default router;
