import React, { useEffect, useState } from 'react';
import { X, Loader2, ShieldAlert, Eye } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { isConsultaOnly } from './useDevAccess';
export { isConsultaOnly };
import './dev.css';

// -----------------------------------------------------------------------------
// API
// -----------------------------------------------------------------------------
const BASE = (import.meta.env.VITE_API_URL || '/api') + '/dev';
const token = () => localStorage.getItem('sistech_token') || '';
export const dev = {
  get: <T = any,>(url: string) => apiRequest<T>('/dev' + url),
  post: <T = any,>(url: string, body?: any) => apiRequest<T>('/dev' + url, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: <T = any,>(url: string, body?: any) => apiRequest<T>('/dev' + url, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: <T = any,>(url: string, body?: any) => apiRequest<T>('/dev' + url, { method: 'DELETE', body: JSON.stringify(body ?? {}) }),
  /** Envio multipart: dados em JSON + arquivos no campo "anexos". */
  upload: async <T = any,>(url: string, data: any, files: File[] = []): Promise<T> => {
    const fd = new FormData();
    fd.append('dados', JSON.stringify(data ?? {}));
    for (const f of files) fd.append('anexos', f);
    const res = await fetch(BASE + url, { method: 'POST', headers: { Authorization: 'Bearer ' + token() }, body: fd });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'Erro ao enviar dados');
    return json;
  },
  download: async (url: string, filename: string) => {
    const res = await fetch(BASE + url, { headers: { Authorization: 'Bearer ' + token() } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Falha no download');
    const blob = URL.createObjectURL(await res.blob());
    const a = document.createElement('a'); a.href = blob; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(blob), 1500);
  },
  fileUrl: (id: string, download = false) => `${BASE}/attachments/${id}/${download ? 'download' : 'preview'}?token=${encodeURIComponent(token())}`,
};

// -----------------------------------------------------------------------------
// Rótulos
// -----------------------------------------------------------------------------
export const ETAPAS: [string, string][] = [
  ['solicitacao_recebida', 'Solicitação recebida'], ['analise_inicial', 'Análise inicial'], ['levantamento_requisitos', 'Levantamento de requisitos'],
  ['analise_viabilidade', 'Análise de viabilidade'], ['aguardando_aprovacao', 'Aguardando aprovação'], ['backlog', 'Backlog'],
  ['em_desenvolvimento', 'Em desenvolvimento'], ['testes_homologacao', 'Testes e homologação'], ['implantacao', 'Implantação'], ['entregue', 'Entregue'],
];
export const ETAPA: Record<string, string> = Object.fromEntries(ETAPAS);
export const etapaIdx = (e: string) => ETAPAS.findIndex(([k]) => k === e);
export const SITUACAO: Record<string, string> = { ativo: 'Ativo', aguardando_informacoes: 'Aguardando informações', suspenso: 'Suspenso', reprovado: 'Reprovado', cancelado: 'Cancelado' };
export const PRIORIDADE: Record<string, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta', critica: 'Crítica' };
export const REQ_STATUS: Record<string, string> = { em_levantamento: 'Em levantamento', em_analise: 'Em análise', validado: 'Validado', em_desenvolvimento: 'Em desenvolvimento', implementado: 'Implementado', reprovado: 'Reprovado' };
export const TASK_STATUS: Record<string, string> = { pendente: 'Pendente', em_andamento: 'Em andamento', bloqueada: 'Bloqueada', em_revisao: 'Em revisão', concluida: 'Concluída' };
export const SIS_SITUACAO: Record<string, string> = { em_planejamento: 'Em planejamento', em_desenvolvimento: 'Em desenvolvimento', em_homologacao: 'Em homologação', em_producao: 'Em produção', em_manutencao: 'Em manutenção', descontinuado: 'Descontinuado' };
export const HOMOLOG: Record<string, string> = { pendente: 'Pendente', aprovada: 'Aprovada', aprovada_ressalvas: 'Aprovada com ressalvas', reprovada: 'Reprovada', nao_aplicavel: 'Não aplicável' };
export const PAPEL: Record<string, string> = { desenvolvedor: 'Desenvolvedor participante', homologacao: 'Responsável pela homologação', representante: 'Representante do setor' };

// -----------------------------------------------------------------------------
// Formatação
// -----------------------------------------------------------------------------
export const fmtDate = (v?: string | null) => {
  if (!v) return '—';
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.split('-').reverse().join('/');
  const d = new Date(s); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
};
export const fmtDateTime = (v?: string | null) => (v ? new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
export const fmtMinutes = (m?: number | null) => { const n = Number(m || 0); return `${Math.floor(n / 60)}h${String(n % 60).padStart(2, '0')}`; };
export const fmtDuration = (s?: number | null) => {
  if (s == null) return 'Não registrado';
  const n = Math.max(0, Math.round(Number(s)));
  const d = Math.floor(n / 86400), h = Math.floor((n % 86400) / 3600), m = Math.floor((n % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m}min`;
};
export const daysSince = (v?: string | null) => (v ? Math.max(0, Math.floor((Date.now() - new Date(v).getTime()) / 86400000)) : null);
export const today = () => new Date().toLocaleDateString('sv-SE');

// -----------------------------------------------------------------------------
// Metadados (opções, usuários elegíveis, permissões) com cache simples
// -----------------------------------------------------------------------------
export interface DevMeta {
  permissions: Record<string, boolean>;
  options: { grupo: string; codigo: string; nome: string; ativo: boolean }[];
  sectors: { id: string; nome: string }[];
  systems: { id: string; nome: string; sigla?: string; situacao: string }[];
  users: { id: string; nome: string; login?: string; setor?: string }[];
  eligible: { id: string; nome: string; login?: string; perfil?: string }[];
  matrix: any;
}
let metaCache: { at: number; data: DevMeta } | null = null;
export function invalidateMeta() { metaCache = null; }
export function useDevMeta() {
  const [meta, setMeta] = useState<DevMeta | null>(metaCache && Date.now() - metaCache.at < 60000 ? metaCache.data : null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (meta) return;
    dev.get<DevMeta>('/meta').then((m) => { metaCache = { at: Date.now(), data: m }; setMeta(m); }).catch((e) => setError(e.message));
  }, []);
  const opts = (grupo: string, includeInactive = false) => (meta?.options || []).filter((o) => o.grupo === grupo && (includeInactive || o.ativo));
  const optName = (grupo: string, codigo?: string | null) => (meta?.options || []).find((o) => o.grupo === grupo && o.codigo === codigo)?.nome || codigo || '—';
  const can = (p: string) => Boolean(meta?.permissions?.[p]);
  return { meta, error, opts, optName, can };
}

// -----------------------------------------------------------------------------
// Componentes visuais
// -----------------------------------------------------------------------------
export const PageHead: React.FC<{ icon: React.ReactNode; title: string; subtitle?: string; children?: React.ReactNode }> = ({ icon, title, subtitle, children }) => (
  <>
    <div className="dev-head">
      <div><h1>{icon}{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {children && <div className="dev-actions">{children}</div>}
    </div>
    <ConsultaBanner />
  </>
);
export const Loading = () => <div className="dev-empty"><Loader2 className="inline w-5 h-5 animate-spin mr-2" />Carregando…</div>;
export const Denied: React.FC<{ message?: string }> = ({ message }) => (
  <div className="dev dev-panel" style={{ textAlign: 'center' }}>
    <ShieldAlert className="w-10 h-10 mx-auto text-amber-300 mb-2" />
    <h2 style={{ justifyContent: 'center' }}>Acesso restrito</h2>
    <p className="dev-muted">{message || 'Você não possui autorização para acessar esta área do módulo de Desenvolvimento.'}</p>
  </div>
);
export const ErrorBox: React.FC<{ error?: string }> = ({ error }) => (error ? <div className="dev-error" role="alert">{error}</div> : null);

export const PriorityBadge: React.FC<{ value: string; manual?: boolean }> = ({ value, manual }) => (
  <span className={`dev-badge b-${value}`} title={manual ? 'Prioridade definida manualmente' : undefined}>{PRIORIDADE[value] || value}{manual ? ' ✎' : ''}</span>
);
export const StageBadge: React.FC<{ etapa: string; situacao?: string }> = ({ etapa, situacao }) => (
  <span className="inline-flex flex-wrap gap-1">
    <span className={`dev-badge ${etapa === 'entregue' ? 'b-entregue' : 'b-etapa'}`}>{ETAPA[etapa] || etapa}</span>
    {situacao && situacao !== 'ativo' && <span className={`dev-badge b-sit-${situacao}`}>{SITUACAO[situacao]}</span>}
  </span>
);
export const Progress: React.FC<{ value: number | string }> = ({ value }) => {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return <div title={`${v.toFixed(0)}%`} className="flex items-center gap-2"><div className="dev-progress flex-1"><div style={{ width: v + '%' }} /></div><span className="dev-small">{v.toFixed(0)}%</span></div>;
};

export const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="dev dev-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dev-panel" style={wide ? { width: 'min(1100px, 100%)' } : undefined}>
        <header><h2>{title}</h2><button className="dev-btn sec sm" onClick={onClose} aria-label="Fechar"><X className="w-4 h-4" /></button></header>
        {children}
      </div>
    </div>
  );
};

export const Bars: React.FC<{ title: string; rows: { nome: string; quantidade?: number; valor?: number; label?: string }[]; variant?: string; empty?: string }> = ({ title, rows, variant, empty }) => {
  const val = (r: any) => Number(r.valor ?? r.quantidade ?? 0);
  const max = Math.max(1, ...rows.map(val));
  return (
    <section className="dev-panel">
      <h2>{title}</h2>
      <div className="dev-bars">
        {rows.map((r, i) => (
          <div className="dev-bar-row" key={i}>
            <small><span>{r.nome}</span><b>{r.label ?? val(r)}</b></small>
            <div className={`dev-bar ${variant || ''}`} style={{ width: Math.max(1, (val(r) / max) * 100) + '%' }} />
          </div>
        ))}
        {!rows.length && <p className="dev-empty">{empty || 'Sem dados registrados.'}</p>}
      </div>
    </section>
  );
};

type PickUser = { id: string; nome: string; login?: string; perfil?: string };
export const UserSelect: React.FC<{ value: string; onChange: (v: string) => void; users: PickUser[]; placeholder?: string; required?: boolean; label?: string; searchable?: boolean }> =
  ({ value, onChange, users, placeholder = 'Selecione', required, label, searchable }) => {
    const [q, setQ] = useState('');
    const norm = (t?: string) => (t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const term = norm(q.trim());
    const shown = term ? users.filter((u) => u.id === value || norm(u.nome).includes(term) || norm(u.login).includes(term)) : users;
    return (
      <label>{label}
        {searchable && <input placeholder="Pesquisar por nome ou login…" value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Pesquisar ${label || 'usuário'}`} />}
        <select value={value || ''} required={required} onChange={(e) => onChange(e.target.value)}>
          <option value="">{searchable && term ? `${shown.length} resultado(s)` : placeholder}</option>
          {shown.map((u) => <option key={u.id} value={u.id}>{u.nome}{u.login ? ` (${u.login})` : ''}{u.perfil ? ` — ${u.perfil}` : ''}</option>)}
        </select>
      </label>
    );
  };

export const ConsultaBanner: React.FC = () => {
  const { meta } = useDevMeta();
  if (!isConsultaOnly(meta?.permissions)) return null;
  return (
    <div className="dev-hint" role="note" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 12px', padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(148,163,184,.35)', background: 'rgba(148,163,184,.08)' }}>
      <Eye className="w-3.5 h-3.5" /> <span><b>Modo de visualização</b> — Você possui acesso somente para acompanhar o andamento dos projetos.</span>
    </div>
  );
};

