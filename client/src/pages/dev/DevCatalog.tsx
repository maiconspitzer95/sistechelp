import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, Server, BarChart3, Plus, ChevronLeft, Trash2, ExternalLink, Pencil, Download } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  dev, ETAPAS, SIS_SITUACAO, fmtDate, fmtDateTime, fmtMinutes, fmtDuration, today, useDevMeta, PageHead, Loading, Denied, ErrorBox,
  Modal, MultiPick, FileInput, UserSelect,
} from './devShared';
import { ProjectTable, toQuery, useProjectActions } from './DevLists';

// -----------------------------------------------------------------------------
// Registro de Atividades (horas trabalhadas)
// -----------------------------------------------------------------------------
export const DevHoursPage: React.FC = () => {
  const { user } = useAuth();
  const { meta, opts, can } = useDevMeta();
  const [f, setF] = useState<Record<string, string>>({ projeto: '', usuario: '', tipo: '', de: '', ate: '' });
  const [data, setData] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ projeto_id: '', tarefa_id: '', data: today(), horas: 1, minutos: 0, tipo_atividade: '', descricao: '' });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const qs = toQuery(f);
  const load = useCallback(() => { dev.get(`/hours?${qs}`).then(setData).catch((e) => setError(e.message)); }, [qs]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { dev.get('/projects?escopo=meus').then((r) => setProjects(r.projects)).catch(() => undefined); }, []);
  useEffect(() => { setTasks([]); if (form.projeto_id) dev.get(`/projects/${form.projeto_id}/tasks`).then((r) => setTasks(r.tasks)).catch(() => undefined); }, [form.projeto_id]);
  if (meta && !meta.permissions.visualizar) return <Denied />;
  const team = can('ver_equipe') || can('indicadores');
  return (
    <div className="dev dev-page">
      <PageHead icon={<Clock className="w-6 h-6 text-cyan-300" />} title="Registro de Atividades" subtitle="Registro opcional das horas dedicadas a cada projeto. Não é possível registrar datas futuras nem mais de 24 h por dia.">
        {can('exportar') && can('indicadores') && <button className="dev-btn sec" onClick={() => dev.download(`/reports/horas?format=xlsx&${qs}`, 'horas-trabalhadas.xlsx').catch((e) => setError(e.message))}><Download className="w-4 h-4" />Excel</button>}
      </PageHead>
      <ErrorBox error={error} />{ok && <div className="dev-ok">{ok}</div>}
      <section className="dev-panel"><h2>Novo registro</h2>
        <form className="dev-form" onSubmit={async (e) => {
          e.preventDefault(); setError(''); setOk('');
          try { await dev.post('/hours', form); setOk('Atividade registrada.'); setForm({ ...form, descricao: '', tarefa_id: '' }); load(); } catch (err: any) { setError(err.message); }
        }}>
          <label>Projeto<select required value={form.projeto_id} onChange={(e) => setForm({ ...form, projeto_id: e.target.value, tarefa_id: '' })}><option value="">Selecione</option>{projects.filter((p) => !['reprovado', 'cancelado'].includes(p.situacao)).map((p) => <option key={p.id} value={p.id}>{p.protocolo} — {p.titulo}</option>)}</select></label>
          <label>Tarefa<select value={form.tarefa_id} onChange={(e) => setForm({ ...form, tarefa_id: e.target.value })}><option value="">Nenhuma</option>{tasks.map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}</select></label>
          <label>Data<input type="date" required max={today()} value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} /></label>
          <label>Horas<input type="number" min={0} max={24} value={form.horas} onChange={(e) => setForm({ ...form, horas: e.target.value })} /></label>
          <label>Minutos<input type="number" min={0} max={59} value={form.minutos} onChange={(e) => setForm({ ...form, minutos: e.target.value })} /></label>
          <label>Tipo de atividade<select required value={form.tipo_atividade} onChange={(e) => setForm({ ...form, tipo_atividade: e.target.value })}><option value="">Selecione</option>{opts('tipo_atividade').map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
          <label className="full">Descrição<textarea rows={2} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></label>
          <div className="dev-actions full"><button className="dev-btn"><Plus className="w-4 h-4" />Registrar</button></div>
        </form>
        {!projects.length && <p className="dev-hint">Você só pode registrar horas em projetos dos quais participa.</p>}
      </section>
      <section className="dev-panel"><div className="dev-filters">
        <label>Projeto<select value={f.projeto} onChange={(e) => setF({ ...f, projeto: e.target.value })}><option value="">Todos</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.protocolo}</option>)}</select></label>
        {team && <label>Profissional<select value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })}><option value="">Todos</option>{meta?.eligible.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>}
        <label>Tipo<select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}><option value="">Todos</option>{opts('tipo_atividade', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
        <label>De<input type="date" value={f.de} onChange={(e) => setF({ ...f, de: e.target.value })} /></label>
        <label>Até<input type="date" value={f.ate} onChange={(e) => setF({ ...f, ate: e.target.value })} /></label>
      </div></section>
      <section className="dev-panel"><h2>Registros {data && <span className="dev-badge b-media">Total {fmtMinutes(data.total_minutos)}</span>}</h2>
        {!data ? <Loading /> : <div className="dev-table"><table><thead><tr><th>Data</th><th>Profissional</th><th>Projeto</th><th>Tarefa</th><th>Atividade</th><th>Duração</th><th>Descrição</th><th></th></tr></thead>
          <tbody>{data.hours.map((h: any) => <tr key={h.id}><td>{fmtDate(h.data)}</td><td>{h.usuario_nome}</td><td>{h.protocolo} — {h.projeto_titulo}</td><td>{h.tarefa_titulo || '—'}</td><td>{h.tipo_nome || h.tipo_atividade}</td><td>{fmtMinutes(h.minutos)}</td><td className="dev-small">{h.descricao || '—'}</td>
            <td>{h.usuario_id === user?.id && <button className="dev-btn danger sm" aria-label="Excluir registro" onClick={async () => { if (!window.confirm('Excluir este registro de horas?')) return; try { await dev.del(`/hours/${h.id}`); load(); } catch (e: any) { setError(e.message); } }}><Trash2 className="w-3 h-3" /></button>}</td></tr>)}</tbody></table>
          {!data.hours.length && <p className="dev-empty">Nenhum registro.</p>}</div>}
      </section>
    </div>
  );
};

