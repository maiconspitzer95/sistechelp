import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CalendarDays, Clock, MapPin, User, FolderKanban, CheckCircle2, XCircle, Hourglass, ArrowLeft, ArrowRight,
  Loader2, AlertCircle, History,
} from 'lucide-react';
import { apiRequest } from '../../services/api';

/**
 * Reuniões para as quais o usuário foi convidado (portal do colaborador).
 * Usa somente os endpoints /api/dev/invites, que não dão acesso ao módulo de Desenvolvimento
 * nem ao projeto: o backend valida a permissão "reunioes_convidado" e o convite.
 */
export interface Invite {
  id: string; titulo: string; data: string; hora: string | null; hora_fim: string | null; local: string | null;
  pauta: string | null; observacoes_participantes: string | null; situacao: 'agendada' | 'realizada' | 'cancelada';
  projeto_titulo: string; protocolo: string; organizador: string | null;
  resposta: 'aguardando' | 'confirmado' | 'recusado'; respondido_em: string | null; justificativa: string | null;
  inicio: string; termino: string; pode_responder: boolean; em_andamento: boolean;
}

export const invitesApi = {
  list: (escopo: 'proximas' | 'todas' = 'proximas') => apiRequest<{ meetings: Invite[]; agora?: string }>(`/dev/invites?escopo=${escopo}`),
  get: (id: string) => apiRequest<{ meeting: Invite; historico: { resposta: string; justificativa: string | null; created_at: string }[] }>(`/dev/invites/${id}`),
  respond: (id: string, resposta: 'confirmado' | 'recusado', justificativa?: string) =>
    apiRequest(`/dev/invites/${id}/response`, { method: 'POST', body: JSON.stringify({ resposta, justificativa }) }),
};

// -----------------------------------------------------------------------------
// Formatação
// -----------------------------------------------------------------------------
const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const fmtMeetingDate = (d: string, long = false) => {
  const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
  const s = `${String(day).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  return long ? `${WEEKDAYS[new Date(y, m - 1, day).getDay()]}, ${s}` : s;
};
export const fmtMeetingTime = (m: Pick<Invite, 'hora' | 'hora_fim'>) =>
  !m.hora ? 'Horário a definir' : m.hora_fim ? `${m.hora} às ${m.hora_fim}` : `${m.hora}`;
const fmtDateTime = (v: string) => new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const RESPOSTA: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  aguardando: { label: 'Aguardando confirmação', cls: 'bg-amber-100 text-amber-800 border-amber-200', icon: <Hourglass className="w-3.5 h-3.5" /> },
  confirmado: { label: 'Confirmado', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  recusado: { label: 'Participação recusada', cls: 'bg-red-100 text-red-800 border-red-200', icon: <XCircle className="w-3.5 h-3.5" /> },
};
export const ResponseBadge: React.FC<{ value: string }> = ({ value }) => {
  const r = RESPOSTA[value] || RESPOSTA.aguardando;
  return <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${r.cls}`}>{r.icon}{r.label}</span>;
};

