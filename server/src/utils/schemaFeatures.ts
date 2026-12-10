import { query } from '../config/database.js';

/**
 * Indica se a estrutura da integração com o Agendamento de Salas já existe no banco
 * (migration integracao-agendamento.sql aplicada). Enquanto não existir, as telas de chamados
 * funcionam exatamente como antes, sem os dados de reunião nem o filtro de categorias internas.
 * Resultado positivo fica em cache; negativo é reavaliado a cada minuto.
 */
let cache: { ok: boolean; at: number } | null = null;

export async function temIntegracaoAgendamento(): Promise<boolean> {
  if (cache && (cache.ok || Date.now() - cache.at < 60_000)) return cache.ok;
  let ok = false;
  try {
    const r = await query(
      `SELECT to_regclass('public.chamados_agendamento') IS NOT NULL AS tabela,
              EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'categorias' AND column_name = 'uso_interno') AS coluna`
    );
    ok = Boolean(r.rows[0]?.tabela && r.rows[0]?.coluna);
  } catch {
    ok = false;
  }
  cache = { ok, at: Date.now() };
  return ok;
}
