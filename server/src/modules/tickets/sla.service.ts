import { PoolClient } from 'pg';

export type IntervalType = 'fila' | 'tecnico' | 'aguardando_solicitante';

export interface ActiveInterval {
  id: string;
  chamado_id: string;
  tipo: IntervalType;
  tecnico_id: string | null;
  ciclo: number;
  inicio: string | Date;
}

export interface TicketSlaSummary {
  tempo_fila_seg: number;
  tempo_tecnico_seg: number;
  tempo_aguardando_solicitante_seg: number;
  tempo_total_ativo_seg: number;
  tempo_ate_primeira_atribuicao_seg: number | null;
  reaberturas_count: number;
  historico_sla_incompleto: boolean;
  intervalo_ativo: {
    tipo: IntervalType;
    inicio: string;
    tecnico_id: string | null;
    ciclo: number;
  } | null;
  server_now: string;
}

/**
 * Fecha o intervalo ativo (se houver) de um chamado e atualiza os totais acumulados na tabela chamados.
 */
export async function closeActiveInterval(
  client: PoolClient,
  ticketId: string,
  reason: string,
  at?: Date
): Promise<{ closedType: IntervalType | null; closedAt: Date }> {
  const nowRes = await client.query(
    `SELECT COALESCE($1::timestamptz, NOW()) AS ts`,
    [at ? at.toISOString() : null]
  );
  const effectiveTs: Date = new Date(nowRes.rows[0].ts);

  const activeRes = await client.query(
    `SELECT id, tipo, inicio
     FROM chamados_intervalos_tempo
     WHERE chamado_id = $1 AND fim IS NULL
     FOR UPDATE`,
    [ticketId]
  );

  if (activeRes.rows.length === 0) {
    return { closedType: null, closedAt: effectiveTs };
  }

  const active = activeRes.rows[0];
  const closedRes = await client.query(
    `UPDATE chamados_intervalos_tempo
     SET fim = GREATEST($2::timestamptz, inicio),
         duracao_seg = GREATEST(0, ROUND(EXTRACT(EPOCH FROM (GREATEST($2::timestamptz, inicio) - inicio)))::int),
         motivo_encerramento = $3
     WHERE id = $1
     RETURNING tipo, duracao_seg, fim`,
    [active.id, effectiveTs.toISOString(), reason]
  );

  const closed = closedRes.rows[0];
  const dur = Number(closed.duracao_seg || 0);
  const colMap: Record<IntervalType, string> = {
    fila: 'tempo_fila_seg',
    tecnico: 'tempo_tecnico_seg',
    aguardando_solicitante: 'tempo_aguardando_solicitante_seg',
  };
  const targetCol = colMap[closed.tipo as IntervalType];

  await client.query(
    `UPDATE chamados
     SET ${targetCol} = COALESCE(${targetCol}, 0) + $2,
         tempo_total_ativo_seg = COALESCE(tempo_total_ativo_seg, 0) + $2
     WHERE id = $1`,
    [ticketId, dur]
  );

  return { closedType: closed.tipo as IntervalType, closedAt: new Date(closed.fim) };
}

/**
 * Abre um novo intervalo de contabilização para o chamado (garantindo que não exista outro ativo).
 */
export async function openInterval(
  client: PoolClient,
  ticketId: string,
  tipo: IntervalType,
  tecnicoId: string | null,
  ciclo = 1,
  at?: Date
): Promise<void> {
  await client.query(
    `INSERT INTO chamados_intervalos_tempo (chamado_id, tipo, tecnico_id, ciclo, inicio)
     VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, NOW()))`,
    [ticketId, tipo, tecnicoId, ciclo, at ? at.toISOString() : null]
  );
}

/**
 * Registra a primeira atribuição do chamado se ainda não tiver sido registrada.
 */