/** Seleção múltipla com busca (participantes, setores). */
export const MultiPick: React.FC<{ label: string; items: { id: string; nome: string }[]; value: string[]; onChange: (v: string[]) => void; hint?: string }> = ({ label, items, value, onChange, hint }) => {
  const [q, setQ] = useState('');
  const filtered = items.filter((i) => value.includes(i.id) || i.nome.toLowerCase().includes(q.toLowerCase())).slice(0, 200);
  return (
    <div>
      <label>{label}<input placeholder="Pesquisar…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="mt-1 flex flex-wrap gap-1">{value.map((v) => { const it = items.find((i) => i.id === v); return it ? <span key={v} className="dev-badge b-media">{it.nome}<button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remover ${it.nome}`}>×</button></span> : null; })}</div>
      {q && <div className="dev-table" style={{ maxHeight: 160, marginTop: 4 }}>{filtered.filter((i) => !value.includes(i.id)).map((i) => (
        <div key={i.id} className="dev-link" style={{ padding: '5px 8px', fontWeight: 400 }} onClick={() => { onChange([...value, i.id]); setQ(''); }}>{i.nome}</div>
      ))}</div>}
      {hint && <p className="dev-hint">{hint}</p>}
    </div>
  );
};

export const FileInput: React.FC<{ files: File[]; onChange: (f: File[]) => void; label?: string }> = ({ files, onChange, label = 'Anexos' }) => (
  <label>{label}
    <input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.odt,.ods,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.drawio,.vsdx,.vsd,.xml,.json,.zip"
      onChange={(e) => onChange([...files, ...Array.from(e.target.files || [])].slice(0, 10))} />
    <span className="dev-hint">Até 10 arquivos de 20 MB: PDF, Word, Excel, PowerPoint, imagens, diagramas e texto.</span>
    {files.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{files.map((f, i) => <span key={i} className="dev-badge b-baixa">{f.name}<button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))}>×</button></span>)}</div>}
  </label>
);