/** Contagem regressiva até o início (atualiza a cada 30 s). `offset` corrige diferença entre o relógio local e o do servidor. */
function useNow(offset = 0) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    setNow(Date.now() + offset);
    const t = setInterval(() => setNow(Date.now() + offset), 30000);
    return () => clearInterval(t);
  }, [offset]);
  return now;
}
export function countdown(m: Pick<Invite, 'inicio' | 'termino' | 'hora'>, now: number) {
  const start = new Date(m.inicio).getTime();
  if (now >= start) return now < new Date(m.termino).getTime() ? (m.hora ? 'Em andamento' : 'Hoje') : 'Encerrada';
  const min = Math.ceil((start - now) / 60000);
  if (!m.hora) {
    const days = Math.round((start - new Date(new Date(now).toDateString()).getTime()) / 86400000);
    return days <= 0 ? 'Hoje' : days === 1 ? 'Amanhã' : `Em ${days} dias`;
  }
  if (min < 60) return `Começa em ${min} min`;
  const h = Math.floor(min / 60), d = Math.floor(h / 24);
  if (d >= 1) return `Em ${d} dia${d > 1 ? 's' : ''}${h % 24 ? ` e ${h % 24}h` : ''}`;
  return `Em ${h}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;
}

// -----------------------------------------------------------------------------
// Confirmação de presença
// -----------------------------------------------------------------------------
export const RsvpButtons: React.FC<{ meeting: Invite; onDone: () => void; compact?: boolean }> = ({ meeting, onDone, compact }) => {
  const [refusing, setRefusing] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!meeting.pode_responder) return null;
  const send = async (resposta: 'confirmado' | 'recusado') => {
    setError('');
    if (resposta === 'recusado' && !motivo.trim()) { setError('Informe o motivo para não participar.'); return; }
    setBusy(true);
    try { await invitesApi.respond(meeting.id, resposta, resposta === 'recusado' ? motivo.trim() : undefined); setRefusing(false); setMotivo(''); onDone(); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  const btn = compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  return (
    <div className="space-y-2">
      {!refusing ? (
        <div className="flex flex-wrap gap-2">
          {meeting.resposta !== 'confirmado' && (
            <button type="button" disabled={busy} onClick={() => send('confirmado')}
              className={`${btn} inline-flex items-center gap-1.5 rounded-xl font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer`}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}Confirmar presença
            </button>)}
          {meeting.resposta !== 'recusado' && (
            <button type="button" disabled={busy} onClick={() => { setRefusing(true); setError(''); }}
              className={`${btn} inline-flex items-center gap-1.5 rounded-xl font-semibold bg-white text-red-700 border border-red-200 hover:bg-red-50 disabled:opacity-60 cursor-pointer`}>
              <XCircle className="w-4 h-4" />Não poderei participar
            </button>)}
          {meeting.resposta === 'recusado' && (
            <button type="button" disabled={busy} onClick={() => { setRefusing(true); setMotivo(meeting.justificativa || ''); }}
              className={`${btn} inline-flex items-center gap-1.5 rounded-xl font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer`}>
              Alterar motivo
            </button>)}
        </div>
      ) : (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); send('recusado'); }}>
          <label className="block text-xs font-bold text-slate-700">Motivo <span className="text-red-600">*</span>
            <textarea required autoFocus rows={compact ? 2 : 3} maxLength={1000} value={motivo} onChange={(e) => setMotivo(e.target.value)}
              placeholder="Informe por que não poderá participar"
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-normal text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className={`${btn} inline-flex items-center gap-1.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer`}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}Enviar resposta
            </button>
            <button type="button" onClick={() => { setRefusing(false); setError(''); }} className={`${btn} rounded-xl font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer`}>Cancelar</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{error}</p>}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Seção "Próximas reuniões" (página principal do colaborador)
// -----------------------------------------------------------------------------
/** Reuniões futuras (não canceladas, ainda não encerradas) para as quais o usuário foi convidado. */
export function useUpcomingInvites() {
  const [rows, setRows] = useState<Invite[] | null>(null);
  const [offset, setOffset] = useState(0);
  const load = useCallback(() => {
    invitesApi.list('proximas').then((r) => { setRows(r.meetings || []); if (r.agora) setOffset(new Date(r.agora).getTime() - Date.now()); }).catch(() => setRows([]));
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 5 * 60000); return () => clearInterval(t); }, [load]);
  const now = useNow(offset);
  // Some quando a reunião termina, mesmo sem recarregar a página
  const upcoming = (rows || []).filter((m) => m.situacao !== 'cancelada' && now < new Date(m.termino).getTime());
  return { loaded: rows !== null, upcoming, now, reload: load };
}

/** Card de uma reunião: data, horário, local, contagem regressiva, situação e confirmação de presença. */
export const MeetingCard: React.FC<{ m: Invite; now: number; onChange: () => void }> = ({ m, now, onChange }) => {
  const navigate = useNavigate();
  return (
    <article className={`sic-glass rounded-2xl p-5 flex flex-col gap-3 ${m.resposta === 'recusado' ? 'opacity-80' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-bold text-slate-800 text-sm leading-snug">{m.titulo}</h3>
          <p className="text-xs text-slate-500 mt-0.5 truncate" title={m.projeto_titulo}>{m.projeto_titulo}</p>
        </div>
        <span className="shrink-0 px-2 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold">{countdown(m, now)}</span>
      </div>
      <ul className="text-xs text-slate-600 space-y-1">
        <li className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5 text-slate-400" />{fmtMeetingDate(m.data, true)}</li>
        <li className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-slate-400" />{fmtMeetingTime(m)}</li>
        <li className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /><span className="truncate">{m.local || 'Local a definir'}</span></li>
      </ul>
      <div><ResponseBadge value={m.resposta} /></div>
      <div className="mt-auto pt-3 border-t border-white/60 space-y-2">
        <RsvpButtons meeting={m} onDone={onChange} compact />
        <button type="button" onClick={() => navigate(`/reunioes/${m.id}`)} className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer">
          Ver detalhes<ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
};

/** Resumo para o card "Minhas Reuniões" do portal. */
export function summarizeInvites(upcoming: Invite[], now: number) {
  const sorted = [...upcoming].sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime());
  const next = sorted[0];
  return {
    total: sorted.length,
    aguardando: sorted.filter((m) => m.resposta === 'aguardando').length,
    next,
    nextLabel: next ? `${fmtMeetingDate(next.data)} · ${fmtMeetingTime(next)}` : '',
    countdown: next ? countdown(next, now) : '',
  };
}