export async function recordFirstAssignmentIfNeeded(
  client: PoolClient,
  ticketId: string,
  at?: Date
): Promise<void> {
  await client.query(
    `UPDATE chamados
     SET data_primeira_atribuicao = COALESCE(data_primeira_atribuicao, COALESCE($2::timestamptz, NOW())),
         tempo_ate_primeira_atribuicao_seg = COALESCE(
           tempo_ate_primeira_atribuicao_seg,
           GREATEST(0, ROUND(EXTRACT(EPOCH FROM (COALESCE($2::timestamptz, NOW()) - created_at)))::int)
         )
     WHERE id = $1 AND data_primeira_atribuicao IS NULL`,
    [ticketId, at ? at.toISOString() : null]
  );
}

/**
 * Transição SLA ao assumir ou transferir um chamado.
 */
export async function transitionSlaOnAssign(
  client: PoolClient,
  ticket: { id: string; status: string; tecnico_id: string | null; reaberturas_count?: number },
  newTechId: string,
  isSelfAssign: boolean,
  at?: Date
): Promise<void> {
  const ciclo = Number(ticket.reaberturas_count || 0) + 1;
  await recordFirstAssignmentIfNeeded(client, ticket.id, at);

  // Se já está concluído ou cancelado, não abre intervalo ativo
  if (['concluido', 'cancelado'].includes(ticket.status)) {
    return;
  }

  // Se está aguardando solicitante e apenas foi transferido de técnico, mantém aguardando_solicitante
  // mas atualiza tecnico_id no intervalo ativo se for transferência
  if (ticket.status === 'aguardando_usuario') {
    await client.query(
      `UPDATE chamados_intervalos_tempo
       SET tecnico_id = $2
       WHERE chamado_id = $1 AND fim IS NULL AND tipo = 'aguardando_solicitante'`,
      [ticket.id, newTechId]
    );
    return;
  }

  const reason = isSelfAssign ? 'assumido_tecnico' : 'transferencia_tecnico';
  const { closedAt } = await closeActiveInterval(client, ticket.id, reason, at);
  await openInterval(client, ticket.id, 'tecnico', newTechId, ciclo, closedAt);
}

/**
 * Transição SLA ao devolver o chamado para a fila geral (sem técnico responsável).
 */
export async function transitionSlaOnReturnToQueue(
  client: PoolClient,
  ticket: { id: string; reaberturas_count?: number },
  reason = 'retorno_fila',
  at?: Date
): Promise<void> {
  const ciclo = Number(ticket.reaberturas_count || 0) + 1;
  const { closedAt } = await closeActiveInterval(client, ticket.id, reason, at);
  await openInterval(client, ticket.id, 'fila', null, ciclo, closedAt);
}

/**
 * Transição SLA quando o técnico responde solicitando retorno do solicitante.
 */
export async function transitionSlaOnWaitRequester(
  client: PoolClient,
  ticket: { id: string; tecnico_id: string | null; reaberturas_count?: number },
  at?: Date
): Promise<void> {
  const ciclo = Number(ticket.reaberturas_count || 0) + 1;
  const { closedAt } = await closeActiveInterval(client, ticket.id, 'aguardando_solicitante', at);
  await openInterval(client, ticket.id, 'aguardando_solicitante', ticket.tecnico_id, ciclo, closedAt);
}

/**
 * Transição SLA quando o solicitante responde a um chamado que estava aguardando sua resposta.
 */
export async function transitionSlaOnRequesterReply(
  client: PoolClient,
  ticket: { id: string; tecnico_id: string | null; reaberturas_count?: number },
  at?: Date
): Promise<void> {
  const ciclo = Number(ticket.reaberturas_count || 0) + 1;
  const { closedAt } = await closeActiveInterval(client, ticket.id, 'resposta_solicitante', at);
  if (ticket.tecnico_id) {
    await openInterval(client, ticket.id, 'tecnico', ticket.tecnico_id, ciclo, closedAt);
  } else {
    await openInterval(client, ticket.id, 'fila', null, ciclo, closedAt);
  }
}

/**
 * Transição SLA na conclusão definitiva ou cancelamento do chamado.
 */
export async function transitionSlaOnComplete(
  client: PoolClient,
  ticketId: string,
  reason = 'conclusao',
  at?: Date
): Promise<Date> {
  const { closedAt } = await closeActiveInterval(client, ticketId, reason, at);
  return closedAt;
}

