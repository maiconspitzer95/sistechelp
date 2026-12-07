import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Code2, Send, Paperclip, ArrowLeft, Loader2, AlertCircle, CheckCircle2, FileText } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { dev, ETAPAS, ETAPA, SITUACAO, fmtDate, fmtDateTime, etapaIdx } from './devShared';

// Telas do portal do colaborador seguem o visual claro do portal (não o painel escuro da equipe).
const card = 'bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8';
const lbl = 'block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1';
const inp = 'w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40';
const TYPE_HELP: Record<string, string> = {
  novo_software: 'Criar um sistema ou aplicação que ainda não existe.',
  melhoria_software: 'Alterar ou ampliar um sistema que já é utilizado.',
  automacao_processos: 'Automatizar uma rotina manual ou repetitiva.',
  integracao_sistemas: 'Fazer dois ou mais sistemas trocarem informações.',
};
const statusLabel = (r: any) => (r.situacao !== 'ativo' ? SITUACAO[r.situacao] : ETAPA[r.etapa]);
const statusColor = (r: any) => (r.etapa === 'entregue' ? 'bg-emerald-100 text-emerald-700' : ['reprovado', 'cancelado'].includes(r.situacao) ? 'bg-red-100 text-red-700' : r.situacao !== 'ativo' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700');

/** Formulário "Novo Software": cria uma solicitação de desenvolvimento (não é chamado e não conta em SLA). */
export const DevRequestForm: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [meta, setMeta] = useState<any>(null);
  const [sectors, setSectors] = useState<{ id: string; nome: string }[]>([]);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState('');
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [f, setF] = useState<Record<string, string>>({ tipo: 'novo_software', titulo: '', descricao: '', processo_atual: '', problemas: '', funcionalidades: '', beneficios: '', sistema_id: '', setor_solicitante_id: user?.setor_id || '' });
  useEffect(() => {
    dev.get('/requests/meta').then(setMeta).catch((e) => setUnavailable(e.message));
    api.getSectors().then((r: any) => setSectors(r.sectors || [])).catch(() => undefined);
  }, []);
  useEffect(() => { if (user?.setor_id) setF((x) => ({ ...x, setor_solicitante_id: x.setor_solicitante_id || user.setor_id || '' })); }, [user]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  if (unavailable) return <div className={card}><p className="text-sm text-slate-600 flex gap-2"><AlertCircle className="w-4 h-4 text-amber-500" />{unavailable}</p></div>;
  if (!meta) return <div className={card}><Loader2 className="w-5 h-5 animate-spin text-blue-600" /></div>;
  const needsSystem = ['melhoria_software', 'integracao_sistemas'].includes(f.tipo);
  return (
    <form className={`${card} space-y-5`} onSubmit={async (e) => {
      e.preventDefault(); setError('');
      if (!f.setor_solicitante_id) return setError('Selecione o setor solicitante.');
      setBusy(true);
      try { const r = await dev.upload('/requests', f, files); navigate(`/collaborator/dev-requests/${r.id}?nova=1`); } catch (err: any) { setError(err.message); } finally { setBusy(false); }
    }}>
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2"><Code2 className="w-5 h-5 text-blue-600" />Solicitação de desenvolvimento</h2>
        <p className="text-xs text-slate-500 mt-1">Sua solicitação será analisada pela equipe de Desenvolvimento da T.I. Ela não é um chamado de suporte e você poderá acompanhá-la em “Minhas Solicitações de Desenvolvimento”.</p>
      </div>
      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}
      <div>
        <span className={lbl}>Tipo de solicitação *</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{meta.types.map((t: any) => (
          <label key={t.codigo} className={`p-3 rounded-xl border cursor-pointer text-sm ${f.tipo === t.codigo ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
            <input type="radio" name="tipo" className="mr-2" checked={f.tipo === t.codigo} onChange={() => setF({ ...f, tipo: t.codigo })} /><b>{t.nome}</b>
            <span className="block text-xs text-slate-500 mt-1">{TYPE_HELP[t.codigo]}</span></label>))}</div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className={lbl}>Setor solicitante *</label><select className={inp} required value={f.setor_solicitante_id} onChange={set('setor_solicitante_id')}><option value="">Selecione…</option>{sectors.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></div>
        <div><label className={lbl}>Sistema relacionado{needsSystem ? '' : ' (opcional)'}</label><select className={inp} value={f.sistema_id} onChange={set('sistema_id')}><option value="">Não sei / não se aplica</option>{meta.systems.map((s: any) => <option key={s.id} value={s.id}>{s.nome}{s.sigla ? ` (${s.sigla})` : ''}</option>)}</select></div>
      </div>
      <div><label className={lbl}>Título *</label><input className={inp} required maxLength={255} value={f.titulo} onChange={set('titulo')} placeholder="Resumo da necessidade" /></div>
      <div><label className={lbl}>Descreva a necessidade *</label><textarea className={inp} required rows={4} value={f.descricao} onChange={set('descricao')} /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className={lbl}>Como o processo é feito hoje?</label><textarea className={inp} rows={3} value={f.processo_atual} onChange={set('processo_atual')} /></div>
        <div><label className={lbl}>Quais problemas isso causa?</label><textarea className={inp} rows={3} value={f.problemas} onChange={set('problemas')} /></div>
        <div><label className={lbl}>O que o sistema deveria fazer?</label><textarea className={inp} rows={3} value={f.funcionalidades} onChange={set('funcionalidades')} /></div>
        <div><label className={lbl}>Benefícios esperados</label><textarea className={inp} rows={3} value={f.beneficios} onChange={set('beneficios')} /></div>
      </div>
      <div><label className={lbl}><Paperclip className="inline w-3 h-3" /> Anexos (opcional)</label>
        <input type="file" multiple className="text-sm" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.odt,.ods,.png,.jpg,.jpeg,.webp,.gif,.txt"
          onChange={(e) => setFiles([...files, ...Array.from(e.target.files || [])].slice(0, 10))} />
        {files.length > 0 && <div className="flex flex-wrap gap-1 mt-2">{files.map((x, i) => <span key={i} className="text-xs bg-slate-100 rounded-lg px-2 py-1">{x.name} <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>×</button></span>)}</div>}
        <p className="text-[11px] text-slate-400 mt-1">Modelos de planilhas, formulários em papel ou prints ajudam a equipe a entender a necessidade. Não anexe senhas.</p></div>
      <div className="flex justify-end"><button disabled={busy} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Enviar solicitação</button></div>
    </form>
  );
};

export const MyDevRequestsPage: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { dev.get('/requests/mine').then((r) => setRows(r.requests)).catch((e) => setError(e.message)); }, []);
  return (
    <div className="max-w-5xl mx-auto space-y-4 p-1">
      <div className={`${card} flex flex-wrap items-center justify-between gap-2`}>
        <div><button className="text-xs font-semibold text-blue-700 flex items-center gap-1 mb-1" onClick={() => navigate('/collaborator')}><ArrowLeft className="w-3.5 h-3.5" />Voltar ao Portal Principal</button>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Code2 className="w-6 h-6 text-purple-600" />Minhas Solicitações de Desenvolvimento</h1>
          <p className="text-xs text-slate-500">Pedidos de novos sistemas, melhorias, automações e integrações. Não são chamados de suporte.</p></div>
        <button className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold" onClick={() => navigate('/tickets/new?cat=novo-programa')}>Nova solicitação</button>
      </div>
      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">{error}</div>}
      <div className={card}>
        {!rows ? <Loader2 className="w-5 h-5 animate-spin text-blue-600" /> : rows.length === 0 ? <p className="text-sm text-slate-500">Você ainda não possui solicitações de desenvolvimento.</p> : (
          <div className="divide-y divide-slate-100">{rows.map((r) => (
            <button key={r.id} className="w-full text-left py-3 flex flex-wrap items-center gap-3 hover:bg-slate-50 rounded-xl px-2" onClick={() => navigate(`/collaborator/dev-requests/${r.id}`)}>
              <span className="font-mono text-xs text-slate-500">{r.protocolo}</span>
              <span className="flex-1 min-w-[200px]"><b className="text-sm text-slate-800">{r.titulo}</b><span className="block text-xs text-slate-500">{r.tipo_nome} · aberta em {fmtDate(r.created_at)}{r.chamado_protocolo ? ` · chamado ${r.chamado_protocolo}` : ''}</span></span>
              <span className={`text-xs font-bold px-2 py-1 rounded-lg ${statusColor(r)}`}>{statusLabel(r)}</span>
              <span className="text-xs text-slate-500">{r.responsavel_nome ? `Responsável: ${r.responsavel_nome}` : 'Aguardando análise'}</span>
            </button>))}</div>
        )}
      </div>
    </div>
  );
};

export const DevRequestDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const isNew = new URLSearchParams(window.location.search).get('nova') === '1';
  const load = useCallback(() => { dev.get(`/requests/${id}`).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { load(); }, [load]);
  if (error && !data) return <div className="max-w-4xl mx-auto"><div className={card}><p className="text-sm text-red-600">{error}</p></div></div>;
  if (!data) return <div className="max-w-4xl mx-auto"><div className={card}><Loader2 className="w-5 h-5 animate-spin text-blue-600" /></div></div>;
  const r = data.request;
  const closed = ['reprovado', 'cancelado'].includes(r.situacao);
  return (
    <div className="max-w-4xl mx-auto space-y-4 p-1">
      <button className="text-xs font-semibold text-blue-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-1" onClick={() => navigate('/collaborator/dev-requests')}><ArrowLeft className="w-4 h-4" />Minhas solicitações</button>
      {isNew && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />Solicitação {r.protocolo} registrada. A equipe de Desenvolvimento foi notificada.</div>}
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><span className="font-mono text-xs text-slate-500">{r.protocolo}{r.chamado_protocolo ? ` · originada do chamado ${r.chamado_protocolo}` : ''}</span><h1 className="text-lg font-bold text-slate-800">{r.titulo}</h1>
            <p className="text-xs text-slate-500">{r.tipo_nome} · {r.setor_nome || '—'} · aberta em {fmtDateTime(r.created_at)}</p></div>
          <span className={`text-xs font-bold px-2 py-1 rounded-lg ${statusColor(r)}`}>{statusLabel(r)}</span>
        </div>
        {!closed && <div className="flex flex-wrap gap-1 mt-4">{ETAPAS.map(([k, v]) => (
          <span key={k} className={`text-[11px] px-2 py-1 rounded-lg ${k === r.etapa ? 'bg-blue-600 text-white font-bold' : etapaIdx(k) < etapaIdx(r.etapa) ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-400'}`}>{v}</span>))}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-sm">
          <div><span className={lbl}>Responsável</span>{r.responsavel_nome || 'Aguardando análise'}</div>
          <div><span className={lbl}>Previsão de entrega</span>{fmtDate(r.previsao_entrega)}</div>
          <div><span className={lbl}>Sistema</span>{r.sistema_nome || '—'}</div>
        </div>
        {[['Necessidade', r.descricao], ['Processo atual', r.processo_atual], ['Problemas', r.problemas], ['Funcionalidades desejadas', r.funcionalidades], ['Benefícios esperados', r.beneficios]].filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="mt-4"><span className={lbl}>{k}</span><p className="text-sm text-slate-700 whitespace-pre-wrap">{v}</p></div>))}
        {data.attachments.length > 0 && <div className="mt-4"><span className={lbl}>Anexos</span><div className="flex flex-wrap gap-2">{data.attachments.map((a: any) => <a key={a.id} href={dev.fileUrl(a.id)} target="_blank" rel="noreferrer" className="text-xs bg-slate-100 rounded-lg px-2 py-1 flex items-center gap-1"><FileText className="w-3 h-3" />{a.nome_original}</a>)}</div></div>}
      </div>
      <div className={card}>
        <h2 className="text-sm font-bold text-slate-800 mb-3">Andamento</h2>
        <ol className="space-y-2">{data.timeline.map((h: any, i: number) => <li key={i} className="text-sm border-l-2 border-blue-200 pl-3"><span className="text-xs text-slate-400">{fmtDateTime(h.created_at)}</span><p className="text-slate-700">{h.descricao}</p>{h.justificativa && <p className="text-xs text-slate-500">Motivo: {h.justificativa}</p>}</li>)}</ol>
      </div>
      <div className={card}>
        <h2 className="text-sm font-bold text-slate-800 mb-3">Conversa com a equipe</h2>
        <div className="space-y-2 max-h-96 overflow-auto">{data.messages.map((m: any) => <div key={m.id} className="bg-slate-50 rounded-xl p-3"><span className="text-xs text-slate-500"><b>{m.autor_nome}</b> · {fmtDateTime(m.created_at)}</span><p className="text-sm text-slate-700 whitespace-pre-wrap">{m.conteudo}</p></div>)}
          {!data.messages.length && <p className="text-sm text-slate-500">Nenhuma mensagem ainda.</p>}</div>
        {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
        {!closed && r.etapa !== 'entregue' && <form className="mt-3 space-y-2" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setError('');
          try { await dev.upload(`/requests/${r.id}/messages`, { conteudo: msg }, files); setMsg(''); setFiles([]); load(); } catch (err: any) { setError(err.message); } finally { setBusy(false); }
        }}>
          <textarea className={inp} rows={3} required value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Responda à equipe ou envie informações complementares" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input type="file" multiple className="text-xs" onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 10))} />
            <button disabled={busy} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold flex items-center gap-2"><Send className="w-4 h-4" />Enviar</button>
          </div>
        </form>}
      </div>
    </div>
  );
};
