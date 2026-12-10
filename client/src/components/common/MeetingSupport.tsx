import React, { useEffect, useState } from 'react';
import { CalendarClock, AlertTriangle, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Ticket } from '../../types';

/**
 * Destaques das OS de "Suporte a reuniões" abertas pelo Sistema de Agendamento de Salas.
 * O horário previsto para o suporte (antecedência configurável) é independente do prazo de SLA.
 */

/** Minutos antes do horário previsto a partir dos quais a OS é sinalizada como "próxima". */
const JANELA_PROXIMA_MIN = 60;

const FINALIZADOS = ['resolvido', 'concluido', 'cancelado'];

export function isMeetingSupportTicket(t: Partial<Ticket> | null | undefined): boolean {
  return Boolean(t && t.reuniao_suporte_previsto_para);
}

function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const fmtData = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtHora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function duracao(min: number): string {
  const m = Math.abs(Math.round(min));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h < 24) return r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`;
  const d = Math.floor(h / 24);
  return `${d} dia${d > 1 ? 's' : ''}`;
}

type Tone = 'late' | 'soon' | 'scheduled' | 'done' | 'cancelled';

export function meetingSupportState(t: Partial<Ticket>, now: number): { tone: Tone; label: string } {
  if (t.status === 'cancelado') return { tone: 'cancelled', label: 'Suporte cancelado' };
  if (t.status && FINALIZADOS.includes(t.status)) return { tone: 'done', label: 'Suporte realizado' };
  const previsto = new Date(t.reuniao_suporte_previsto_para as string).getTime();
  const diffMin = (previsto - now) / 60000;
  if (diffMin < 0) return { tone: 'late', label: `Atrasado há ${duracao(diffMin)}` };
  if (diffMin <= JANELA_PROXIMA_MIN) return { tone: 'soon', label: `Faltam ${duracao(diffMin)}` };
  return { tone: 'scheduled', label: `Em ${duracao(diffMin)}` };
}

const toneClass: Record<Tone, string> = {
  late: 'bg-rose-100 text-rose-800 border-rose-300',
  soon: 'bg-amber-100 text-amber-800 border-amber-300',
  scheduled: 'bg-violet-100 text-violet-800 border-violet-200',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
};

const ToneIcon: React.FC<{ tone: Tone }> = ({ tone }) => {
  const cls = 'w-3 h-3 shrink-0';
  if (tone === 'late') return <AlertTriangle className={cls} />;
  if (tone === 'soon') return <Clock className={cls} />;
  if (tone === 'done') return <CheckCircle className={cls} />;
  if (tone === 'cancelled') return <XCircle className={cls} />;
  return <CalendarClock className={cls} />;
};

/** Faixa compacta para listas (fila de atendimento e Meus Atendimentos). */
export const MeetingSupportBadge: React.FC<{ ticket: Partial<Ticket> }> = ({ ticket }) => {
  const now = useNow();
  if (!isMeetingSupportTicket(ticket)) return null;
  const state = meetingSupportState(ticket, now);
  const inicio = ticket.reuniao_inicio;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-600 text-white font-bold">
        <CalendarClock className="w-3 h-3" />
        Reunião {inicio ? `${fmtData(inicio)} às ${fmtHora(inicio)}` : ''}
      </span>
      {ticket.reuniao_sala && <span className="text-violet-800 font-semibold">{ticket.reuniao_sala}</span>}
      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border font-bold ${toneClass[state.tone]}`}>
        <ToneIcon tone={state.tone} />
        Suporte até {fmtHora(ticket.reuniao_suporte_previsto_para as string)} · {state.label}
      </span>
      {ticket.reuniao_status_reserva === 'PENDENTE' && (
        <span className="px-1.5 py-0.5 rounded-md bg-yellow-100 text-yellow-800 border border-yellow-300 font-bold">Aguardando aprovação</span>
      )}
    </div>
  );
};

/** Classe de destaque da linha da fila para OS de suporte a reuniões. */
export function meetingRowClass(t: Partial<Ticket>, now = Date.now()): string {
  if (!isMeetingSupportTicket(t)) return '';
  const st = meetingSupportState(t, now);
  if (st.tone === 'late') return 'bg-rose-50/60 border-l-4 border-l-rose-500';
  if (st.tone === 'soon') return 'bg-amber-50/60 border-l-4 border-l-amber-500';
  if (st.tone === 'scheduled') return 'bg-violet-50/40 border-l-4 border-l-violet-500';
  return 'border-l-4 border-l-slate-300';
}

const statusReserva: Record<string, string> = {
  PENDENTE: 'Pendente de aprovação',
  APROVADA: 'Aprovada',
  REJEITADA: 'Reprovada',
  CANCELADA: 'Cancelada',
};

/** Card com as informações do agendamento na tela de detalhes do chamado. */
export const MeetingSupportCard: React.FC<{ ticket: Partial<Ticket> }> = ({ ticket }) => {
  const now = useNow();
  if (!isMeetingSupportTicket(ticket)) return null;
  const state = meetingSupportState(ticket, now);
  const item = (label: string, value?: React.ReactNode) => (
    <div>
      <span className="text-slate-400 block text-[10px]">{label}</span>
      <span className="font-semibold text-slate-700 whitespace-pre-line">{value || '—'}</span>
    </div>
  );
  return (
    <div className="bg-white rounded-3xl border-2 border-violet-200 shadow-sm p-5 space-y-3">
      <h3 className="text-xs font-bold text-violet-800 uppercase tracking-wider flex items-center gap-1.5">
        <CalendarClock className="w-4 h-4 text-violet-600" />
        <span>Reunião agendada</span>
      </h3>
      <div className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold ${toneClass[state.tone]}`}>
        <ToneIcon tone={state.tone} />
        <span>
          Suporte previsto até {fmtHora(ticket.reuniao_suporte_previsto_para as string)} de {fmtData(ticket.reuniao_suporte_previsto_para as string)} — {state.label}
        </span>
      </div>
      {ticket.reuniao_status_reserva === 'PENDENTE' && (
        <div className="px-2.5 py-2 rounded-xl bg-yellow-50 border border-yellow-300 text-yellow-800 text-xs font-semibold">
          A reunião ainda aguarda aprovação no Agendamento de Salas.
        </div>
      )}
      <div className="space-y-2 text-xs">
        {item('Data', ticket.reuniao_inicio ? fmtData(ticket.reuniao_inicio) : undefined)}
        {item('Horário', ticket.reuniao_inicio && ticket.reuniao_fim ? `${fmtHora(ticket.reuniao_inicio)} às ${fmtHora(ticket.reuniao_fim)}` : undefined)}
        {item('Sala', ticket.reuniao_sala)}
        {item('Responsável', ticket.reuniao_responsavel)}
        {item('Setor', ticket.reuniao_setor)}
        {item('Pauta', ticket.reuniao_pauta)}
        {item('Suporte solicitado', ticket.reuniao_suporte_descricao)}
        {item('Status da reserva', statusReserva[ticket.reuniao_status_reserva || ''] || ticket.reuniao_status_reserva)}
        {item('Antecedência do suporte', ticket.reuniao_antecedencia_minutos != null ? `${ticket.reuniao_antecedencia_minutos} min antes do início` : undefined)}
        {item('Origem', `Sistema de Agendamento de Salas (${ticket.reuniao_chave_origem || ''})`)}
      </div>
      <p className="text-[10px] text-slate-400">O horário previsto para o suporte não substitui o prazo de SLA do chamado.</p>
    </div>
  );
};