// -----------------------------------------------------------------------------
// Ações sobre projetos: transição de etapa e atribuição
// -----------------------------------------------------------------------------
export interface TransitionRequest { project: any; acao: string; etapa?: string }
const ACAO_TITULO: Record<string, string> = {
  mover: 'Alterar etapa', aprovar: 'Aprovar projeto', reprovar: 'Reprovar projeto', aguardar_info: 'Aguardar informações do solicitante',
  suspender: 'Suspender projeto', retomar: 'Retomar projeto', cancelar: 'Cancelar projeto', reativar: 'Reativar projeto', entregar: 'Confirmar entrega',
};
/** Ações que exigem justificativa (o backend também valida). */
export function needsJustification(t: TransitionRequest) {
  if (['reprovar', 'suspender', 'cancelar', 'reativar'].includes(t.acao)) return true;
  return t.acao === 'mover' && !!t.etapa && etapaIdx(t.etapa) < etapaIdx(t.project.etapa);
}
export const TransitionModal: React.FC<{ req: TransitionRequest; onClose: () => void; onDone: () => void }> = ({ req, onClose, onDone }) => {
  const [just, setJust] = useState('');
  const [data, setData] = useState(today());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const required = needsJustification(req);
  const crossesApproval = req.acao === 'mover' && req.etapa && etapaIdx(req.project.etapa) < etapaIdx('backlog') && etapaIdx(req.etapa) >= etapaIdx('backlog');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await dev.post(`/projects/${req.project.id}/transition`, { acao: req.acao, etapa: req.etapa, justificativa: just, data_conclusao_real: data, versao: req.project.versao });
      onDone();
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <Modal title={ACAO_TITULO[req.acao] || 'Atualizar projeto'} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <p className="dev-muted"><b>{req.project.protocolo}</b> — {req.project.titulo}</p>
        <p className="dev-small">Etapa atual: {ETAPA[req.project.etapa]}{req.etapa ? <> → nova etapa: <b>{ETAPA[req.etapa]}</b></> : null}</p>
        {crossesApproval && <div className="dev-warn">Esta movimentação equivale à aprovação do projeto. A aprovação não inicia o desenvolvimento automaticamente.</div>}
        {req.acao === 'entregar' && <><div className="dev-warn">A conclusão das tarefas não encerra o projeto: confirme apenas se a entrega foi efetivamente realizada.</div>
          <label>Data real de conclusão<input type="date" required value={data} max={today()} onChange={(e) => setData(e.target.value)} /></label></>}
        {['aguardar_info', 'suspender'].includes(req.acao) && <p className="dev-small">A etapa atual será preservada e o tempo deixará de contar como tempo ativo da etapa até a retomada.</p>}
        <label>{required ? 'Justificativa (obrigatória)' : 'Observação (opcional)'}<textarea required={required} value={just} onChange={(e) => setJust(e.target.value)} /></label>
        <ErrorBox error={error} />
        <div className="dev-actions"><button className="dev-btn" disabled={busy}>{busy ? 'Salvando…' : 'Confirmar'}</button><button type="button" className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
      </form>
    </Modal>
  );
};

