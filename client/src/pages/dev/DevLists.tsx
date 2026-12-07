import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutDashboard, ListTodo, UserCheck, Users, Layers, PackageCheck, Plus, RefreshCw, Play, ArrowUp, ArrowDown, Save, Filter } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  dev, ETAPAS, ETAPA, PRIORIDADE, fmtDate, fmtDateTime, fmtMinutes, fmtDuration, daysSince, useDevMeta, PageHead, Loading, Denied, ErrorBox,
  PriorityBadge, StageBadge, Progress, Bars, Modal, TransitionModal, TransitionRequest, AssignModal, AddMemberModal, PriorityModal, etapaIdx,
} from './devShared';

// -----------------------------------------------------------------------------
// Filtros e tabela de projetos reutilizáveis
// -----------------------------------------------------------------------------
type Filters = Record<string, string>;
const EMPTY: Filters = { q: '', responsavel: '', participante: '', setor: '', origem: '', tipo: '', etapa: '', prioridade: '', sistema: '', de: '', ate: '', sem_responsavel: '', atrasados: '', situacao: '' };

export const ProjectFilters: React.FC<{ value: Filters; onChange: (f: Filters) => void; show?: string[] }> = ({ value, onChange, show }) => {
  const { meta, opts } = useDevMeta();
  const has = (k: string) => !show || show.includes(k);
  const set = (k: string, v: string) => onChange({ ...value, [k]: v });
  const people = meta?.eligible || [];
  return (
    <section className="dev-panel">
      <h2><Filter className="w-4 h-4" />Filtros</h2>
      <div className="dev-filters">
        {has('q') && <label>Pesquisa<input placeholder="Protocolo ou nome" value={value.q} onChange={(e) => set('q', e.target.value)} /></label>}
        {has('responsavel') && <label>Responsável<select value={value.responsavel} onChange={(e) => set('responsavel', e.target.value)}><option value="">Todos</option>{people.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>}
        {has('participante') && <label>Participante<select value={value.participante} onChange={(e) => set('participante', e.target.value)}><option value="">Todos</option>{people.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>}
        {has('setor') && <label>Setor<select value={value.setor} onChange={(e) => set('setor', e.target.value)}><option value="">Todos</option>{meta?.sectors.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>}
        {has('origem') && <label>Origem<select value={value.origem} onChange={(e) => set('origem', e.target.value)}><option value="">Todas</option>{opts('origem', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>}
        {has('tipo') && <label>Tipo<select value={value.tipo} onChange={(e) => set('tipo', e.target.value)}><option value="">Todos</option>{opts('tipo_projeto', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>}
        {has('etapa') && <label>Etapa<select value={value.etapa} onChange={(e) => set('etapa', e.target.value)}><option value="">Todas</option>{ETAPAS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
        {has('situacao') && <label>Situação<select value={value.situacao} onChange={(e) => set('situacao', e.target.value)}><option value="">Todas</option><option value="ativo">Ativo</option><option value="aguardando_informacoes">Aguardando informações</option><option value="suspenso">Suspenso</option><option value="reprovado">Reprovado</option><option value="cancelado">Cancelado</option></select></label>}
        {has('prioridade') && <label>Prioridade<select value={value.prioridade} onChange={(e) => set('prioridade', e.target.value)}><option value="">Todas</option>{Object.entries(PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
        {has('sistema') && <label>Sistema<select value={value.sistema} onChange={(e) => set('sistema', e.target.value)}><option value="">Todos</option>{meta?.systems.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>}
        {has('de') && <label>Entrada de<input type="date" value={value.de} onChange={(e) => set('de', e.target.value)} /></label>}
        {has('ate') && <label>Entrada até<input type="date" value={value.ate} onChange={(e) => set('ate', e.target.value)} /></label>}
        {has('sem_responsavel') && <label className="dev-check"><input type="checkbox" checked={value.sem_responsavel === 'true'} onChange={(e) => set('sem_responsavel', e.target.checked ? 'true' : '')} />Sem responsável</label>}
        {has('atrasados') && <label className="dev-check"><input type="checkbox" checked={value.atrasados === 'true'} onChange={(e) => set('atrasados', e.target.checked ? 'true' : '')} />Somente atrasados</label>}
        <button className="dev-btn sec" onClick={() => onChange({ ...EMPTY })}>Limpar</button>
      </div>
    </section>
  );
};
export const toQuery = (f: Filters) => new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();

/** Estado das ações rápidas (assumir, atribuir, participante, prioridade, etapa). */
export function useProjectActions(reload: () => void) {
  const { user } = useAuth();
  const { meta, can } = useDevMeta();
  const [transition, setTransition] = useState<TransitionRequest | null>(null);
  const [assign, setAssign] = useState<any>(null);
  const [member, setMember] = useState<any>(null);
  const [priority, setPriority] = useState<any>(null);
  const [stage, setStage] = useState<any>(null);
  const [error, setError] = useState('');
  const canManage = (p: any) => can('atribuir') || (can('gerenciar') && p.responsavel_id === user?.id);
  const assume = async (p: any) => {
    setError('');
    try { await dev.post(`/projects/${p.id}/assume`); reload(); } catch (e: any) { setError(e.message); reload(); }
  };
  const modals = (
    <>
      {transition && <TransitionModal req={transition} onClose={() => setTransition(null)} onDone={() => { setTransition(null); reload(); }} />}
      {assign && <AssignModal project={assign} eligible={meta?.eligible || []} onClose={() => setAssign(null)} onDone={() => { setAssign(null); reload(); }} />}
      {member && <AddMemberModal project={member} users={meta?.users || []} eligible={meta?.eligible || []} onClose={() => setMember(null)} onDone={() => { setMember(null); reload(); }} />}
      {priority && <PriorityModal project={priority} matrix={meta?.matrix} onClose={() => setPriority(null)} onDone={() => { setPriority(null); reload(); }} />}
      {stage && <Modal title="Atualizar etapa" onClose={() => setStage(null)}>
        <p className="dev-muted mb-3"><b>{stage.protocolo}</b> — {stage.titulo} · etapa atual: {ETAPA[stage.etapa]}</p>
        <div className="dev-actions">{ETAPAS.filter(([k]) => k !== stage.etapa).map(([k, v]) => (
          <button key={k} className={`dev-btn ${etapaIdx(k) < etapaIdx(stage.etapa) ? 'sec' : ''}`} onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: k === 'entregue' ? 'entregar' : 'mover', etapa: k === 'entregue' ? undefined : k }); }}>{v}</button>
        ))}</div>
        {stage.situacao !== 'ativo' && <p className="dev-warn mt-3">O projeto está "{stage.situacao.replaceAll('_', ' ')}". Retome-o antes de alterar a etapa.</p>}
        <div className="dev-actions mt-3">
          {stage.situacao === 'ativo' && <><button className="dev-btn warn sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'aguardar_info' }); }}>Aguardar informações</button>
            <button className="dev-btn warn sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'suspender' }); }}>Suspender</button></>}
          {['aguardando_informacoes', 'suspenso'].includes(stage.situacao) && <button className="dev-btn ok sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'retomar' }); }}>Retomar</button>}
          {can('aprovar') && etapaIdx(stage.etapa) < etapaIdx('backlog') && stage.situacao === 'ativo' && <button className="dev-btn ok sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'aprovar' }); }}>Aprovar → Backlog</button>}
          {can('aprovar') && !['reprovado', 'cancelado'].includes(stage.situacao) && stage.etapa !== 'entregue' && <button className="dev-btn danger sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'reprovar' }); }}>Reprovar</button>}
          {!['reprovado', 'cancelado'].includes(stage.situacao) && stage.etapa !== 'entregue' && <button className="dev-btn danger sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'cancelar' }); }}>Cancelar projeto</button>}
          {['reprovado', 'cancelado'].includes(stage.situacao) && (can('atribuir') || can('aprovar')) && <button className="dev-btn sm" onClick={() => { const p = stage; setStage(null); setTransition({ project: p, acao: 'reativar' }); }}>Reativar</button>}
        </div>
      </Modal>}
    </>
  );
  return { modals, error, setError, assume, setAssign, setMember, setPriority, setStage, setTransition, canManage, can, user };
}

export const ProjectTable: React.FC<{ projects: any[]; actions: ReturnType<typeof useProjectActions>; columns?: string[]; empty?: string }> = ({ projects, actions, columns, empty }) => {
  const navigate = useNavigate();
  const show = (c: string) => !columns || columns.includes(c);
  const a = actions;
  return (
    <div className="dev-table">
      <table>
        <thead><tr>
          <th>Protocolo</th><th>Projeto</th>{show('origem') && <th>Origem</th>}{show('tipo') && <th>Tipo</th>}{show('setor') && <th>Setor</th>}
          <th>Responsável</th>{show('participantes') && <th>Participantes</th>}<th>Etapa</th><th>Prioridade</th>{show('complexidade') && <th>Complexidade</th>}
          <th>Progresso</th>{show('entrada') && <th>Entrada</th>}<th>Previsão</th>{show('atualizacao') && <th>Atualização</th>}{show('conclusao') && <th>Conclusão</th>}<th>Ações</th>
        </tr></thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id}>
              <td className="nowrap"><span className="dev-link" onClick={() => navigate(`/dev/projetos/${p.id}`)}>{p.protocolo}</span>{p.chamado_protocolo && <div className="dev-small">{p.chamado_protocolo}</div>}</td>
              <td style={{ minWidth: 200 }}><span className="dev-link" onClick={() => navigate(`/dev/projetos/${p.id}`)}>{p.titulo}</span>
                <div className="flex gap-1 flex-wrap mt-1">{p.atrasado && <span className="dev-badge b-atraso">Atrasado</span>}{p.revisao_pendente && <span className="dev-badge b-revisao" title={p.revisao_motivo}>Revisar integração</span>}{p.cadastro_historico && <span className="dev-badge b-baixa">Histórico</span>}</div></td>
              {show('origem') && <td>{p.origem_nome}</td>}{show('tipo') && <td>{p.tipo_nome}</td>}{show('setor') && <td>{p.setor_nome || '—'}</td>}
              <td className="nowrap">{p.responsavel_nome || <span className="dev-badge b-alta">Sem responsável</span>}</td>
              {show('participantes') && <td className="dev-small">{p.participantes || '—'}</td>}
              <td><StageBadge etapa={p.etapa} situacao={p.situacao} /></td>
              <td><PriorityBadge value={p.prioridade} manual={p.prioridade_manual} />{p.prioridade_pontuacao != null && <div className="dev-small">{Number(p.prioridade_pontuacao)} pts</div>}</td>
              {show('complexidade') && <td>{p.complexidade_nome || '—'}</td>}
              <td style={{ minWidth: 110 }}><Progress value={p.progresso} /></td>
              {show('entrada') && <td className="nowrap">{fmtDate(p.created_at)}</td>}
              <td className="nowrap">{fmtDate(p.previsao_entrega)}</td>
              {show('atualizacao') && <td className="nowrap dev-small">{fmtDateTime(p.updated_at)}</td>}
              {show('conclusao') && <td className="nowrap">{fmtDate(p.data_conclusao_real)}</td>}
              <td>
                <div className="dev-actions" style={{ flexWrap: 'nowrap' }}>
                  <button className="dev-btn sec sm" onClick={() => navigate(`/dev/projetos/${p.id}`)}>Ver</button>
                  {!p.responsavel_id && a.can('assumir') && !['reprovado', 'cancelado'].includes(p.situacao) && p.etapa !== 'entregue' && <button className="dev-btn ok sm" onClick={() => a.assume(p)}>Assumir</button>}
                  {a.can('atribuir') && <button className="dev-btn sec sm" onClick={() => a.setAssign(p)}>{p.responsavel_id ? 'Transferir' : 'Atribuir'}</button>}
                  {a.canManage(p) && <button className="dev-btn sec sm" onClick={() => a.setMember(p)}>+ Participante</button>}
                  {a.can('priorizar') && <button className="dev-btn sec sm" onClick={() => a.setPriority(p)}>Prioridade</button>}
                  {(a.canManage(p) || a.can('aprovar')) && <button className="dev-btn sec sm" onClick={() => a.setStage(p)}>Etapa</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!projects.length && <p className="dev-empty">{empty || 'Nenhum projeto encontrado.'}</p>}
    </div>
  );
};

function useProjects(filters: Filters, extra = '') {
  const [projects, setProjects] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const qs = toQuery(filters) + (extra ? (toQuery(filters) ? '&' : '') + extra : '');
  const load = useCallback(() => { dev.get(`/projects?${qs}`).then((r) => { setProjects(r.projects); setError(''); }).catch((e) => setError(e.message)); }, [qs]);
  useEffect(() => { load(); }, [load]);
  return { projects, error, load };
}

// -----------------------------------------------------------------------------
// Fila de Projetos
// -----------------------------------------------------------------------------
export const DevQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { meta, can, error: metaError } = useDevMeta();
  const [filters, setFilters] = useState<Filters>({ ...EMPTY, sem_responsavel: params.get('sem_responsavel') || '', atrasados: params.get('atrasados') || '', etapa: params.get('etapa') || '' });
  const { projects, error, load } = useProjects(filters, filters.etapa || filters.situacao ? '' : 'abertos=true');
  const actions = useProjectActions(load);
  if (metaError) return <Denied message={metaError} />;
  if (meta && !meta.permissions.visualizar) return <Denied />;
  return (
    <div className="dev dev-page">
      <PageHead icon={<ListTodo className="w-6 h-6 text-cyan-300" />} title="Fila de Projetos" subtitle="Solicitações e projetos em aberto. Projetos entregues, reprovados e cancelados aparecem ao filtrar por etapa/situação.">
        <button className="dev-btn sec" onClick={load}><RefreshCw className="w-4 h-4" />Atualizar</button>
        {can('cadastrar') && <button className="dev-btn" onClick={() => navigate('/dev/novo')}><Plus className="w-4 h-4" />Novo Projeto</button>}
      </PageHead>
      <ProjectFilters value={filters} onChange={setFilters} />
      <ErrorBox error={error || actions.error} />
      <section className="dev-panel">{projects ? <><p className="dev-small mb-2">{projects.length} projeto(s)</p><ProjectTable projects={projects} actions={actions} /></> : <Loading />}</section>
      {actions.modals}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Meus Projetos
// -----------------------------------------------------------------------------
export const DevMyProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const { meta } = useDevMeta();
  const { projects, error, load } = useProjects(EMPTY, 'escopo=meus');
  const actions = useProjectActions(load);
  if (meta && !meta.permissions.visualizar) return <Denied />;
  const list = projects || [];
  const groups: [string, any[]][] = [
    ['Sob minha responsabilidade', list.filter((p) => p.responsavel_id === user?.id && p.etapa !== 'entregue' && !['reprovado', 'cancelado'].includes(p.situacao))],
    ['Em que estou participando', list.filter((p) => p.responsavel_id !== user?.id && p.etapa !== 'entregue' && !['reprovado', 'cancelado'].includes(p.situacao))],
    ['Aguardando informações', list.filter((p) => p.situacao === 'aguardando_informacoes')],
    ['Em desenvolvimento', list.filter((p) => p.etapa === 'em_desenvolvimento' && p.situacao === 'ativo')],
    ['Entregues', list.filter((p) => p.etapa === 'entregue')],
  ];
  return (
    <div className="dev dev-page">
      <PageHead icon={<UserCheck className="w-6 h-6 text-cyan-300" />} title="Meus Projetos" subtitle="Projetos em que você é responsável principal ou participante." />
      <ErrorBox error={error || actions.error} />
      {!projects ? <Loading /> : groups.map(([title, rows]) => (
        <section className="dev-panel" key={title}><h2>{title} <span className="dev-badge b-media">{rows.length}</span></h2>
          <ProjectTable projects={rows} actions={actions} columns={['tipo', 'setor', 'atualizacao']} empty="Nenhum projeto nesta situação." /></section>
      ))}
      {actions.modals}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Projetos Entregues
// -----------------------------------------------------------------------------
export const DevDeliveredPage: React.FC = () => {
  const { meta, can } = useDevMeta();
  const [filters, setFilters] = useState<Filters>({ ...EMPTY, etapa: 'entregue' });
  const { projects, error, load } = useProjects({ ...filters, etapa: 'entregue' });
  const actions = useProjectActions(load);
  const [msg, setMsg] = useState('');
  if (meta && !meta.permissions.visualizar) return <Denied />;
  return (
    <div className="dev dev-page">
      <PageHead icon={<PackageCheck className="w-6 h-6 text-emerald-300" />} title="Projetos Entregues" subtitle="Inclui projetos históricos cadastrados diretamente com as datas reais informadas.">
        {can('exportar') && <><button className="dev-btn sec" onClick={() => dev.download(`/reports/entregues?format=xlsx&${toQuery({ ...filters, etapa: '' })}`, 'projetos-entregues.xlsx').catch((e) => setMsg(e.message))}>Excel</button>
          <button className="dev-btn sec" onClick={() => dev.download(`/reports/entregues?format=pdf&${toQuery({ ...filters, etapa: '' })}`, 'projetos-entregues.pdf').catch((e) => setMsg(e.message))}>PDF</button></>}
      </PageHead>
      <ProjectFilters value={filters} onChange={setFilters} show={['q', 'responsavel', 'setor', 'origem', 'tipo', 'sistema', 'de', 'ate']} />
      <ErrorBox error={error || msg} />
      <section className="dev-panel">{projects ? <ProjectTable projects={projects} actions={actions} columns={['tipo', 'setor', 'origem', 'conclusao', 'participantes']} /> : <Loading />}</section>
      {actions.modals}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Projetos da Equipe
// -----------------------------------------------------------------------------
export const DevTeamPage: React.FC = () => {
  const navigate = useNavigate();
  const { meta, can } = useDevMeta();
  const [team, setTeam] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string>('');
  const load = useCallback(() => { dev.get('/team-overview').then((r) => setTeam(r.team)).catch((e) => setError(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  const { projects, load: loadProjects } = useProjects({ ...EMPTY, responsavel: selected }, 'abertos=true');
  const actions = useProjectActions(() => { load(); loadProjects(); });
  if (meta && !meta.permissions.ver_equipe) return <Denied message="A visão da equipe exige a permissão “Visualizar projetos da equipe”." />;
  return (
    <div className="dev dev-page">
      <PageHead icon={<Users className="w-6 h-6 text-cyan-300" />} title="Projetos da Equipe" subtitle="Distribuição dos projetos entre os profissionais. Gestores podem redistribuir pela coluna Ações." />
      <ErrorBox error={error || actions.error} />
      <section className="dev-panel">{!team ? <Loading /> : (
        <div className="dev-table"><table>
          <thead><tr><th>Profissional</th><th>Atribuídos</th><th>Em andamento</th><th>Backlog</th><th>Suspensos/espera</th><th>Entregues</th><th>Tarefas pendentes</th><th>Horas</th><th>Próximas entregas</th><th></th></tr></thead>
          <tbody>{team.map((t) => (
            <tr key={t.id} style={selected === t.id ? { background: 'rgba(37,99,235,.18)' } : undefined}>
              <td><b>{t.nome}</b>{t.funcao && <div className="dev-small">{t.funcao}</div>}{!t.na_equipe && <div className="dev-small">fora da equipe cadastrada</div>}</td>
              <td>{t.atribuidos}</td><td>{t.em_andamento}</td><td>{t.backlog}</td><td>{t.suspensos}</td><td>{t.entregues}</td><td>{t.tarefas_pendentes}</td><td>{fmtMinutes(t.minutos)}</td>
              <td className="dev-small">{(t.proximas_entregas || []).map((p: any) => <div key={p.id}><span className="dev-link" onClick={() => navigate(`/dev/projetos/${p.id}`)}>{p.protocolo}</span> · {fmtDate(p.previsao_entrega)}</div>)}{!(t.proximas_entregas || []).length && '—'}</td>
              <td><button className="dev-btn sec sm" onClick={() => setSelected(selected === t.id ? '' : t.id)}>{selected === t.id ? 'Ocultar' : 'Ver projetos'}</button></td>
            </tr>
          ))}</tbody>
        </table>{!team.length && <p className="dev-empty">Nenhum profissional com projetos. Cadastre a equipe em Configurações do Desenvolvimento.</p>}</div>
      )}</section>
      {selected && <section className="dev-panel"><h2>Projetos em aberto de {team?.find((t) => t.id === selected)?.nome}</h2>
        {projects ? <ProjectTable projects={projects} actions={actions} columns={['tipo', 'setor']} /> : <Loading />}
        {!can('atribuir') && <p className="dev-hint mt-2">A redistribuição exige a permissão “Atribuir e transferir responsáveis”.</p>}</section>}
      {actions.modals}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Backlog
// -----------------------------------------------------------------------------
export const DevBacklogPage: React.FC = () => {
  const navigate = useNavigate();
  const { meta, can } = useDevMeta();
  const [rows, setRows] = useState<any[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const load = useCallback(() => { dev.get('/backlog').then((r) => { setRows(r.projects); setDirty(false); }).catch((e) => setError(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  const actions = useProjectActions(load);
  const canOrder = can('priorizar') || can('atribuir');
  const move = (i: number, d: number) => { if (!rows) return; const r = [...rows]; const [x] = r.splice(i, 1); r.splice(i + d, 0, x); setRows(r); setDirty(true); };
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  if (meta && !meta.permissions.visualizar) return <Denied />;
  return (
    <div className="dev dev-page">
      <PageHead icon={<Layers className="w-6 h-6 text-cyan-300" />} title="Backlog" subtitle="Projetos aprovados aguardando disponibilidade ou definição de prioridade. Reordenar não altera as prioridades calculadas.">
        {canOrder && <button className="dev-btn" disabled={!dirty} onClick={async () => { setError(''); try { await dev.put('/backlog/order', { ids: rows!.map((r) => r.id) }); setOk('Ordem de execução salva.'); load(); } catch (e: any) { setError(e.message); } }}><Save className="w-4 h-4" />Salvar ordem</button>}
      </PageHead>
      <ErrorBox error={error || actions.error} />{ok && <div className="dev-ok">{ok}</div>}
      <section className="dev-panel">{!rows ? <Loading /> : (
        <div className="dev-table"><table>
          <thead><tr><th>Posição</th><th>Projeto</th><th>Pontuação</th><th>Prioridade</th><th>Complexidade</th><th>Responsável</th><th>Aguardando</th><th>Esforço estimado</th><th>Dependências</th><th>Ações</th></tr></thead>
          <tbody>{rows.map((p, i) => (
            <tr key={p.id} draggable={canOrder} onDragStart={() => setDragIdx(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragIdx !== null && dragIdx !== i) move(dragIdx, i - dragIdx); setDragIdx(null); }} style={{ cursor: canOrder ? 'grab' : undefined }}>
              <td className="nowrap"><b>{i + 1}º</b>{canOrder && <span className="ml-2 inline-flex gap-1"><button className="dev-btn sec sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir"><ArrowUp className="w-3 h-3" /></button><button className="dev-btn sec sm" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Descer"><ArrowDown className="w-3 h-3" /></button></span>}</td>
              <td><span className="dev-link" onClick={() => navigate(`/dev/projetos/${p.id}`)}>{p.protocolo} — {p.titulo}</span><div className="dev-small">{p.tipo_nome} · {p.setor_nome || 'sem setor'}</div></td>
              <td>{p.prioridade_pontuacao != null ? Number(p.prioridade_pontuacao) : <span className="dev-small">Não avaliado</span>}</td>
              <td><PriorityBadge value={p.prioridade} manual={p.prioridade_manual} /></td>
              <td>{p.complexidade_nome || '—'}</td><td>{p.responsavel_nome || '—'}</td>
              <td className="nowrap">{p.entrou_backlog_em ? `${daysSince(p.entrou_backlog_em)} dia(s)` : 'Não registrado'}</td>
              <td>{p.estimativa_horas != null ? `${Number(p.estimativa_horas)} h` : '—'}</td>
              <td className="dev-small">{p.dependencias_externas || '—'}</td>
              <td><div className="dev-actions" style={{ flexWrap: 'nowrap' }}>
                {actions.canManage(p) && <button className="dev-btn ok sm" onClick={() => actions.setTransition({ project: p, acao: 'mover', etapa: 'em_desenvolvimento' })}><Play className="w-3 h-3" />Iniciar Desenvolvimento</button>}
                {can('priorizar') && <button className="dev-btn sec sm" onClick={() => actions.setPriority(p)}>Prioridade</button>}
                {can('atribuir') && <button className="dev-btn sec sm" onClick={() => actions.setAssign(p)}>{p.responsavel_id ? 'Transferir' : 'Atribuir'}</button>}
              </div></td>
            </tr>
          ))}</tbody>
        </table>{!rows.length && <p className="dev-empty">Nenhum projeto aprovado aguardando início.</p>}</div>
      )}</section>
      {actions.modals}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Visão Geral (dashboard com dados reais)
// -----------------------------------------------------------------------------
export const DevOverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { meta, opts, error: metaError } = useDevMeta();
  const [f, setF] = useState<Filters>({ de: '', ate: '', responsavel: '', setor: '', origem: '', sistema: '', tipo: '' });
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const qs = toQuery(f);
  useEffect(() => { dev.get(`/dashboard?${qs}`).then(setData).catch((e) => setError(e.message)); }, [qs]);
  const cards: [string, string, string, string?][] = useMemo(() => [
    ['total', 'Total de projetos', ''], ['novas', 'Novas solicitações', '', '/dev/fila?etapa=solicitacao_recebida'], ['sem_responsavel', 'Sem responsável', 'amber', '/dev/fila?sem_responsavel=true'],
    ['em_levantamento', 'Em levantamento', ''], ['aguardando_aprovacao', 'Aguardando aprovação', 'amber'], ['backlog', 'Backlog', '', '/dev/backlog'],
    ['em_desenvolvimento', 'Em desenvolvimento', ''], ['em_homologacao', 'Em homologação', ''], ['em_implantacao', 'Em implantação', ''],
    ['entregues', 'Entregues', 'good', '/dev/entregues'], ['suspensos', 'Suspensos', 'amber'], ['atrasados', 'Atrasados', 'alert', '/dev/fila?atrasados=true'],
  ], []);
  if (metaError) return <Denied message={metaError} />;
  if (meta && !meta.permissions.visualizar) return <Denied />;
  const c = data?.charts;
  return (
    <div className="dev dev-page">
      <PageHead icon={<LayoutDashboard className="w-6 h-6 text-cyan-300" />} title="Gestão de Desenvolvimento" subtitle="Visão geral com dados reais do banco. Projetos com vários participantes são contados uma única vez." />
      <section className="dev-panel"><div className="dev-filters">
        <label>Período de<input type="date" value={f.de} onChange={(e) => setF({ ...f, de: e.target.value })} /></label>
        <label>até<input type="date" value={f.ate} onChange={(e) => setF({ ...f, ate: e.target.value })} /></label>
        <label>Responsável<select value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })}><option value="">Todos</option>{meta?.eligible.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
        <label>Setor<select value={f.setor} onChange={(e) => setF({ ...f, setor: e.target.value })}><option value="">Todos</option>{meta?.sectors.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
        <label>Origem<select value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value })}><option value="">Todas</option>{opts('origem', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
        <label>Sistema<select value={f.sistema} onChange={(e) => setF({ ...f, sistema: e.target.value })}><option value="">Todos</option>{meta?.systems.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
        <label>Tipo<select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}><option value="">Todos</option>{opts('tipo_projeto', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
      </div></section>
      <ErrorBox error={error} />
      {!data ? <Loading /> : <>
        {data.cards.revisao > 0 && <div className="dev-warn">{data.cards.revisao} projeto(s) integrados a partir de chamados aguardam revisão da equipe. <span className="dev-link" onClick={() => navigate('/dev/fila')}>Abrir fila</span></div>}
        <div className="dev-cards">{cards.map(([k, label, cls, to]) => (
          <div key={k} className={`dev-card ${cls || ''} ${to ? 'click' : ''}`} onClick={() => to && navigate(to)}><span>{label}</span><strong>{data.cards[k]}</strong></div>
        ))}</div>
        <div className="dev-chart-grid">
          <Bars title="Projetos por responsável" rows={c.responsavel} />
          <Bars title="Projetos por setor" rows={c.setor} />
          <Bars title="Projetos por origem" rows={c.origem} />
          <Bars title="Projetos por tipo" rows={c.tipo} />
          <Bars title="Projetos por prioridade" rows={c.prioridade} variant="warn" />
          <Bars title="Projetos por etapa" rows={ETAPAS.map(([, n]) => c.etapa.find((x: any) => x.nome === n)).filter(Boolean)} />
          <Bars title="Entregas por mês" rows={c.entregas_mes} variant="alt" empty="Nenhuma entrega com data de conclusão registrada." />
          <Bars title="Horas trabalhadas por profissional" rows={c.horas_profissional.map((h: any) => ({ nome: h.nome, valor: h.minutos, label: fmtMinutes(h.minutos) }))} variant="alt" empty="Nenhuma hora registrada." />
          <Bars title="Horas trabalhadas por projeto (top 15)" rows={c.horas_projeto.map((h: any) => ({ nome: h.nome, valor: h.minutos, label: fmtMinutes(h.minutos) }))} variant="alt" empty="Nenhuma hora registrada." />
          <Bars title="Tempo médio por etapa" rows={c.tempo_medio_etapa.map((t: any) => ({ nome: `${t.nome} (${t.projetos})`, valor: t.media_segundos, label: fmtDuration(t.media_segundos) }))} empty="Ainda não há intervalos registrados." />
          <section className="dev-panel"><h2>Entregas dentro e fora da previsão</h2>
            <div className="dev-cards"><div className="dev-card good"><span>Dentro da previsão</span><strong>{c.previsao.dentro}</strong></div><div className="dev-card alert"><span>Fora da previsão</span><strong>{c.previsao.fora}</strong></div><div className="dev-card"><span>Sem previsão informada</span><strong>{c.previsao.sem_previsao}</strong></div></div>
          </section>
          <section className="dev-panel"><h2>Evolução dos projetos em {data.ano}</h2>
            <div className="dev-columns">{c.evolucao.map((m: any) => { const max = Math.max(1, ...c.evolucao.map((x: any) => Math.max(x.criados, x.entregues))); return (
              <div key={m.nome} title={`${m.nome}: ${m.criados} criados, ${m.entregues} entregues`}><div className="col"><i style={{ height: (m.criados / max) * 100 + '%' }} /><i className="b" style={{ height: (m.entregues / max) * 100 + '%' }} /></div>{m.nome.slice(5)}</div>); })}</div>
            <p className="dev-small mt-2"><span style={{ color: '#3b82f6' }}>■</span> criados &nbsp; <span style={{ color: '#34d399' }}>■</span> entregues</p>
          </section>
        </div>
      </>}
    </div>
  );
};