// -----------------------------------------------------------------------------
// Página de detalhes do convite (/reunioes/:id)
// -----------------------------------------------------------------------------
const card = 'bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8';
const HIST: Record<string, string> = { confirmado: 'Confirmou presença', recusado: 'Informou que não poderá participar', reiniciada: 'Resposta reiniciada' };

export const MeetingInvitePage: React.FC = () => {
  const { id } = useParams();
  const [data, setData] = useState<Awaited<ReturnType<typeof invitesApi.get>> | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { if (id) invitesApi.get(id).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { setData(null); setError(''); load(); }, [load]);
  const now = useNow();
  if (error) return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Link to="/reunioes" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"><ArrowLeft className="w-4 h-4" />Minhas reuniões</Link>
      <div className={card}><p className="text-sm text-slate-700 flex items-center gap-2"><AlertCircle className="w-5 h-5 text-amber-500" />{error}</p></div>
    </div>
  );
  if (!data) return <div className={card}><Loader2 className="w-5 h-5 animate-spin text-blue-600" /></div>;
  const m = data.meeting;
  const info: [React.ReactNode, string, string][] = [
    [<FolderKanban className="w-4 h-4" />, 'Projeto', `${m.projeto_titulo} · ${m.protocolo}`],
    [<CalendarDays className="w-4 h-4" />, 'Data', fmtMeetingDate(m.data, true)],
    [<Clock className="w-4 h-4" />, 'Horário', m.hora ? `Início ${m.hora}${m.hora_fim ? ` · término previsto ${m.hora_fim}` : ''}` : 'A definir'],
    [<MapPin className="w-4 h-4" />, 'Local', m.local || 'A definir'],
    [<User className="w-4 h-4" />, 'Organizador', m.organizador || '—'],
  ];
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link to="/reunioes" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"><ArrowLeft className="w-4 h-4" />Minhas reuniões</Link>
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">Convite para reunião</p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 mt-1">{m.titulo}</h1>
          </div>
          {m.situacao === 'agendada'
            ? <span className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold">{countdown(m, now)}</span>
            : <span className={`px-3 py-1 rounded-lg text-xs font-bold ${m.situacao === 'cancelada' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>{m.situacao === 'cancelada' ? 'Reunião cancelada' : 'Reunião realizada'}</span>}
        </div>
        <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {info.map(([icon, k, v]) => (
            <div key={k} className="flex gap-2.5"><span className="text-slate-400 mt-0.5">{icon}</span><div><dt className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{k}</dt><dd className="text-sm text-slate-800">{v}</dd></div></div>
          ))}
        </dl>
        {m.pauta && <div className="mt-5"><h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Pauta</h2><p className="text-sm text-slate-800 whitespace-pre-wrap">{m.pauta}</p></div>}
        {m.observacoes_participantes && <div className="mt-5 rounded-2xl bg-blue-50 border border-blue-100 p-4"><h2 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-1">Observações aos participantes</h2><p className="text-sm text-slate-800 whitespace-pre-wrap">{m.observacoes_participantes}</p></div>}
      </div>

      <div className={card}>
        <h2 className="text-sm font-bold text-slate-800 mb-3">Sua confirmação de presença</h2>
        <div className="flex flex-wrap items-center gap-3">
          <ResponseBadge value={m.resposta} />
          {m.respondido_em && <span className="text-xs text-slate-500">Respondido em {fmtDateTime(m.respondido_em)}</span>}
        </div>
        {m.resposta === 'recusado' && m.justificativa && <p className="text-sm text-slate-700 mt-2"><b>Motivo:</b> {m.justificativa}</p>}
        <div className="mt-4">
          {m.pode_responder
            ? <><RsvpButtons meeting={m} onDone={load} />{m.resposta !== 'aguardando' && <p className="text-xs text-slate-500 mt-2">Você pode alterar sua resposta até o início da reunião.</p>}</>
            : <p className="text-xs text-slate-500">{m.situacao === 'cancelada' ? 'A reunião foi cancelada.' : 'A reunião já começou ou foi realizada; a resposta não pode mais ser alterada.'}</p>}
        </div>
        {data.historico.length > 0 && (
          <details className="mt-5">
            <summary className="text-xs font-semibold text-slate-600 cursor-pointer inline-flex items-center gap-1"><History className="w-3.5 h-3.5" />Histórico de respostas ({data.historico.length})</summary>
            <ul className="mt-2 space-y-1.5">
              {data.historico.map((h, i) => (
                <li key={i} className="text-xs text-slate-600 border-l-2 border-slate-200 pl-2">
                  <b>{fmtDateTime(h.created_at)}</b> — {HIST[h.resposta] || h.resposta}{h.justificativa ? `: ${h.justificativa}` : ''}
                </li>))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
};

// -----------------------------------------------------------------------------
// Lista "Minhas reuniões" (/reunioes) — destino também das notificações antigas
// -----------------------------------------------------------------------------
export const MyMeetingsPage: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Invite[] | null>(null);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0);
  const load = useCallback(() => {
    invitesApi.list('todas').then((r) => { setRows(r.meetings); if (r.agora) setOffset(new Date(r.agora).getTime() - Date.now()); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);
  const now = useNow(offset);
  const upcoming = (rows || []).filter((m) => m.situacao === 'agendada' && now < new Date(m.termino).getTime())
    .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime());
  const past = (rows || []).filter((m) => !upcoming.includes(m));
  const Row: React.FC<{ m: Invite }> = ({ m }) => (
    <button type="button" onClick={() => navigate(`/reunioes/${m.id}`)} className="w-full text-left px-5 py-4 hover:bg-white/50 transition flex flex-wrap items-center gap-3 cursor-pointer">
      <div className="flex-1 min-w-[200px]">
        <p className="text-sm font-bold text-slate-800">{m.titulo}</p>
        <p className="text-xs text-slate-500">{m.projeto_titulo} · {fmtMeetingDate(m.data)} · {fmtMeetingTime(m)}{m.local ? ` · ${m.local}` : ''}</p>
      </div>
      {m.situacao === 'cancelada' ? <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">Cancelada</span> : <ResponseBadge value={m.resposta} />}
      <ArrowRight className="w-4 h-4 text-slate-400" />
    </button>
  );
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => navigate('/collaborator')} title="Voltar ao Portal Principal"
          className="inline-flex items-center space-x-1.5 p-2 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:text-blue-700 rounded-xl transition text-slate-600 text-xs font-semibold shadow-2xs cursor-pointer shrink-0">
          <ArrowLeft className="w-4 h-4" /><span>Portal Principal</span>
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 flex items-center gap-2"><CalendarDays className="w-5 h-5 text-blue-600" />Minhas Reuniões</h1>
          <p className="text-sm text-slate-500">Reuniões para as quais você foi convidado</p>
        </div>
      </div>
      {error && <div className={card}><p className="text-sm text-slate-700 flex items-center gap-2"><AlertCircle className="w-5 h-5 text-amber-500" />{error}</p></div>}
      {!rows && !error && <div className={card}><Loader2 className="w-5 h-5 animate-spin text-blue-600" /></div>}
      {rows && (
        <>
          <section aria-labelledby="proximas-reunioes">
            <h2 id="proximas-reunioes" className="text-sm font-bold text-slate-800 mb-3">Próximas</h2>
            {upcoming.length
              ? <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{upcoming.map((m) => <MeetingCard key={m.id} m={m} now={now} onChange={load} />)}</div>
              : <p className="sic-glass rounded-2xl px-5 py-6 text-sm text-slate-500">Nenhuma reunião futura.</p>}
          </section>
          {past.length > 0 && (
            <section className="sic-glass rounded-2xl overflow-hidden">
              <h2 className="px-5 py-3 text-sm font-bold text-slate-800 border-b border-white/60">Anteriores e canceladas</h2>
              <div className="divide-y divide-white/60">{past.map((m) => <Row key={m.id} m={m} />)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