export const AssignModal: React.FC<{ project: any; eligible: { id: string; nome: string }[]; onClose: () => void; onDone: () => void }> = ({ project, eligible, onClose, onDone }) => {
  const [user, setUser] = useState('');
  const [motivo, setMotivo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const transfer = !!project.responsavel_id;
  return (
    <Modal title={transfer ? 'Transferir projeto' : 'Atribuir responsável'} onClose={onClose}>
      <form className="flex flex-col gap-3" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError('');
        try { await dev.post(`/projects/${project.id}/assign`, { responsavel_id: user, motivo, versao: project.versao }); onDone(); } catch (err: any) { setError(err.message); } finally { setBusy(false); }
      }}>
        <p className="dev-muted"><b>{project.protocolo}</b> — {project.titulo}{transfer && <> · responsável atual: <b>{project.responsavel_nome}</b></>}</p>
        <UserSelect label="Novo responsável principal" required searchable value={user} onChange={setUser} users={eligible.filter((u) => u.id !== project.responsavel_id)} />
        <label>{transfer ? 'Motivo da transferência (obrigatório)' : 'Observação'}<textarea required={transfer} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
        <ErrorBox error={error} />
        <div className="dev-actions"><button className="dev-btn" disabled={busy}>Confirmar</button><button type="button" className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
      </form>
    </Modal>
  );
};

