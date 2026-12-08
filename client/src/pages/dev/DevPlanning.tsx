import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { Columns3, CalendarDays, Plus, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import {
  dev, ETAPAS, fmtDate, today, etapaIdx, useDevMeta, PageHead, Loading, Denied, ErrorBox,
  PriorityBadge, StageBadge, Progress, Modal, TransitionModal, TransitionRequest, needsJustification, isConsultaOnly,
} from './devShared';
import { ProjectFilters, toQuery } from './DevLists';
import { MeetingForm } from './DevProjectPage';
import { useAuth } from '../../contexts/AuthContext';

// -----------------------------------------------------------------------------
// Quadro Kanban
// -----------------------------------------------------------------------------
export const DevKanbanPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { meta, can } = useDevMeta();
  const [filters, setFilters] = useState<Record<string, string>>({ q: '', responsavel: '', setor: '', prioridade: '', tipo: '', sistema: '' });
  const [projects, setProjects] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState<any>(null);
  const [transition, setTransition] = useState<TransitionRequest | null>(null);
  const [showClosed, setShowClosed] = useState(false);
  const qs = toQuery(filters);
  const load = useCallback(() => { dev.get(`/projects?${qs}`).then((r) => setProjects(r.projects)).catch((e) => setError(e.message)); }, [qs]);
  useEffect(() => { load(); }, [load]);
  if (meta && !meta.permissions.visualizar) return <Denied />;
  const visible = (projects || []).filter((p) => showClosed || !['reprovado', 'cancelado'].includes(p.situacao));
  const drop = async (etapa: string) => {
    const p = drag; setDrag(null);
    if (!p || p.etapa === etapa) return;
    setError('');
    if (p.situacao !== 'ativo') return setError(`${p.protocolo} está "${p.situacao.replaceAll('_', ' ')}". Retome-o antes de mover.`);
    const req: TransitionRequest = { project: p, acao: etapa === 'entregue' ? 'entregar' : 'mover', etapa: etapa === 'entregue' ? undefined : etapa };
    const crossesApproval = etapaIdx(p.etapa) < etapaIdx('backlog') && etapaIdx(etapa) >= etapaIdx('backlog');
    // Movimentos simples para frente são aplicados direto; os que exigem justificativa, aprovação ou data abrem o modal
    if (needsJustification(req) || crossesApproval || req.acao === 'entregar') return setTransition(req);
    try { await dev.post(`/projects/${p.id}/transition`, { acao: 'mover', etapa, versao: p.versao }); load(); } catch (e: any) { setError(e.message); load(); }
  };
  return (
    <div className="dev dev-page">
      <PageHead icon={<Columns3 className="w-6 h-6 text-cyan-300" />} title="Quadro Kanban" subtitle="Arraste os cartões entre as etapas. Retornos, aprovações e entregas pedem confirmação e ficam no histórico.">
        <label className="dev-check"><input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />Mostrar reprovados/cancelados</label>
      </PageHead>
      <ProjectFilters value={{ ...filters } as any} onChange={(f) => setFilters(f)} show={['q', 'responsavel', 'setor', 'prioridade', 'tipo', 'sistema']} />
      <ErrorBox error={error} />
      {!projects ? <Loading /> : <div className="dev-kanban">{ETAPAS.map(([k, v]) => {
        const items = visible.filter((p) => p.etapa === k);
        return (
          <div key={k} className="dev-col" onDragOver={(e) => e.preventDefault()} onDrop={() => drop(k)}>
            <h3>{v}<span className="dev-badge b-media">{items.length}</span></h3>
            {items.map((p) => {
              const canMove = can('atribuir') || can('aprovar') || (can('gerenciar') && p.responsavel_id === user?.id);
              return (
                <div key={p.id} className="dev-kcard" draggable={canMove} onDragStart={() => setDrag(p)} onClick={() => navigate(`/dev/projetos/${p.id}`)} title={canMove ? 'Arraste para mudar a etapa' : undefined}>
                  <small>{p.protocolo}</small><b>{p.titulo}</b>
                  <div className="flex flex-wrap gap-1 my-1"><PriorityBadge value={p.prioridade} manual={p.prioridade_manual} />{p.situacao !== 'ativo' && <StageBadge etapa={p.etapa} situacao={p.situacao} />}{p.atrasado && <span className="dev-badge b-atraso">Atrasado</span>}</div>
                  <small>{p.responsavel_nome || 'Sem responsável'}{p.setor_nome ? ` · ${p.setor_nome}` : ''}</small>
                  <small>Previsão: {fmtDate(p.previsao_entrega)}</small>
                  <Progress value={p.progresso} />
                </div>
              );
            })}
          </div>
        );
      })}</div>}
      {transition && <TransitionModal req={transition} onClose={() => setTransition(null)} onDone={() => { setTransition(null); load(); }} />}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Agenda de Reuniões
// -----------------------------------------------------------------------------
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const DevAgendaPage: React.FC = () => {
  const navigate = useNavigate();
  const { meta } = useDevMeta();
  const [view, setView] = useState<'mes' | 'semana' | 'lista'>('mes');
  const [ref, setRef] = useState(() => new Date());
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<any>(null);
  const [creating, setCreating] = useState<string | null>(null);
  const [newFor, setNewFor] = useState<{ pid: string; data: string } | null>(null);
  const [editing, setEditing] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const range = useMemo(() => {
    if (view === 'semana') { const s = new Date(ref); s.setDate(s.getDate() - s.getDay()); const e = new Date(s); e.setDate(e.getDate() + 6); return [s, e]; }
    if (view === 'mes') { const s = new Date(ref.getFullYear(), ref.getMonth(), 1); s.setDate(s.getDate() - s.getDay()); const e = new Date(s); e.setDate(e.getDate() + 41); return [s, e]; }
    const s = new Date(ref.getFullYear(), ref.getMonth(), 1); const e = new Date(ref.getFullYear(), ref.getMonth() + 3, 0); return [s, e];
  }, [view, ref]);
  const load = useCallback(() => { dev.get(`/meetings?de=${iso(range[0])}&ate=${iso(range[1])}`).then((r) => setRows(r.meetings)).catch((e) => setError(e.message)); }, [range]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { dev.get('/projects?abertos=true').then((r) => setProjects(r.projects)).catch(() => undefined); }, []);
  // Sem acesso ao módulo ou em modo visualização: somente as reuniões para as quais foi convidado
  if (meta && (!meta.permissions.visualizar || isConsultaOnly(meta.permissions))) return <Navigate to="/reunioes" replace />;
  const shift = (n: number) => { const d = new Date(ref); if (view === 'semana') d.setDate(d.getDate() + 7 * n); else d.setMonth(d.getMonth() + n); setRef(d); };
  const days: Date[] = [];
  for (let d = new Date(range[0]); d <= range[1]; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  const byDay = (d: Date) => (rows || []).filter((m) => String(m.data).slice(0, 10) === iso(d));
  const chip = (m: any) => <div key={m.id} className={`dev-badge ${m.situacao === 'cancelada' ? 'b-sit-cancelado' : m.situacao === 'realizada' ? 'b-entregue' : 'b-etapa'}`} style={{ display: 'block', cursor: 'pointer', marginTop: 2, whiteSpace: 'normal' }} onClick={() => setOpen(m)}>{m.hora ? String(m.hora).slice(0, 5) + ' ' : ''}{m.titulo}</div>;
  const title = view === 'semana' ? `${fmtDate(iso(range[0]))} a ${fmtDate(iso(range[1]))}` : ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return (
    <div className="dev dev-page">
      <PageHead icon={<CalendarDays className="w-6 h-6 text-cyan-300" />} title="Agenda de Reuniões" subtitle="Reuniões de todos os projetos visíveis para você.">
        <div className="dev-tabs">{(['mes', 'semana', 'lista'] as const).map((v) => <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{v === 'mes' ? 'Mês' : v === 'semana' ? 'Semana' : 'Lista'}</button>)}</div>
        <button className="dev-btn" onClick={() => setCreating('')}><Plus className="w-4 h-4" />Nova reunião</button>
      </PageHead>
      <ErrorBox error={error} />
      <section className="dev-panel">
        <h2><button className="dev-btn sec sm" onClick={() => shift(-1)} aria-label="Anterior"><ChevronLeft className="w-4 h-4" /></button><span style={{ textTransform: 'capitalize' }}>{title}</span><button className="dev-btn sec sm" onClick={() => shift(1)} aria-label="Próximo"><ChevronRight className="w-4 h-4" /></button><button className="dev-btn sec sm" onClick={() => setRef(new Date())}>Hoje</button></h2>
        {!rows ? <Loading /> : view === 'lista' ? (
          <div className="dev-table"><table><thead><tr><th>Data</th><th>Horário</th><th>Reunião</th><th>Projeto</th><th>Local</th><th>Participantes</th><th>Situação</th></tr></thead>
            <tbody>{rows.map((m) => <tr key={m.id} style={{ cursor: 'pointer' }} onClick={() => setOpen(m)}><td>{fmtDate(m.data)}</td><td>{m.hora ? String(m.hora).slice(0, 5) : '—'}</td><td><b>{m.titulo}</b></td><td>{m.protocolo}</td><td>{m.local || '—'}</td><td className="dev-small">{(m.participantes || []).map((x: any) => x.nome).join(', ')}</td><td>{m.situacao}</td></tr>)}</tbody></table>
            {!rows.length && <p className="dev-empty">Nenhuma reunião no período.</p>}</div>
        ) : (
          <div className={view === 'mes' ? 'dev-cal' : 'dev-week'}>
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => <b key={d} className="dev-small">{d}</b>)}
            {days.map((d) => <div key={iso(d)} className={`${d.getMonth() !== ref.getMonth() && view === 'mes' ? 'out' : ''} ${iso(d) === today() ? 'today' : ''}`} onDoubleClick={() => setCreating(iso(d))}>
              <small>{d.getDate()}</small>{byDay(d).map(chip)}</div>)}
          </div>
        )}
        <p className="dev-hint mt-2">Dê um duplo clique em um dia para agendar.</p>
      </section>
      {open && <Modal title={open.titulo} onClose={() => setOpen(null)}>
        <div className="dev-kv"><span>Projeto</span><div><span className="dev-link" onClick={() => navigate(`/dev/projetos/${open.projeto_id}?aba=reunioes`)}>{open.protocolo} — {open.projeto_titulo}</span></div>
          <span>Data</span><div>{fmtDate(open.data)} {open.hora ? String(open.hora).slice(0, 5) : ''}</div><span>Local</span><div>{open.local || '—'}</div><span>Situação</span><div>{open.situacao}</div>
          <span>Participantes</span><div>{(open.participantes || []).map((x: any) => x.nome).join(', ') || '—'}</div></div>
        {open.pauta && <p className="dev-text mt-2"><b>Pauta:</b> {open.pauta}</p>}{open.ata && <p className="dev-text mt-2"><b>Ata:</b> {open.ata}</p>}
        <div className="dev-actions mt-3"><button className="dev-btn" onClick={() => { const m = open; setOpen(null); setCreating(null); setEditing(m); }}><Pencil className="w-3 h-3" />Editar / registrar ata</button></div>
      </Modal>}
      {creating !== null && <PickProject projects={projects} onClose={() => setCreating(null)} onPick={(pid) => { setNewFor({ pid, data: creating }); setCreating(null); }} />}
      {newFor && <MeetingForm project={{ id: newFor.pid }} defaultDate={newFor.data || undefined} onClose={() => setNewFor(null)} onDone={() => { setNewFor(null); load(); }} />}
      {editing && <MeetingForm project={{ id: editing.projeto_id }} initial={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />}
    </div>
  );
};

const PickProject: React.FC<{ projects: any[]; onClose: () => void; onPick: (id: string) => void }> = ({ projects, onClose, onPick }) => {
  const [pid, setPid] = useState('');
  return (
    <Modal title="Agendar reunião — selecione o projeto" onClose={onClose}>
      <label>Projeto<select value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Selecione</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.protocolo} — {p.titulo}</option>)}</select></label>
      <div className="dev-actions mt-3"><button className="dev-btn" disabled={!pid} onClick={() => onPick(pid)}>Continuar</button><button className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
    </Modal>
  );
};