/**
 * Transição SLA na reabertura de um chamado concluído.
 */
export async function transitionSlaOnReopen(
  client: PoolClient,
  ticketId: string,
  assignedTechId: string | null,
  newCiclo: number,
  at?: Date
): Promise<void> {
  // Garante que não há nenhum intervalo aberto residual
  await closeActiveInterval(client, ticketId, 'reabertura_limpeza', at);
  if (assignedTechId) {
    await openInterval(client, ticketId, 'tecnico', assignedTechId, newCiclo, at);
  } else {
    await openInterval(client, ticketId, 'fila', null, newCiclo, at);
  }
}

/**
 * Calcula o resumo oficial de tempos SLA de um chamado combinando acumulados fechados + intervalo ativo.
 */
export function computeTicketSlaSummary(
  ticket: any,
  activeInterval: ActiveInterval | null,
  serverNow: Date = new Date()
): TicketSlaSummary {
  let fila = Number(ticket.tempo_fila_seg || 0);
  let tecnico = Number(ticket.tempo_tecnico_seg || 0);
  let aguardando = Number(ticket.tempo_aguardando_solicitante_seg || 0);

  let intervaloAtivoDto: TicketSlaSummary['intervalo_ativo'] = null;

  if (activeInterval && !['concluido', 'cancelado'].includes(ticket.status)) {
    const inicioDate = new Date(activeInterval.inicio);
    const liveSeg = Math.max(0, Math.round((serverNow.getTime() - inicioDate.getTime()) / 1000));
    if (activeInterval.tipo === 'fila') fila += liveSeg;
    else if (activeInterval.tipo === 'tecnico') tecnico += liveSeg;
    else if (activeInterval.tipo === 'aguardando_solicitante') aguardando += liveSeg;

    intervaloAtivoDto = {
      tipo: activeInterval.tipo,
      inicio: inicioDate.toISOString(),
      tecnico_id: activeInterval.tecnico_id || null,
      ciclo: Number(activeInterval.ciclo || 1),
    };
  }

  return {
    tempo_fila_seg: fila,
    tempo_tecnico_seg: tecnico,
    tempo_aguardando_solicitante_seg: aguardando,
    tempo_total_ativo_seg: fila + tecnico + aguardando,
    tempo_ate_primeira_atribuicao_seg:
      ticket.tempo_ate_primeira_atribuicao_seg !== null && ticket.tempo_ate_primeira_atribuicao_seg !== undefined
        ? Number(ticket.tempo_ate_primeira_atribuicao_seg)
        : activeInterval?.tipo === 'fila' && !ticket.data_primeira_atribuicao
          ? fila
          : null,
    reaberturas_count: Number(ticket.reaberturas_count || 0),
    historico_sla_incompleto: Boolean(ticket.historico_sla_incompleto),
    intervalo_ativo: intervaloAtivoDto,
    server_now: serverNow.toISOString(),
  };
}

/**
 * Converte chamados em status legado 'resolvido' (aguardando apenas encerramento do solicitante)
 * para 'concluido' usando a data real de resolução, e reconstrói intervalos históricos a partir dos eventos reais.
 * Operação idempotente.
 */