export const AddMemberModal: React.FC<{ project: any; users: { id: string; nome: string }[]; eligible: { id: string; nome: string }[]; onClose: () => void; onDone: () => void }> = ({ project, users, eligible, onClose, onDone }) => {
  const [papel, setPapel] = useState('desenvolvedor');
  const [user, setUser] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal title="Adicionar participante" onClose={onClose}>
      <form className="flex flex-col gap-3" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        try { await dev.post(`/projects/${project.id}/team`, { usuario_id: user, papel }); onDone(); } catch (err: any) { setError(err.message); }
      }}>
        <label>Papel<select value={papel} onChange={(e) => { setPapel(e.target.value); setUser(''); }}>{Object.entries(PAPEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <UserSelect key={papel} label="Usuário" required searchable value={user} onChange={setUser} users={papel === 'desenvolvedor' ? eligible.filter((u) => u.id !== project.responsavel_id) : users} />
        {papel === 'desenvolvedor' && <p className="dev-hint">Administradores Master, Gestores de T.I. autorizados e usuários com perfil Desenvolvedor autorizados no módulo.{!eligible.length && ' Nenhum usuário elegível encontrado.'}</p>}
        <ErrorBox error={error} />
        <div className="dev-actions"><button className="dev-btn">Adicionar</button><button type="button" className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
      </form>
    </Modal>
  );
};

export const PriorityModal: React.FC<{ project: any; matrix: any; onClose: () => void; onDone: () => void }> = ({ project, matrix, onClose, onDone }) => {
  const criterios = (matrix?.criterios || []).filter((c: any) => c.ativo !== false);
  const [mode, setMode] = useState<'matriz' | 'manual'>('matriz');
  const [notas, setNotas] = useState<Record<string, number>>(Object.fromEntries(criterios.map((c: any) => [c.codigo, 0])));
  const [prioridade, setPrioridade] = useState(project.prioridade);
  const [just, setJust] = useState('');
  const [error, setError] = useState('');
  const score = Math.round(criterios.reduce((n: number, c: any) => n + (Number(notas[c.codigo] || 0) / 5) * Number(c.peso), 0) * 100) / 100;
  const f = matrix?.faixas || { media: 40, alta: 60, critica: 80 };
  const cls = score >= f.critica ? 'critica' : score >= f.alta ? 'alta' : score >= f.media ? 'media' : 'baixa';
  return (
    <Modal title="Definir prioridade" onClose={onClose}>
      <div className="dev-tabs mb-3"><button className={mode === 'matriz' ? 'active' : ''} onClick={() => setMode('matriz')}>Matriz de priorização</button><button className={mode === 'manual' ? 'active' : ''} onClick={() => setMode('manual')}>Ajuste manual</button></div>
      <form className="flex flex-col gap-3" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        try { await dev.post(`/projects/${project.id}/priority`, mode === 'matriz' ? { notas, aplicar_classificacao: true } : { prioridade, justificativa: just }); onDone(); } catch (err: any) { setError(err.message); }
      }}>
        {mode === 'matriz' ? <>
          <div className="dev-table"><table><thead><tr><th>Critério</th><th>Peso</th><th>Nota (0 a 5)</th></tr></thead><tbody>
            {criterios.map((c: any) => <tr key={c.codigo}><td>{c.nome}</td><td>{c.peso}%</td><td><input type="range" min={0} max={5} step={1} value={notas[c.codigo]} onChange={(e) => setNotas({ ...notas, [c.codigo]: Number(e.target.value) })} /> <b>{notas[c.codigo]}</b></td></tr>)}
          </tbody></table></div>
          <p>Pontuação ponderada: <b>{score}</b> / 100 → <PriorityBadge value={cls} /></p>
          <p className="dev-hint">A avaliação é registrada no histórico. Ao salvar, a prioridade passa a seguir a classificação calculada.</p>
        </> : <>
          <label>Prioridade<select value={prioridade} onChange={(e) => setPrioridade(e.target.value)}>{Object.entries(PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Justificativa (obrigatória)<textarea required value={just} onChange={(e) => setJust(e.target.value)} /></label>
        </>}
        <ErrorBox error={error} />
        <div className="dev-actions"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
      </form>
    </Modal>
  );
};