// -----------------------------------------------------------------------------
// Catálogo de Sistemas
// -----------------------------------------------------------------------------
const SystemForm: React.FC<{ initial?: any; onClose: () => void; onDone: (id: string) => void }> = ({ initial, onClose, onDone }) => {
  const { meta } = useDevMeta();
  const [f, setF] = useState<any>(initial || { nome: '', sigla: '', descricao: '', finalidade: '', responsavel_id: '', endereco_acesso: '', repositorio_git: '', tecnologias: '', versao_atual: '', data_implantacao: '', documentacao: '', situacao: 'em_planejamento', setores: [], participantes: [] });
  const [icon, setIcon] = useState<File[]>([]);
  const [error, setError] = useState('');
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={initial ? `Editar ${initial.nome}` : 'Cadastrar sistema'} onClose={onClose} wide>
      <form className="dev-form" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        try {
          if (initial) { await dev.put(`/systems/${initial.id}`, f); onDone(initial.id); }
          else { const r = await dev.upload('/systems', { ...f, anexo_icone: icon.length > 0 }, icon); onDone(r.system.id); }
        } catch (err: any) { setError(err.message); }
      }}>
        <label>Nome<input required maxLength={150} value={f.nome} onChange={set('nome')} /></label>
        <label>Sigla<input maxLength={30} value={f.sigla || ''} onChange={set('sigla')} /></label>
        <label className="full">Descrição<textarea rows={2} value={f.descricao || ''} onChange={set('descricao')} /></label>
        <label className="full">Finalidade<textarea rows={2} value={f.finalidade || ''} onChange={set('finalidade')} /></label>
        <UserSelect label="Responsável técnico" value={f.responsavel_id || ''} onChange={(v) => setF({ ...f, responsavel_id: v })} users={meta?.users || []} placeholder="—" />
        <label>Situação<select value={f.situacao} onChange={set('situacao')}>{Object.entries(SIS_SITUACAO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Endereço de acesso<input value={f.endereco_acesso || ''} onChange={set('endereco_acesso')} placeholder="https://" /></label>
        <label>Repositório Git<input value={f.repositorio_git || ''} onChange={set('repositorio_git')} placeholder="https://servidor/organizacao/repositorio" /></label>
        <p className="dev-warn full">Não informe usuários, senhas ou tokens nos endereços. Credenciais devem ficar no cofre de senhas da T.I., nunca neste cadastro.</p>
        <label>Tecnologias<input value={f.tecnologias || ''} onChange={set('tecnologias')} placeholder="Node.js, React, PostgreSQL" /></label>
        <label>Versão atual<input maxLength={50} value={f.versao_atual || ''} onChange={set('versao_atual')} /></label>
        <label>Data de implantação<input type="date" value={f.data_implantacao || ''} onChange={set('data_implantacao')} /></label>
        <label className="full">Documentação (links ou referência)<textarea rows={2} value={f.documentacao || ''} onChange={set('documentacao')} /></label>
        <div className="full"><MultiPick label="Setores usuários" items={meta?.sectors || []} value={f.setores} onChange={(v) => setF({ ...f, setores: v })} /></div>
        <div className="full"><MultiPick label="Participantes técnicos" items={meta?.users || []} value={f.participantes} onChange={(v) => setF({ ...f, participantes: v })} /></div>
        {!initial && <div className="full"><FileInput files={icon} onChange={(x) => setIcon(x.slice(0, 1))} label="Ícone ou imagem (opcional)" /></div>}
        <ErrorBox error={error} />
        <div className="dev-actions full"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
      </form>
    </Modal>
  );
};