export async function backfillHistoricalSla(client: PoolClient): Promise<void> {
  // 1. Converter chamados em status 'resolvido' com data_resolucao real para 'concluido'
  const resolvidosRes = await client.query(`
    SELECT c.id, c.protocolo, c.data_resolucao, c.data_conclusao, c.tecnico_id,
           (SELECT h.usuario_id FROM historico_chamados h
            WHERE h.chamado_id = c.id AND h.acao = 'resolucao'
            ORDER BY h.created_at DESC LIMIT 1) AS resolvedor_id
    FROM chamados c
    WHERE c.status = 'resolvido'
  `);

  for (const r of resolvidosRes.rows) {
    if (!r.data_resolucao) {
      await client.query(
        `UPDATE chamados SET historico_sla_incompleto = true WHERE id = $1`,
        [r.id]
      );
      continue;
    }

    const concluidor = r.resolvedor_id || r.tecnico_id || null;
    await client.query(
      `UPDATE chamados
       SET status = 'concluido',
           data_conclusao = COALESCE(data_conclusao, data_resolucao),
           concluido_por_id = COALESCE(concluido_por_id, $2),
           updated_at = NOW()
       WHERE id = $1`,
      [r.id, concluidor]
    );

    const hasConclusaoHist = await client.query(
      `SELECT 1 FROM historico_chamados WHERE chamado_id = $1 AND acao = 'conclusao' LIMIT 1`,
      [r.id]
    );
    if (hasConclusaoHist.rowCount === 0) {
      await client.query(
        `INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, created_at)
         VALUES ($1, $2, 'conclusao', 'Chamado convertido automaticamente para concluído na reformulação do SLA (data real da solução)', 'resolvido', 'concluido', $3)`,
        [r.id, concluidor, r.data_resolucao]
      );
    }
  }

  // 2. Reconstruir intervalos para chamados que ainda não possuem intervalos registrados
  const ticketsRes = await client.query(`
    SELECT c.id, c.protocolo, c.status, c.tecnico_id, c.created_at, c.data_resolucao, c.data_conclusao
    FROM chamados c
    WHERE NOT EXISTS (SELECT 1 FROM chamados_intervalos_tempo it WHERE it.chamado_id = c.id)
      AND c.historico_sla_incompleto = false
    ORDER BY c.created_at ASC
  `);

  for (const t of ticketsRes.rows) {
    const histRes = await client.query(
      `SELECT id, usuario_id, acao, status_anterior, status_novo, created_at
       FROM historico_chamados
       WHERE chamado_id = $1
       ORDER BY created_at ASC`,
      [t.id]
    );
    const atribRes = await client.query(
      `SELECT tecnico_anterior_id, tecnico_novo_id, created_at
       FROM atribuicoes_chamados
       WHERE chamado_id = $1
       ORDER BY created_at ASC`,
      [t.id]
    );

    const hist = histRes.rows;
    const atribs = atribRes.rows;

    // Validar integridade mínima dos dados históricos
    if (!t.created_at || (['concluido', 'cancelado'].includes(t.status) && !t.data_resolucao && !t.data_conclusao)) {
      await client.query(`UPDATE chamados SET historico_sla_incompleto = true WHERE id = $1`, [t.id]);
      continue;
    }

    type IntervalDraft = {
      tipo: IntervalType;
      tecnico_id: string | null;
      inicio: Date;
      fim: Date | null;
      motivo: string | null;
    };

    const intervals: IntervalDraft[] = [];
    let current: IntervalDraft | null = {
      tipo: 'fila',
      tecnico_id: null,
      inicio: new Date(t.created_at),
      fim: null,
      motivo: null,
    };
    let firstAssignAt: Date | null = null;
    let currentTech: string | null = null;
    let atribIdx = 0;

    const closeCurrent = (at: Date, motivo: string) => {
      if (!current) return;
      const safeEnd = at.getTime() < current.inicio.getTime() ? current.inicio : at;
      current.fim = safeEnd;
      current.motivo = motivo;
      intervals.push(current);
      current = null;
    };

    // Mesclar eventos de histórico e atribuições em ordem cronológica
    for (const h of hist) {
      const evTime = new Date(h.created_at);

      if (h.acao === 'abertura') {
        continue;
      }

      if (h.acao === 'atribuicao' || h.acao === 'transferencia') {
        // Encontrar atribuição correspondente mais próxima
        let assignedTech: string | null = h.usuario_id || null;
        if (atribIdx < atribs.length) {
          assignedTech = atribs[atribIdx].tecnico_novo_id || assignedTech;
          atribIdx++;
        }

        if (!firstAssignAt && assignedTech) {
          firstAssignAt = evTime;
        }
        currentTech = assignedTech;

        if (current && current.tipo === 'aguardando_solicitante') {
          current.tecnico_id = assignedTech;
          continue;
        }

        if (current) {
          closeCurrent(evTime, h.acao === 'atribuicao' ? 'assumido_tecnico' : 'transferencia_tecnico');
        }
        if (assignedTech) {
          current = {
            tipo: 'tecnico',
            tecnico_id: assignedTech,
            inicio: evTime,
            fim: null,
            motivo: null,
          };
        } else {
          current = {
            tipo: 'fila',
            tecnico_id: null,
            inicio: evTime,
            fim: null,
            motivo: null,
          };
        }
        continue;
      }

      if (h.acao === 'solicitacao_informacao' || h.status_novo === 'aguardando_usuario') {
        if (current && current.tipo !== 'aguardando_solicitante') {
          closeCurrent(evTime, 'aguardando_solicitante');
          current = {
            tipo: 'aguardando_solicitante',
            tecnico_id: currentTech,
            inicio: evTime,
            fim: null,
            motivo: null,
          };
        }
        continue;
      }

      if (h.acao === 'resposta_usuario' || (h.status_anterior === 'aguardando_usuario' && h.status_novo === 'em_atendimento')) {
        if (current && current.tipo === 'aguardando_solicitante') {
          closeCurrent(evTime, 'resposta_solicitante');
          current = currentTech
            ? { tipo: 'tecnico', tecnico_id: currentTech, inicio: evTime, fim: null, motivo: null }
            : { tipo: 'fila', tecnico_id: null, inicio: evTime, fim: null, motivo: null };
        }
        continue;
      }

      if (h.acao === 'resolucao' || h.acao === 'conclusao' || ['resolvido', 'concluido', 'cancelado'].includes(h.status_novo)) {
        if (current) {
          closeCurrent(evTime, h.acao || 'conclusao');
        }
        continue;
      }
    }

    // Se o chamado está concluído/cancelado e ainda ficou um intervalo aberto, fechar na data real de resolução/conclusão
    if (current && ['concluido', 'cancelado'].includes(t.status)) {
      const endTs = t.data_resolucao ? new Date(t.data_resolucao) : new Date(t.data_conclusao);
      closeCurrent(endTs, 'conclusao_historica');
    } else if (current) {
      // Chamado ainda ativo: mantém intervalo aberto (fim = null)
      intervals.push(current);
    }

    let sumFila = 0;
    let sumTec = 0;
    let sumAguard = 0;

    for (const iv of intervals) {
      const dur = iv.fim ? Math.max(0, Math.round((iv.fim.getTime() - iv.inicio.getTime()) / 1000)) : null;
      if (dur !== null) {
        if (iv.tipo === 'fila') sumFila += dur;
        else if (iv.tipo === 'tecnico') sumTec += dur;
        else if (iv.tipo === 'aguardando_solicitante') sumAguard += dur;
      }
      await client.query(
        `INSERT INTO chamados_intervalos_tempo (chamado_id, tipo, tecnico_id, ciclo, inicio, fim, duracao_seg, motivo_encerramento)
         VALUES ($1, $2, $3, 1, $4, $5, $6, $7)`,
        [t.id, iv.tipo, iv.tecnico_id, iv.inicio.toISOString(), iv.fim ? iv.fim.toISOString() : null, dur, iv.motivo]
      );
    }

    const tempoAteFirst = firstAssignAt
      ? Math.max(0, Math.round((firstAssignAt.getTime() - new Date(t.created_at).getTime()) / 1000))
      : null;

    await client.query(
      `UPDATE chamados
       SET data_primeira_atribuicao = COALESCE(data_primeira_atribuicao, $2),
           tempo_ate_primeira_atribuicao_seg = COALESCE(tempo_ate_primeira_atribuicao_seg, $3),
           tempo_fila_seg = $4,
           tempo_tecnico_seg = $5,
           tempo_aguardando_solicitante_seg = $6,
           tempo_total_ativo_seg = $7
       WHERE id = $1`,
      [
        t.id,
        firstAssignAt ? firstAssignAt.toISOString() : null,
        tempoAteFirst,
        sumFila,
        sumTec,
        sumAguard,
        sumFila + sumTec + sumAguard,
      ]
    );
  }
}