export const DevSystemsPage: React.FC = () => {
  const navigate = useNavigate();
  const { meta, can } = useDevMeta();
  const [rows, setRows] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [sit, setSit] = useState('');
  const [form, setForm] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get('/systems').then((r) => setRows(r.systems)).catch((e) => setError(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  if (meta && !meta.permissions.visualizar) return <Denied />;
  const list = (rows || []).filter((s) => (!sit || s.situacao === sit) && (!q || `${s.nome} ${s.sigla || ''} ${s.tecnologias || ''}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="dev dev-page">
      <PageHead icon={<Server className="w-6 h-6 text-cyan-300" />} title="Catálogo de Sistemas" subtitle="Sistemas desenvolvidos ou mantidos pela T.I. Nenhum sistema é cadastrado automaticamente.">
        {can('catalogo') && <button className="dev-btn" onClick={() => setForm(true)}><Plus className="w-4 h-4" />Cadastrar sistema</button>}
      </PageHead>
      <section className="dev-panel"><div className="dev-filters">
        <label>Pesquisa<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, sigla ou tecnologia" /></label>
        <label>Situação<select value={sit} onChange={(e) => setSit(e.target.value)}><option value="">Todas</option>{Object.entries(SIS_SITUACAO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div></section>
      <ErrorBox error={error} />
      {!rows ? <Loading /> : <div className="dev-cards">{list.map((s) => (
        <div key={s.id} className="dev-card click" onClick={() => navigate(`/dev/sistemas/${s.id}`)} style={{ alignItems: 'flex-start' }}>
          <div className="flex items-center gap-2">{s.icone_anexo_id ? <img className="dev-sistema-icon" src={dev.fileUrl(s.icone_anexo_id)} alt="" /> : <Server className="w-6 h-6 text-cyan-300" />}<b>{s.nome}</b>{s.sigla && <span className="dev-small">({s.sigla})</span>}</div>
          <span className="dev-badge b-etapa mt-1">{SIS_SITUACAO[s.situacao]}</span>
          <span className="dev-small mt-1">Versão {s.versao_atual || '—'} · {s.responsavel_nome || 'sem responsável técnico'}</span>
          <span className="dev-small">{s.projetos} projeto(s), {s.em_andamento} em andamento</span>
          {s.tecnologias && <span className="dev-small">{s.tecnologias}</span>}
        </div>))}
        {!list.length && <p className="dev-empty">Nenhum sistema cadastrado{can('catalogo') ? '. Use “Cadastrar sistema” para registrar os sistemas reais da instituição.' : '.'}</p>}</div>}
      {form && <SystemForm onClose={() => setForm(false)} onDone={(id) => { setForm(false); navigate(`/dev/sistemas/${id}`); }} />}
    </div>
  );
};

export const DevSystemPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useDevMeta();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [ver, setVer] = useState<any>(null);
  const load = useCallback(() => { dev.get(`/systems/${id}`).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { load(); }, [load]);
  const actions = useProjectActions(load);
  if (error && !data) return <div className="dev dev-page"><Denied message={error} /></div>;
  if (!data) return <div className="dev dev-page"><Loading /></div>;
  const s = data.system;
  const url = (u?: string) => (u && /^https?:\/\//i.test(u) ? <a className="dev-link" href={u} target="_blank" rel="noreferrer noopener">{u} <ExternalLink className="inline w-3 h-3" /></a> : u || '—');
  return (
    <div className="dev dev-page">
      <PageHead icon={s.icone_anexo_id ? <img className="dev-sistema-icon" src={dev.fileUrl(s.icone_anexo_id)} alt="" /> : <Server className="w-6 h-6 text-cyan-300" />} title={`${s.nome}${s.sigla ? ` (${s.sigla})` : ''}`} subtitle={SIS_SITUACAO[s.situacao]}>
        <button className="dev-btn sec" onClick={() => navigate('/dev/sistemas')}><ChevronLeft className="w-4 h-4" />Catálogo</button>
        {can('cadastrar') && <button className="dev-btn" onClick={() => navigate(`/dev/novo?sistema=${s.id}&tipo=melhoria`)}><Plus className="w-4 h-4" />Nova melhoria</button>}
        {data.canManage && <button className="dev-btn sec" onClick={() => setEdit(true)}><Pencil className="w-4 h-4" />Editar</button>}
      </PageHead>
      <ErrorBox error={error || actions.error} />
      <div className="dev-two">
        <section className="dev-panel"><h2>Informações</h2>
          <div className="dev-kv">
            <span>Descrição</span><div className="dev-text">{s.descricao || '—'}</div><span>Finalidade</span><div className="dev-text">{s.finalidade || '—'}</div>
            <span>Responsável técnico</span><div>{s.responsavel_nome || '—'}</div><span>Participantes</span><div>{data.participantes.map((p: any) => p.nome).join(', ') || '—'}</div>
            <span>Setores usuários</span><div>{data.setores.map((p: any) => p.nome).join(', ') || '—'}</div>
            <span>Endereço de acesso</span><div>{url(s.endereco_acesso)}</div><span>Repositório Git</span><div>{url(s.repositorio_git)}</div>
            <span>Tecnologias</span><div>{s.tecnologias || '—'}</div><span>Versão atual</span><div>{s.versao_atual || '—'}</div>
            <span>Implantação</span><div>{fmtDate(s.data_implantacao)}</div><span>Documentação</span><div className="dev-text">{s.documentacao || '—'}</div>
          </div></section>
        <section className="dev-panel"><h2>Versões {data.canManage && <button className="dev-btn sm ml-auto" onClick={() => setVer({ versao: '', data: today(), descricao: '', tornar_atual: true })}><Plus className="w-3 h-3" />Versão</button>}</h2>
          <div className="dev-timeline">{data.versions.map((v: any) => <div key={v.id}><small>{fmtDate(v.data)} · {v.usuario_nome || '—'}{v.protocolo ? ` · ${v.protocolo}` : ''}</small><p><b>{v.versao}</b> — {v.descricao || ''}</p></div>)}</div>
          {!data.versions.length && <p className="dev-empty">Nenhuma versão registrada.</p>}</section>
      </div>
      <section className="dev-panel"><h2>Projetos e melhorias vinculados</h2>
        <ProjectTable projects={data.projects} actions={actions} columns={['tipo', 'entrada', 'conclusao']} empty={data.seesAll ? 'Nenhum projeto vinculado.' : 'Nenhum projeto vinculado visível para você.'} /></section>
      <section className="dev-panel"><h2>Entregas</h2>
        <div className="dev-table"><table><thead><tr><th>Data</th><th>Projeto</th><th>Versão</th><th>Tipo</th><th>Descrição</th></tr></thead><tbody>{data.deliveries.map((d: any) => <tr key={d.id}><td>{fmtDate(d.data)}</td><td>{d.protocolo}</td><td>{d.versao}</td><td>{d.tipo}</td><td className="dev-small">{d.descricao}</td></tr>)}</tbody></table>
          {!data.deliveries.length && <p className="dev-empty">Sem entregas.</p>}</div></section>
      <section className="dev-panel"><h2>Documentos</h2>
        {data.attachments.map((x: any) => <div key={x.id} className="dev-small mb-1"><a className="dev-link" href={dev.fileUrl(x.id)} target="_blank" rel="noreferrer">{x.nome_original}</a> · {x.enviado_por_nome} · {fmtDateTime(x.created_at)}</div>)}
        {!data.attachments.length && <p className="dev-empty">Nenhum documento.</p>}
        {data.canManage && <form className="dev-form mt-3" onSubmit={async (e) => { e.preventDefault(); try { await dev.upload(`/systems/${s.id}/attachments`, {}, files); setFiles([]); load(); } catch (err: any) { setError(err.message); } }}>
          <div className="full"><FileInput files={files} onChange={setFiles} /></div><div className="dev-actions full"><button className="dev-btn" disabled={!files.length}>Enviar</button></div></form>}
      </section>
      {edit && <SystemForm initial={{ ...s, responsavel_id: s.responsavel_id || '', data_implantacao: s.data_implantacao || '', setores: data.setores.map((x: any) => x.id), participantes: data.participantes.map((x: any) => x.id) }} onClose={() => setEdit(false)} onDone={() => { setEdit(false); load(); }} />}
      {ver && <Modal title="Registrar versão" onClose={() => setVer(null)}>
        <form className="dev-form" onSubmit={async (e) => { e.preventDefault(); try { await dev.post(`/systems/${s.id}/versions`, ver); setVer(null); load(); } catch (err: any) { setError(err.message); } }}>
          <label>Versão<input required maxLength={50} value={ver.versao} onChange={(e) => setVer({ ...ver, versao: e.target.value })} /></label>
          <label>Data<input type="date" required value={ver.data} onChange={(e) => setVer({ ...ver, data: e.target.value })} /></label>
          <label className="full">Descrição<textarea rows={2} value={ver.descricao} onChange={(e) => setVer({ ...ver, descricao: e.target.value })} /></label>
          <label className="dev-check full"><input type="checkbox" checked={ver.tornar_atual} onChange={(e) => setVer({ ...ver, tornar_atual: e.target.checked })} />Tornar versão atual</label>
          <div className="dev-actions full"><button className="dev-btn">Salvar</button></div>
        </form></Modal>}
      {actions.modals}
    </div>
  );
};

// -----------------------------------------------------------------------------
// Indicadores e relatórios
// -----------------------------------------------------------------------------
const REPORT_LIST: [string, string][] = [
  ['andamento', 'Projetos em andamento'], ['entregues', 'Projetos entregues'], ['responsavel', 'Projetos por responsável'], ['setor', 'Projetos por setor'],
  ['sistema', 'Projetos por sistema'], ['atrasados', 'Projetos atrasados'], ['backlog', 'Backlog'], ['horas', 'Horas trabalhadas'], ['entregas', 'Histórico de entregas'],
  ['produtividade', 'Produtividade da equipe'], ['tempo_etapa', 'Tempo por etapa'],
];
export const DevIndicatorsPage: React.FC = () => {
  const navigate = useNavigate();
  const { meta, can, opts } = useDevMeta();
  const [f, setF] = useState<Record<string, string>>({ de: '', ate: '', responsavel: '', setor: '', origem: '', tipo: '', sistema: '', etapa: '' });
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [report, setReport] = useState<any>(null);
  const [kind, setKind] = useState('andamento');
  const qs = toQuery(f);
  const allowed = !!meta?.permissions.indicadores;
  useEffect(() => { if (allowed) dev.get(`/indicators?${qs}`).then(setData).catch((e) => setError(e.message)); }, [qs, allowed]);
  if (meta && !allowed) return <Denied message="Os indicadores exigem a permissão “Visualizar indicadores”." />;
  const preview = async () => { setError(''); try { setReport(await dev.get(`/reports/${kind}?format=json&${qs}`)); } catch (e: any) { setError(e.message); } };
  const fases = (data?.fases || []).filter((x: any) => x.codigo !== 'solicitacao_recebida');
  return (
    <div className="dev dev-page">
      <PageHead icon={<BarChart3 className="w-6 h-6 text-cyan-300" />} title="Indicadores" subtitle="Tempos calculados a partir dos registros reais de mudança de etapa. Períodos em espera ou suspensos não contam como tempo ativo." />
      <section className="dev-panel"><div className="dev-filters">
        <label>Entrada de<input type="date" value={f.de} onChange={(e) => setF({ ...f, de: e.target.value })} /></label>
        <label>até<input type="date" value={f.ate} onChange={(e) => setF({ ...f, ate: e.target.value })} /></label>
        <label>Responsável<select value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })}><option value="">Todos</option>{meta?.eligible.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
        <label>Setor<select value={f.setor} onChange={(e) => setF({ ...f, setor: e.target.value })}><option value="">Todos</option>{meta?.sectors.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
        <label>Origem<select value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value })}><option value="">Todas</option>{opts('origem', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
        <label>Tipo<select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}><option value="">Todos</option>{opts('tipo_projeto', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
        <label>Sistema<select value={f.sistema} onChange={(e) => setF({ ...f, sistema: e.target.value })}><option value="">Todos</option>{meta?.systems.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
        <label>Etapa<select value={f.etapa} onChange={(e) => setF({ ...f, etapa: e.target.value })}><option value="">Todas</option>{ETAPAS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div></section>
      <ErrorBox error={error} />
      {!data ? <Loading /> : <>
        <div className="dev-cards">{data.summary.filter((s: any) => s.fase !== 'solicitacao_recebida').map((s: any) => (
          <div key={s.fase} className="dev-card"><span>{s.nome} (média)</span><strong style={{ fontSize: 20 }}>{s.media != null ? fmtDuration(s.media) : 'Não registrado'}</strong><small className="dev-small">{s.projetos} projeto(s) com dados</small></div>))}
          <div className="dev-card"><span>Horas registradas</span><strong style={{ fontSize: 20 }}>{fmtMinutes(data.minutos_total)}</strong></div></div>
        <section className="dev-panel"><h2>Tempo por projeto</h2>
          <div className="dev-table"><table><thead><tr><th>Projeto</th><th>Etapa</th>{fases.map((x: any) => <th key={x.codigo}>{x.nome}</th>)}<th>Total até a entrega</th><th>Horas</th></tr></thead>
            <tbody>{data.rows.map((r: any) => <tr key={r.id}><td><span className="dev-link" onClick={() => navigate(`/dev/projetos/${r.id}`)}>{r.protocolo}</span><div className="dev-small">{r.titulo}</div>{r.cadastro_historico && <span className="dev-badge b-baixa">Histórico</span>}</td><td className="dev-small">{r.etapa}{r.situacao !== 'Ativo' ? ` · ${r.situacao}` : ''}</td>
              {fases.map((x: any) => <td key={x.codigo} className="nowrap dev-small">{r[x.codigo] != null ? fmtDuration(r[x.codigo]) : 'Não registrado'}</td>)}<td className="nowrap">{r.total_entrega != null ? fmtDuration(r.total_entrega) : 'Não registrado'}</td><td>{fmtMinutes(r.minutos)}</td></tr>)}</tbody></table>
            {!data.rows.length && <p className="dev-empty">Nenhum projeto para os filtros.</p>}</div></section>
      </>}
      <section className="dev-panel"><h2>Relatórios</h2>
        <div className="dev-filters">
          <label>Relatório<select value={kind} onChange={(e) => { setKind(e.target.value); setReport(null); }}>{REPORT_LIST.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <button className="dev-btn sec" onClick={preview}>Visualizar</button>
          {can('exportar') && <><button className="dev-btn" onClick={() => dev.download(`/reports/${kind}?format=pdf&${qs}`, `desenvolvimento-${kind}.pdf`).catch((e) => setError(e.message))}>PDF</button>
            <button className="dev-btn" onClick={() => dev.download(`/reports/${kind}?format=xlsx&${qs}`, `desenvolvimento-${kind}.xlsx`).catch((e) => setError(e.message))}>Excel</button></>}
        </div>
        <p className="dev-hint">Os relatórios usam os filtros acima.</p>
        {report && <div className="dev-table mt-3"><h3 className="mb-1"><b>{report.title}</b> {report.subtitle && <span className="dev-small">— {report.subtitle}</span>}</h3><table><thead><tr>{report.columns.map(([k, l]: any) => <th key={k}>{l}</th>)}</tr></thead>
          <tbody>{report.rows.map((r: any, i: number) => <tr key={i}>{report.columns.map(([k]: any) => <td key={k} className="dev-small">{String(r[k] ?? '—')}</td>)}</tr>)}</tbody></table>{!report.rows.length && <p className="dev-empty">Nenhum registro.</p>}</div>}
      </section>
    </div>
  );
};
