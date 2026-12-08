import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FolderKanban, ArrowLeft, Pencil, Plus, Trash2, Download, Eye, FileText, Send } from 'lucide-react';
import {
  dev, ETAPAS, ETAPA, SITUACAO, PRIORIDADE, REQ_STATUS, TASK_STATUS, HOMOLOG, PAPEL, fmtDate, fmtDateTime, fmtMinutes, fmtDuration, today, etapaIdx,
  useDevMeta, PageHead, Loading, Denied, ErrorBox, PriorityBadge, StageBadge, Progress, Modal, MultiPick, FileInput, UserSelect,
} from './devShared';
import { useProjectActions } from './DevLists';

const TABS: [string, string][] = [
  ['visao', 'Visão Geral'], ['requisitos', 'Requisitos'], ['reunioes', 'Reuniões'], ['tarefas', 'Tarefas'], ['equipe', 'Equipe'],
  ['documentos', 'Documentos'], ['comunicacao', 'Comunicação'], ['historico', 'Histórico'], ['entregas', 'Entregas'],
];
/** Abas disponíveis no modo visualização (sem requisitos, reuniões, comunicação interna e entregas). */
const TABS_CONSULTA = ['visao', 'tarefas', 'equipe', 'documentos', 'historico'];
const DOC_CAT: Record<string, string> = { requisitos: 'Requisitos', manuais: 'Manuais', atas: 'Atas', diagramas: 'Diagramas', planilhas: 'Planilhas', imagens: 'Imagens', documentos: 'Documentos', outros: 'Outros' };
const FASE_NOME: Record<string, string> = { ...ETAPA, aguardando_informacoes: 'Aguardando informações', suspenso: 'Suspenso', sem_responsavel: 'Sem responsável' };

const Files: React.FC<{ list?: { id: string; nome_original: string }[] | null }> = ({ list }) => (list && list.length ? (
  <div className="flex flex-wrap gap-1 mt-1">{list.map((x) => <a key={x.id} className="dev-badge b-baixa" href={dev.fileUrl(x.id)} target="_blank" rel="noreferrer"><FileText className="w-3 h-3" />{x.nome_original}</a>)}</div>
) : null);

export const DevProjectPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('aba') || 'visao';
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${id}`).then((r) => { setData(r); setError(''); }).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { load(); }, [load]);
  const actions = useProjectActions(load);
  if (error && !data) return <div className="dev dev-page"><Denied message={error} /></div>;
  if (!data) return <div className="dev dev-page"><Loading /></div>;
  const p = data.project;
  const acc = data.access;
  const encerrado = ['reprovado', 'cancelado'].includes(p.situacao);
  const tabs = acc.readOnly ? TABS.filter(([k]) => TABS_CONSULTA.includes(k)) : TABS;
  const tab = tabs.some(([k]) => k === tabParam) ? tabParam : 'visao';
  return (
    <div className="dev dev-page">
      <PageHead icon={<FolderKanban className="w-6 h-6 text-cyan-300" />} title={`${p.protocolo} — ${p.titulo}`} subtitle={`${p.tipo_nome || p.tipo} · origem: ${p.origem_nome || p.origem}${p.chamado_protocolo ? ` · integrado do chamado ${p.chamado_protocolo}` : ''}`}>
        <button className="dev-btn sec" onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4" />Voltar</button>
        {!p.responsavel_id && acc.perms.assumir && !encerrado && p.etapa !== 'entregue' && <button className="dev-btn ok" onClick={() => actions.assume(p)}>Assumir</button>}
        {acc.perms.atribuir && <button className="dev-btn sec" onClick={() => actions.setAssign(p)}>{p.responsavel_id ? 'Transferir' : 'Atribuir'}</button>}
        {acc.perms.priorizar && <button className="dev-btn sec" onClick={() => actions.setPriority(p)}>Prioridade</button>}
        {(acc.canEdit || acc.perms.aprovar) && <button className="dev-btn" onClick={() => actions.setStage(p)}>Etapa / situação</button>}
        {acc.perms.exportar && <button className="dev-btn sec" onClick={() => dev.download(`/reports/projeto?format=pdf&projeto=${p.id}`, `${p.protocolo}.pdf`).catch((e) => actions.setError(e.message))}>PDF</button>}
      </PageHead>
      <ErrorBox error={actions.error || error} />
      {p.revisao_pendente && <div className="dev-warn">Projeto integrado a partir de chamado: {p.revisao_motivo || 'revise etapa e dados.'} {acc.canEdit && <button className="dev-btn sm ml-2" onClick={async () => { await dev.put(`/projects/${p.id}`, { ...editable(p, data.setores), revisao_pendente: false }).catch((e) => actions.setError(e.message)); load(); }}>Marcar como revisado</button>}</div>}
      <section className="dev-panel">
        <div className="dev-timeline-steps flex flex-wrap gap-1">{ETAPAS.map(([k, v]) => (
          <span key={k} className={`dev-badge ${k === p.etapa ? (k === 'entregue' ? 'b-entregue' : 'b-etapa') : etapaIdx(k) < etapaIdx(p.etapa) ? 'b-baixa' : ''}`} style={k === p.etapa ? { outline: '2px solid #60a5fa' } : { opacity: etapaIdx(k) < etapaIdx(p.etapa) ? 0.9 : 0.45 }}>{v}</span>
        ))}{p.situacao !== 'ativo' && <span className={`dev-badge b-sit-${p.situacao}`}>{SITUACAO[p.situacao]}</span>}</div>
      </section>
      <div className="dev-tabs">{tabs.map(([k, v]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setParams({ aba: k }, { replace: true })}>{v}</button>)}</div>
      {tab === 'visao' && <OverviewTab data={data} reload={load} />}
      {tab === 'requisitos' && <RequirementsTab project={p} acc={acc} />}
      {tab === 'reunioes' && <MeetingsTab project={p} acc={acc} />}
      {tab === 'tarefas' && <TasksTab project={p} acc={acc} reload={load} />}
      {tab === 'equipe' && <TeamTab data={data} reload={load} openAdd={() => actions.setMember(p)} />}
      {tab === 'documentos' && <DocumentsTab project={p} acc={acc} />}
      {tab === 'comunicacao' && <MessagesTab project={p} acc={acc} />}
      {tab === 'historico' && <HistoryTab project={p} />}
      {tab === 'entregas' && <DeliveriesTab project={p} acc={acc} reload={load} />}
      {actions.modals}
    </div>
  );
};

const editable = (p: any, setores: any[]) => ({
  versao: p.versao, titulo: p.titulo, descricao: p.descricao || '', objetivo: p.objetivo || '', beneficios: p.beneficios || '', processo_atual: p.processo_atual || '',
  problemas: p.problemas || '', funcionalidades: p.funcionalidades || '', origem: p.origem, tipo: p.tipo, complexidade: p.complexidade || '',
  setor_solicitante_id: p.setor_solicitante_id || '', sistema_id: p.sistema_id || '', data_inicio_real: p.data_inicio_real || '', previsao_entrega: p.previsao_entrega || '',
  data_conclusao_real: p.data_conclusao_real || '', observacoes_internas: p.observacoes_internas || '', estimativa_horas: p.estimativa_horas ?? '', setores: setores.map((s) => s.id),
});

// -----------------------------------------------------------------------------
const OverviewTab: React.FC<{ data: any; reload: () => void }> = ({ data, reload }) => {
  const { meta, opts } = useDevMeta();
  const p = data.project;
  const [edit, setEdit] = useState<any>(null);
  const [error, setError] = useState('');
  const [times, setTimes] = useState<any>(null);
  useEffect(() => { dev.get(`/projects/${p.id}/times`).then(setTimes).catch(() => setTimes(null)); }, [p.id, p.versao]);
  const kv: [string, React.ReactNode][] = [
    ['Etapa', <StageBadge etapa={p.etapa} situacao={p.situacao} />], ['Prioridade', <><PriorityBadge value={p.prioridade} manual={p.prioridade_manual} />{p.prioridade_pontuacao != null && <span className="dev-small ml-2">{Number(p.prioridade_pontuacao)} pts</span>}</>],
    ['Responsável', p.responsavel_nome || 'Sem responsável'], ['Participantes', p.participantes || '—'], ['Solicitante', p.solicitante_nome || '—'],
    ['Setor solicitante', p.setor_nome || '—'], ['Setores beneficiados', p.setores_beneficiados || '—'], ['Sistema', p.sistema_nome || '—'],
    ['Complexidade', p.complexidade_nome || 'Não avaliada'], ['Esforço estimado', p.estimativa_horas != null ? `${Number(p.estimativa_horas)} h` : '—'],
    ...(data.access.readOnly ? [] : [['Horas trabalhadas', fmtMinutes(data.minutos)] as [string, React.ReactNode]]), ['Tarefas', `${data.tasks.concluidas}/${data.tasks.total} concluídas`],
    ['Cadastro', fmtDateTime(p.created_at)], ['Início real', fmtDate(p.data_inicio_real)], ['Previsão de entrega', <>{fmtDate(p.previsao_entrega)}{p.atrasado && <span className="dev-badge b-atraso ml-2">Atrasado</span>}</>],
    ['Conclusão real', fmtDate(p.data_conclusao_real)], ['Canal', p.canal === 'portal' ? 'Portal do colaborador' : p.canal === 'chamado' ? 'Integrado de chamado' : 'Cadastro interno'],
  ];
  const sum = (tipo: string, fase: string) => times?.summary.find((s: any) => s.tipo === tipo && s.fase === fase);
  return (
    <div className="dev-two">
      <section className="dev-panel">
        <h2>Dados do projeto {data.access.canEdit && !edit && <button className="dev-btn sec sm ml-auto" onClick={() => setEdit(editable(p, data.setores))}><Pencil className="w-3 h-3" />Editar</button>}</h2>
        {!edit ? <>
          <div className="mb-3"><Progress value={p.progresso} /></div>
          <div className="dev-kv">{kv.map(([k, v]) => <React.Fragment key={k}><span>{k}</span><div>{v}</div></React.Fragment>)}</div>
          {[['Descrição', p.descricao], ['Objetivo', p.objetivo], ['Benefícios esperados', p.beneficios], ['Processo atual', p.processo_atual], ['Problemas enfrentados', p.problemas], ['Funcionalidades desejadas', p.funcionalidades], ['Observações internas', p.observacoes_internas]]
            .filter(([, v]) => v).map(([k, v]) => <div key={k} className="mt-3"><h3 className="dev-small">{k}</h3><p className="dev-text">{v}</p></div>)}
        </> : (
          <form className="dev-form" onSubmit={async (e) => {
            e.preventDefault(); setError('');
            try { await dev.put(`/projects/${p.id}`, edit); setEdit(null); reload(); } catch (err: any) { setError(err.message); }
          }}>
            <ErrorBox error={error} />
            <label className="full">Nome<input value={edit.titulo} onChange={(e) => setEdit({ ...edit, titulo: e.target.value })} required /></label>
            {[['descricao', 'Descrição'], ['objetivo', 'Objetivo'], ['beneficios', 'Benefícios'], ['processo_atual', 'Processo atual'], ['problemas', 'Problemas enfrentados'], ['funcionalidades', 'Funcionalidades desejadas'], ['observacoes_internas', 'Observações internas']].map(([k, l]) => (
              <label key={k} className="full">{l}<textarea rows={3} value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></label>))}
            <label>Origem<select value={edit.origem} onChange={(e) => setEdit({ ...edit, origem: e.target.value })}>{opts('origem', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}{!o.ativo ? ' (inativa)' : ''}</option>)}</select></label>
            <label>Tipo<select value={edit.tipo} onChange={(e) => setEdit({ ...edit, tipo: e.target.value })}>{opts('tipo_projeto', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}{!o.ativo ? ' (inativo)' : ''}</option>)}</select></label>
            <label>Complexidade<select value={edit.complexidade} onChange={(e) => setEdit({ ...edit, complexidade: e.target.value })}><option value="">Não avaliada</option>{opts('complexidade', true).map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
            <label>Setor solicitante<select value={edit.setor_solicitante_id} onChange={(e) => setEdit({ ...edit, setor_solicitante_id: e.target.value })}><option value="">—</option>{meta?.sectors.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
            <label>Sistema<select value={edit.sistema_id} onChange={(e) => setEdit({ ...edit, sistema_id: e.target.value })}><option value="">Nenhum</option>{meta?.systems.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
            <label>Esforço estimado (h)<input type="number" min={0} step="0.5" value={edit.estimativa_horas} onChange={(e) => setEdit({ ...edit, estimativa_horas: e.target.value })} /></label>
            <label>Início real<input type="date" value={edit.data_inicio_real} onChange={(e) => setEdit({ ...edit, data_inicio_real: e.target.value })} /></label>
            <label>Previsão de entrega<input type="date" value={edit.previsao_entrega} onChange={(e) => setEdit({ ...edit, previsao_entrega: e.target.value })} /></label>
            {edit.previsao_entrega !== (p.previsao_entrega || '') && <label className="full">Motivo da alteração do prazo<input value={edit.justificativa_prazo || ''} onChange={(e) => setEdit({ ...edit, justificativa_prazo: e.target.value })} /></label>}
            {p.etapa === 'entregue' && <label>Conclusão real<input type="date" value={edit.data_conclusao_real} onChange={(e) => setEdit({ ...edit, data_conclusao_real: e.target.value })} /></label>}
            <div className="full"><MultiPick label="Setores beneficiados" items={meta?.sectors || []} value={edit.setores} onChange={(v) => setEdit({ ...edit, setores: v })} /></div>
            <div className="dev-actions full"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={() => setEdit(null)}>Cancelar</button></div>
          </form>
        )}
      </section>
      <div className="flex flex-col gap-4">
        <section className="dev-panel"><h2>Próximas tarefas</h2>
          {data.nextTasks.map((t: any) => <div key={t.id} className="dev-small mb-1"><b>{t.titulo}</b> · {TASK_STATUS[t.status]} · {t.responsavel_nome || 'sem responsável'} · prazo {fmtDate(t.prazo)}</div>)}
          {!data.nextTasks.length && <p className="dev-empty">Nenhuma tarefa pendente.</p>}</section>
        {!data.access.readOnly && <section className="dev-panel"><h2>Próximas reuniões</h2>
          {data.nextMeetings.map((m: any) => <div key={m.id} className="dev-small mb-1"><b>{m.titulo}</b> · {fmtDate(m.data)} {m.hora ? String(m.hora).slice(0, 5) : ''}</div>)}
          {!data.nextMeetings.length && <p className="dev-empty">Nenhuma reunião agendada.</p>}</section>}
        <section className="dev-panel"><h2>Tempos do projeto</h2>
          {!times ? <Loading /> : <>
            {times.cadastro_historico && <p className="dev-hint mb-2">Projeto histórico: tempos anteriores ao cadastro não foram registrados.</p>}
            <div className="dev-kv">{ETAPAS.filter(([k]) => k !== 'entregue').map(([k, v]) => { const s = sum('etapa', k); return <React.Fragment key={k}><span>{v}</span><div>{s ? <>{fmtDuration(s.segundos)}{s.em_curso && <span className="dev-small"> (em curso)</span>}</> : 'Não registrado'}</div></React.Fragment>; })}
              <span>Aguardando informações</span><div>{sum('situacao', 'aguardando_informacoes') ? fmtDuration(sum('situacao', 'aguardando_informacoes').segundos) : '—'}</div>
              <span>Suspenso</span><div>{sum('situacao', 'suspenso') ? fmtDuration(sum('situacao', 'suspenso').segundos) : '—'}</div>
              <span>Sem responsável</span><div>{sum('sem_responsavel', 'sem_responsavel') ? fmtDuration(sum('sem_responsavel', 'sem_responsavel').segundos) : '—'}</div>
              <span>Horas trabalhadas</span><div>{fmtMinutes(times.minutos_trabalhados)}</div></div>
            <p className="dev-hint mt-2">O tempo de etapa não conta períodos em espera ou suspensão.</p>
          </>}</section>
        {data.evaluations.length > 0 && <section className="dev-panel"><h2>Avaliações de prioridade</h2>
          {data.evaluations.map((a: any) => <div key={a.id} className="dev-small mb-1">{fmtDateTime(a.created_at)} · {a.usuario_nome} · <b>{Number(a.pontuacao)} pts</b> → {PRIORIDADE[a.classificacao]}</div>)}</section>}
      </div>
    </div>
  );
};

// -----------------------------------------------------------------------------
const RequirementsTab: React.FC<{ project: any; acc: any }> = ({ project, acc }) => {
  const { meta } = useDevMeta();
  const [rows, setRows] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${project.id}/requirements`).then((r) => setRows(r.requirements)).catch((e) => setError(e.message)); }, [project.id]);
  useEffect(() => { load(); }, [load]);
  const blank = { titulo: '', descricao: '', prioridade: 'media', responsavel_id: '', status: 'em_levantamento', criterios_aceitacao: '', observacoes: '' };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    try {
      if (form.id) await dev.put(`/projects/${project.id}/requirements/${form.id}`, form);
      else await dev.upload(`/projects/${project.id}/requirements`, form, files);
      setForm(null); setFiles([]); load();
    } catch (err: any) { setError(err.message); }
  };
  return (
    <section className="dev-panel">
      <h2>Requisitos {acc.canContribute && <button className="dev-btn sm ml-auto" onClick={() => setForm({ ...blank })}><Plus className="w-3 h-3" />Novo requisito</button>}</h2>
      <ErrorBox error={error} />
      {!rows ? <Loading /> : <div className="dev-table"><table>
        <thead><tr><th>Código</th><th>Requisito</th><th>Prioridade</th><th>Responsável</th><th>Status</th><th>Critérios de aceitação</th><th></th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}>
          <td className="nowrap"><b>{r.codigo}</b></td><td><b>{r.titulo}</b>{r.descricao && <div className="dev-small dev-text">{r.descricao}</div>}<Files list={r.anexos} /></td>
          <td><PriorityBadge value={r.prioridade} /></td><td>{r.responsavel_nome || '—'}</td><td><span className="dev-badge b-etapa">{REQ_STATUS[r.status]}</span></td>
          <td className="dev-small dev-text">{r.criterios_aceitacao || '—'}</td>
          <td>{acc.canContribute && <button className="dev-btn sec sm" onClick={() => setForm({ ...blank, ...r, responsavel_id: r.responsavel_id || '' })}>Editar</button>}</td>
        </tr>)}</tbody></table>{!rows.length && <p className="dev-empty">Nenhum requisito registrado.</p>}</div>}
      {form && <Modal title={form.id ? `Editar ${form.codigo}` : 'Novo requisito'} onClose={() => setForm(null)}>
        <form className="dev-form" onSubmit={save}>
          <label className="full">Título<input required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} /></label>
          <label className="full">Descrição<textarea rows={3} value={form.descricao || ''} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></label>
          <label>Prioridade<select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })}>{Object.entries(PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{Object.entries(REQ_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <UserSelect label="Responsável" value={form.responsavel_id} onChange={(v) => setForm({ ...form, responsavel_id: v })} users={meta?.users || []} placeholder="—" />
          <label className="full">Critérios de aceitação<textarea rows={3} value={form.criterios_aceitacao || ''} onChange={(e) => setForm({ ...form, criterios_aceitacao: e.target.value })} /></label>
          <label className="full">Observações<textarea rows={2} value={form.observacoes || ''} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} /></label>
          {!form.id && <div className="full"><FileInput files={files} onChange={setFiles} /></div>}
          <ErrorBox error={error} />
          <div className="dev-actions full"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={() => setForm(null)}>Cancelar</button></div>
        </form>
      </Modal>}
    </section>
  );
};

// -----------------------------------------------------------------------------
export const MeetingForm: React.FC<{ project: { id: string }; initial?: any; defaultDate?: string; onClose: () => void; onDone: () => void }> = ({ project, initial, defaultDate, onClose, onDone }) => {
  const { meta } = useDevMeta();
  const [f, setF] = useState<any>(initial ? {
    ...initial, data: String(initial.data).slice(0, 10), hora: initial.hora ? String(initial.hora).slice(0, 5) : '', hora_fim: initial.hora_fim ? String(initial.hora_fim).slice(0, 5) : '', participantes: (initial.participantes || []).map((x: any) => x.id),
    pendencias: (initial.pendencias || []).map((x: any) => ({ ...x, prazo: x.prazo ? String(x.prazo).slice(0, 10) : '', responsavel_id: x.responsavel_id || '' })),
    proxima_reuniao: initial.proxima_reuniao ? String(initial.proxima_reuniao).slice(0, 16) : '',
  } : { titulo: '', data: defaultDate || today(), hora: '', hora_fim: '', observacoes_participantes: '', local: '', pauta: '', ata: '', decisoes: '', situacao: 'agendada', proxima_reuniao: '', participantes: [], pendencias: [] });
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const set = (k: string, v: any) => setF({ ...f, [k]: v });
  return (
    <Modal title={initial ? 'Editar reunião' : 'Nova reunião'} onClose={onClose} wide>
      <form className="dev-form" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        try {
          if (initial) await dev.put(`/projects/${project.id}/meetings/${initial.id}`, f);
          else await dev.upload(`/projects/${project.id}/meetings`, f, files);
          onDone();
        } catch (err: any) { setError(err.message); }
      }}>
        <label className="full">Título<input required value={f.titulo} onChange={(e) => set('titulo', e.target.value)} /></label>
        <label>Data<input type="date" required value={f.data} onChange={(e) => set('data', e.target.value)} /></label>
        <label>Horário de início<input type="time" value={f.hora} onChange={(e) => set('hora', e.target.value)} /></label>
        <label>Término previsto<input type="time" value={f.hora_fim || ''} min={f.hora || undefined} onChange={(e) => set('hora_fim', e.target.value)} /></label>
        <label>Local ou link<input value={f.local || ''} onChange={(e) => set('local', e.target.value)} /></label>
        <label>Situação<select value={f.situacao} onChange={(e) => set('situacao', e.target.value)}><option value="agendada">Agendada</option><option value="realizada">Realizada</option><option value="cancelada">Cancelada</option></select></label>
        {f.situacao === 'cancelada' && initial?.situacao !== 'cancelada' && <label className="full">Motivo do cancelamento<input required value={f.motivo_cancelamento || ''} onChange={(e) => set('motivo_cancelamento', e.target.value)} /></label>}
        <div className="full"><MultiPick label="Participantes" items={meta?.users || []} value={f.participantes} onChange={(v) => set('participantes', v)} /></div>
        <label className="full">Pauta<textarea rows={2} value={f.pauta || ''} onChange={(e) => set('pauta', e.target.value)} /></label>
        <label className="full">Observações aos participantes <span className="dev-small">(visíveis aos convidados)</span><textarea rows={2} value={f.observacoes_participantes || ''} onChange={(e) => set('observacoes_participantes', e.target.value)} /></label>
        <label className="full">Ata / resumo<textarea rows={4} value={f.ata || ''} onChange={(e) => set('ata', e.target.value)} /></label>
        <label className="full">Decisões tomadas<textarea rows={2} value={f.decisoes || ''} onChange={(e) => set('decisoes', e.target.value)} /></label>
        <div className="full"><h3 className="dev-small mb-1">Pendências</h3>
          {f.pendencias.map((pd: any, i: number) => (
            <div key={i} className="flex gap-2 mb-1 items-end flex-wrap">
              <label style={{ flex: 2 }}>Descrição<input value={pd.descricao} disabled={!!pd.tarefa_id} onChange={(e) => set('pendencias', f.pendencias.map((x: any, j: number) => j === i ? { ...x, descricao: e.target.value } : x))} /></label>
              <label style={{ flex: 1 }}>Responsável<select value={pd.responsavel_id} disabled={!!pd.tarefa_id} onChange={(e) => set('pendencias', f.pendencias.map((x: any, j: number) => j === i ? { ...x, responsavel_id: e.target.value } : x))}><option value="">—</option>{meta?.users.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
              <label>Prazo<input type="date" value={pd.prazo} disabled={!!pd.tarefa_id} onChange={(e) => set('pendencias', f.pendencias.map((x: any, j: number) => j === i ? { ...x, prazo: e.target.value } : x))} /></label>
              {pd.tarefa_id ? <span className="dev-badge b-entregue">Virou tarefa</span> : <button type="button" className="dev-btn danger sm" onClick={() => set('pendencias', f.pendencias.filter((_: any, j: number) => j !== i))}>×</button>}
            </div>))}
          <button type="button" className="dev-btn sec sm" onClick={() => set('pendencias', [...f.pendencias, { descricao: '', responsavel_id: '', prazo: '' }])}><Plus className="w-3 h-3" />Pendência</button>
        </div>
        <label>Próxima reunião<input type="datetime-local" value={f.proxima_reuniao || ''} onChange={(e) => set('proxima_reuniao', e.target.value)} /></label>
        {!initial && <div className="full"><FileInput files={files} onChange={setFiles} /></div>}
        <ErrorBox error={error} />
        <div className="dev-actions full"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={onClose}>Cancelar</button></div>
      </form>
    </Modal>
  );
};

const RESP_LABEL: Record<string, [string, string]> = { aguardando: ['Aguardando confirmação', 'b-etapa'], confirmado: ['Confirmado', 'b-entregue'], recusado: ['Recusado', 'b-sit-cancelado'] };
/** Situação de presença de cada convidado (a leitura da notificação não conta como confirmação). */
export const Attendance: React.FC<{ list?: any[] }> = ({ list }) => {
  const rows = list || [];
  if (!rows.length) return <p className="dev-small">Participantes: —</p>;
  const count = (r: string) => rows.filter((x) => (x.resposta || 'aguardando') === r).length;
  return (
    <div className="mt-1">
      <p className="dev-small">Participantes: {count('confirmado')} confirmado(s) · {count('recusado')} recusado(s) · {count('aguardando')} aguardando</p>
      <div className="flex flex-wrap gap-1 mt-1">{rows.map((x) => {
        const [label, cls] = RESP_LABEL[x.resposta || 'aguardando'];
        return <span key={x.id} className={`dev-badge ${cls}`} title={`${label}${x.respondido_em ? ' em ' + fmtDateTime(x.respondido_em) : ''}${x.justificativa ? ' — ' + x.justificativa : ''}`}>{x.nome}: {label}{x.justificativa ? ' ⓘ' : ''}</span>;
      })}</div>
      {rows.filter((x) => x.resposta === 'recusado' && x.justificativa).map((x) => <p key={x.id} className="dev-small mt-1">• {x.nome} não poderá participar: {x.justificativa}</p>)}
    </div>
  );
};

const MeetingsTab: React.FC<{ project: any; acc: any }> = ({ project, acc }) => {
  const [rows, setRows] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${project.id}/meetings`).then((r) => setRows(r.meetings)).catch((e) => setError(e.message)); }, [project.id]);
  useEffect(() => { load(); }, [load]);
  const toTask = async (m: any, pd: any) => { setError(''); try { await dev.post(`/projects/${project.id}/meetings/${m.id}/pending/${pd.id}/task`); load(); } catch (e: any) { setError(e.message); } };
  return (
    <section className="dev-panel">
      <h2>Reuniões {acc.canContribute && <button className="dev-btn sm ml-auto" onClick={() => setForm('new')}><Plus className="w-3 h-3" />Nova reunião</button>}</h2>
      <ErrorBox error={error} />
      {!rows ? <Loading /> : rows.map((m) => (
        <div key={m.id} className="dev-panel" style={{ background: 'rgba(15,23,42,.35)' }}>
          <h3 className="flex items-center gap-2 flex-wrap"><b>{m.titulo}</b><span className={`dev-badge ${m.situacao === 'realizada' ? 'b-entregue' : m.situacao === 'cancelada' ? 'b-sit-cancelado' : 'b-etapa'}`}>{m.situacao}</span>
            <span className="dev-small">{fmtDate(m.data)} {m.hora ? String(m.hora).slice(0, 5) : ''}{m.hora_fim ? `–${String(m.hora_fim).slice(0, 5)}` : ''} {m.local ? `· ${m.local}` : ''}</span>
            {acc.canContribute && <button className="dev-btn sec sm ml-auto" onClick={() => setForm(m)}>Editar</button>}</h3>
          <Attendance list={m.participantes} />
          {m.observacoes_participantes && <p className="dev-text mt-1"><b>Observações aos participantes:</b> {m.observacoes_participantes}</p>}
          {m.pauta && <p className="dev-text mt-1"><b>Pauta:</b> {m.pauta}</p>}
          {m.ata && <p className="dev-text mt-1"><b>Ata:</b> {m.ata}</p>}
          {m.decisoes && <p className="dev-text mt-1"><b>Decisões:</b> {m.decisoes}</p>}
          {m.motivo_cancelamento && <p className="dev-small mt-1">Motivo do cancelamento: {m.motivo_cancelamento}</p>}
          {(m.pendencias || []).length > 0 && <div className="mt-2"><b className="dev-small">Pendências</b>{m.pendencias.map((pd: any) => (
            <div key={pd.id} className="dev-small flex gap-2 items-center mt-1">• {pd.descricao} · {pd.responsavel_nome || 'sem responsável'} · {fmtDate(pd.prazo)}
              {pd.tarefa_id ? <span className="dev-badge b-entregue">Tarefa criada</span> : acc.canContribute && <button className="dev-btn sec sm" onClick={() => toTask(m, pd)}>Transformar em tarefa</button>}</div>))}</div>}
          <Files list={m.anexos} />
        </div>
      ))}
      {rows && !rows.length && <p className="dev-empty">Nenhuma reunião registrada.</p>}
      {form && <MeetingForm project={project} initial={form === 'new' ? undefined : form} onClose={() => setForm(null)} onDone={() => { setForm(null); load(); }} />}
    </section>
  );
};

// -----------------------------------------------------------------------------
const TasksTab: React.FC<{ project: any; acc: any; reload: () => void }> = ({ project, acc, reload }) => {
  const { meta } = useDevMeta();
  const [rows, setRows] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${project.id}/tasks`).then((r) => setRows(r.tasks)).catch((e) => setError(e.message)); }, [project.id]);
  useEffect(() => { load(); }, [load]);
  const after = () => { load(); reload(); };
  const quick = async (t: any, status: string, checklist?: any[]) => {
    setError('');
    try { await dev.put(`/projects/${project.id}/tasks/${t.id}`, { somente_status: true, status, checklist }); after(); } catch (e: any) { setError(e.message); }
  };
  const blank = { titulo: '', descricao: '', responsavel_id: '', prioridade: 'media', data_inicio: '', prazo: '', peso: 1, status: 'pendente', observacoes: '', dependencias: [], checklist: [] };
  return (
    <section className="dev-panel">
      <h2>Tarefas {acc.canContribute && <button className="dev-btn sm ml-auto" onClick={() => setForm({ ...blank })}><Plus className="w-3 h-3" />Nova tarefa</button>}</h2>
      <div className="mb-3"><Progress value={project.progresso} /><p className="dev-hint">Progresso calculado pelo peso das tarefas concluídas. Concluir todas as tarefas não entrega o projeto.</p></div>
      <ErrorBox error={error} />
      {!rows ? <Loading /> : <div className="dev-table"><table>
        <thead><tr><th>Tarefa</th><th>Responsável</th><th>Prioridade</th><th>Prazo</th><th>Peso</th><th>Status</th><th>Checklist</th><th>Horas</th><th></th></tr></thead>
        <tbody>{rows.map((t) => (
          <tr key={t.id}>
            <td><b>{t.titulo}</b>{t.descricao && <div className="dev-small dev-text">{t.descricao}</div>}
              {(t.dependencias || []).length > 0 && <div className="dev-small">Depende de: {t.dependencias.map((d: any) => `${d.titulo} (${TASK_STATUS[d.status]})`).join(', ')}</div>}</td>
            <td>{t.responsavel_nome || '—'}</td><td><PriorityBadge value={t.prioridade} /></td>
            <td className="nowrap">{fmtDate(t.prazo)}{t.prazo && t.prazo < today() && t.status !== 'concluida' && <span className="dev-badge b-atraso ml-1">Atrasada</span>}</td>
            <td>{t.peso}</td>
            <td>{acc.canContribute ? <select value={t.status} onChange={(e) => quick(t, e.target.value)}>{Object.entries(TASK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select> : TASK_STATUS[t.status]}</td>
            <td className="dev-small">{(t.checklist || []).map((k: any, i: number) => (
              <label key={k.id} className="dev-check"><input type="checkbox" checked={k.concluido} disabled={!acc.canContribute} onChange={() => quick(t, t.status, t.checklist.map((x: any, j: number) => j === i ? { ...x, concluido: !x.concluido } : x))} />{k.texto}</label>))}</td>
            <td>{fmtMinutes(t.minutos)}</td>
            <td><div className="dev-actions" style={{ flexWrap: 'nowrap' }}>{acc.canContribute && <>
              <button className="dev-btn sec sm" onClick={() => setForm({ ...blank, ...t, responsavel_id: t.responsavel_id || '', data_inicio: t.data_inicio || '', prazo: t.prazo || '', dependencias: (t.dependencias || []).map((d: any) => d.id), checklist: t.checklist || [] })}>Editar</button>
              <button className="dev-btn danger sm" aria-label="Remover tarefa" onClick={async () => { const motivo = window.prompt('Motivo da remoção da tarefa (as horas registradas são preservadas):'); if (motivo === null) return; try { await dev.del(`/projects/${project.id}/tasks/${t.id}`, { motivo }); after(); } catch (e: any) { setError(e.message); } }}><Trash2 className="w-3 h-3" /></button></>}
            </div></td>
          </tr>))}</tbody></table>{!rows.length && <p className="dev-empty">Nenhuma tarefa cadastrada.</p>}</div>}
      {form && <Modal title={form.id ? 'Editar tarefa' : 'Nova tarefa'} onClose={() => setForm(null)} wide>
        <form className="dev-form" onSubmit={async (e) => {
          e.preventDefault(); setError('');
          try { if (form.id) await dev.put(`/projects/${project.id}/tasks/${form.id}`, form); else await dev.post(`/projects/${project.id}/tasks`, form); setForm(null); after(); } catch (err: any) { setError(err.message); }
        }}>
          <label className="full">Título<input required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} /></label>
          <label className="full">Descrição<textarea rows={3} value={form.descricao || ''} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></label>
          <UserSelect label="Responsável" value={form.responsavel_id} onChange={(v) => setForm({ ...form, responsavel_id: v })} users={meta?.users || []} placeholder="—" />
          <label>Prioridade<select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })}>{Object.entries(PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Início<input type="date" value={form.data_inicio} onChange={(e) => setForm({ ...form, data_inicio: e.target.value })} /></label>
          <label>Prazo<input type="date" value={form.prazo} onChange={(e) => setForm({ ...form, prazo: e.target.value })} /></label>
          <label>Peso (1 a 100)<input type="number" min={1} max={100} value={form.peso} onChange={(e) => setForm({ ...form, peso: e.target.value })} /></label>
          <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{Object.entries(TASK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <div className="full"><MultiPick label="Depende de" items={(rows || []).filter((t) => t.id !== form.id).map((t) => ({ id: t.id, nome: t.titulo }))} value={form.dependencias} onChange={(v) => setForm({ ...form, dependencias: v })} /></div>
          <div className="full"><h3 className="dev-small mb-1">Checklist</h3>
            {form.checklist.map((k: any, i: number) => <div key={i} className="flex gap-2 mb-1 items-center">
              <input type="checkbox" checked={!!k.concluido} onChange={() => setForm({ ...form, checklist: form.checklist.map((x: any, j: number) => j === i ? { ...x, concluido: !x.concluido } : x) })} />
              <input style={{ flex: 1 }} value={k.texto} onChange={(e) => setForm({ ...form, checklist: form.checklist.map((x: any, j: number) => j === i ? { ...x, texto: e.target.value } : x) })} />
              <button type="button" className="dev-btn danger sm" onClick={() => setForm({ ...form, checklist: form.checklist.filter((_: any, j: number) => j !== i) })}>×</button></div>)}
            <button type="button" className="dev-btn sec sm" onClick={() => setForm({ ...form, checklist: [...form.checklist, { texto: '', concluido: false }] })}><Plus className="w-3 h-3" />Item</button></div>
          <label className="full">Observações<textarea rows={2} value={form.observacoes || ''} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} /></label>
          <ErrorBox error={error} />
          <div className="dev-actions full"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={() => setForm(null)}>Cancelar</button></div>
        </form>
      </Modal>}
    </section>
  );
};

// -----------------------------------------------------------------------------
const TeamTab: React.FC<{ data: any; reload: () => void; openAdd: () => void }> = ({ data, reload, openAdd }) => {
  const [error, setError] = useState('');
  const p = data.project;
  const active = data.team.filter((m: any) => m.ativo);
  const past = data.team.filter((m: any) => !m.ativo);
  return (
    <section className="dev-panel">
      <h2>Equipe {data.access.canEdit && <button className="dev-btn sm ml-auto" onClick={openAdd}><Plus className="w-3 h-3" />Adicionar participante</button>}</h2>
      <ErrorBox error={error} />
      <div className="dev-kv mb-3"><span>Responsável principal</span><div><b>{p.responsavel_nome || 'Sem responsável'}</b></div><span>Solicitante</span><div>{p.solicitante_nome || '—'}</div></div>
      <div className="dev-table"><table><thead><tr><th>Participante</th><th>Papel</th><th>Desde</th><th>Adicionado por</th><th></th></tr></thead>
        <tbody>{active.map((m: any) => <tr key={m.id}><td>{m.nome}</td><td>{PAPEL[m.papel]}</td><td>{fmtDateTime(m.created_at)}</td><td>{m.adicionado_por_nome || '—'}</td>
          <td>{data.access.canEdit && <button className="dev-btn danger sm" onClick={async () => { const motivo = window.prompt('Motivo da remoção (opcional):'); if (motivo === null) return; try { await dev.del(`/projects/${p.id}/team/${m.id}`, { motivo }); reload(); } catch (e: any) { setError(e.message); } }}>Remover</button>}</td></tr>)}</tbody></table>
        {!active.length && <p className="dev-empty">Nenhum participante além do responsável.</p>}</div>
      {past.length > 0 && <><h3 className="dev-small mt-4 mb-1">Participações anteriores (histórico preservado)</h3>
        <div className="dev-table"><table><tbody>{past.map((m: any) => <tr key={m.id}><td>{m.nome}</td><td>{PAPEL[m.papel]}</td><td>{fmtDateTime(m.created_at)} → {fmtDateTime(m.removido_em)}</td><td>{m.removido_por_nome ? `removido por ${m.removido_por_nome}` : ''}</td></tr>)}</tbody></table></div></>}
    </section>
  );
};

// -----------------------------------------------------------------------------
const DocumentsTab: React.FC<{ project: any; acc: any }> = ({ project, acc }) => {
  const [rows, setRows] = useState<any[] | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [cat, setCat] = useState('documentos');
  const [desc, setDesc] = useState('');
  const [interno, setInterno] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${project.id}/attachments`).then((r) => setRows(r.attachments)).catch((e) => setError(e.message)); }, [project.id]);
  useEffect(() => { load(); }, [load]);
  return (
    <section className="dev-panel">
      <h2>Documentos</h2>
      <ErrorBox error={error} />
      {acc.canContribute && <form className="dev-form mb-4" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        try { await dev.upload(`/projects/${project.id}/attachments`, { categoria: cat, descricao: desc, interno }, files); setFiles([]); setDesc(''); load(); } catch (err: any) { setError(err.message); }
      }}>
        <label>Categoria<select value={cat} onChange={(e) => setCat(e.target.value)}>{Object.entries(DOC_CAT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Descrição<input value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        <label className="dev-check"><input type="checkbox" checked={!interno} onChange={(e) => setInterno(!e.target.checked)} />Visível ao solicitante</label>
        <div className="full"><FileInput files={files} onChange={setFiles} label="Arquivos" /></div>
        <div className="dev-actions full"><button className="dev-btn" disabled={!files.length}>Enviar</button></div>
      </form>}
      {!rows ? <Loading /> : <div className="dev-table"><table><thead><tr><th>Arquivo</th><th>Categoria</th><th>Origem</th><th>Visibilidade</th><th>Enviado por</th><th>Data</th><th></th></tr></thead>
        <tbody>{rows.map((x) => <tr key={x.id}><td><b>{x.nome_original}</b>{x.descricao && <div className="dev-small">{x.descricao}</div>}<div className="dev-small">{(Number(x.tamanho_bytes) / 1024).toFixed(0)} KB</div></td>
          <td>{DOC_CAT[x.categoria] || x.categoria}</td><td>{x.entidade}</td><td>{x.interno ? <span className="dev-badge b-interna">Interno</span> : <span className="dev-badge b-baixa">Solicitante</span>}</td>
          <td>{x.enviado_por_nome || '—'}</td><td className="nowrap">{fmtDateTime(x.created_at)}</td>
          <td><div className="dev-actions" style={{ flexWrap: 'nowrap' }}>
            <a className="dev-btn sec sm" href={dev.fileUrl(x.id)} target="_blank" rel="noreferrer" aria-label="Visualizar"><Eye className="w-3 h-3" /></a>
            <a className="dev-btn sec sm" href={dev.fileUrl(x.id, true)} aria-label="Baixar"><Download className="w-3 h-3" /></a>
            {acc.canContribute && <button className="dev-btn danger sm" aria-label="Remover" onClick={async () => { if (!window.confirm(`Remover "${x.nome_original}" da lista de documentos?`)) return; try { await dev.del(`/projects/${project.id}/attachments/${x.id}`); load(); } catch (e: any) { setError(e.message); } }}><Trash2 className="w-3 h-3" /></button>}
          </div></td></tr>)}</tbody></table>{!rows.length && <p className="dev-empty">Nenhum documento anexado.</p>}</div>}
    </section>
  );
};

// -----------------------------------------------------------------------------
const MessagesTab: React.FC<{ project: any; acc: any }> = ({ project, acc }) => {
  const [rows, setRows] = useState<any[] | null>(null);
  const [text, setText] = useState('');
  const [interna, setInterna] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${project.id}/messages`).then((r) => setRows(r.messages)).catch((e) => setError(e.message)); }, [project.id]);
  useEffect(() => { load(); }, [load]);
  return (
    <section className="dev-panel">
      <h2>Comunicação</h2>
      <ErrorBox error={error} />
      <div className="dev-chat">{rows?.map((m) => (
        <div key={m.id} className={`dev-msg ${m.interna ? 'interna' : ''}`}><small><b>{m.autor_nome}</b> · {fmtDateTime(m.created_at)} {m.interna ? <span className="dev-badge b-interna">Interna</span> : <span className="dev-badge b-baixa">Visível ao solicitante</span>}</small><p className="dev-text">{m.conteudo}</p></div>
      ))}{rows && !rows.length && <p className="dev-empty">Nenhuma mensagem.</p>}{!rows && <Loading />}</div>
      {acc.canContribute && <form className="mt-3 flex flex-col gap-2" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        try { await dev.post(`/projects/${project.id}/messages`, { conteudo: text, interna }); setText(''); load(); } catch (err: any) { setError(err.message); }
      }}>
        <textarea rows={3} required value={text} onChange={(e) => setText(e.target.value)} placeholder="Escreva uma mensagem…" />
        <div className="dev-actions"><label className="dev-check"><input type="checkbox" checked={!interna} onChange={(e) => setInterna(!e.target.checked)} disabled={!project.solicitante_id} />Enviar ao solicitante {!project.solicitante_id && '(projeto sem solicitante)'}</label>
          <button className="dev-btn"><Send className="w-4 h-4" />Enviar</button></div>
      </form>}
    </section>
  );
};

// -----------------------------------------------------------------------------
const HistoryTab: React.FC<{ project: any }> = ({ project }) => {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { dev.get(`/projects/${project.id}/history`).then((r) => setRows(r.history)).catch((e) => setError(e.message)); }, [project.id, project.versao]);
  return (
    <section className="dev-panel">
      <h2>Histórico</h2>
      <ErrorBox error={error} />
      {!rows ? <Loading /> : <div className="dev-timeline">{rows.map((h) => (
        <div key={h.id}><small>{fmtDateTime(h.created_at)} · {h.usuario_nome || 'Sistema'} · {h.tipo}</small>
          <p>{h.descricao}</p>
          {(h.etapa_anterior || h.etapa_nova) && h.etapa_anterior !== h.etapa_nova && <p className="dev-small">Etapa: {FASE_NOME[h.etapa_anterior] || '—'} → {FASE_NOME[h.etapa_nova] || '—'}</p>}
          {h.situacao_anterior && h.situacao_anterior !== h.situacao_nova && <p className="dev-small">Situação: {SITUACAO[h.situacao_anterior]} → {SITUACAO[h.situacao_nova]}</p>}
          {h.justificativa && <p className="dev-small"><b>Justificativa:</b> {h.justificativa}</p>}
        </div>))}{!rows.length && <p className="dev-empty">Sem registros.</p>}</div>}
    </section>
  );
};

// -----------------------------------------------------------------------------
const DeliveriesTab: React.FC<{ project: any; acc: any; reload: () => void }> = ({ project, acc, reload }) => {
  const { meta } = useDevMeta();
  const [rows, setRows] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => { dev.get(`/projects/${project.id}/deliveries`).then((r) => setRows(r.deliveries)).catch((e) => setError(e.message)); }, [project.id]);
  useEffect(() => { load(); }, [load]);
  return (
    <section className="dev-panel">
      <h2>Entregas e versões {acc.canEdit && <button className="dev-btn sm ml-auto" onClick={() => setForm({ versao: '', data: today(), tipo: 'parcial', descricao: '', funcionalidades: '', responsavel_id: '', observacoes: '', documentacao: '', resultado_homologacao: 'pendente', atualizar_sistema: !!project.sistema_id })}><Plus className="w-3 h-3" />Registrar entrega</button>}</h2>
      <p className="dev-hint mb-2">Registrar uma versão não altera a etapa do projeto. Para encerrar, use “Etapa / situação” → Entregue.</p>
      <ErrorBox error={error} />
      {!rows ? <Loading /> : <div className="dev-table"><table><thead><tr><th>Versão</th><th>Data</th><th>Tipo</th><th>Descrição</th><th>Responsável</th><th>Homologação</th></tr></thead>
        <tbody>{rows.map((d) => <tr key={d.id}><td><b>{d.versao}</b></td><td>{fmtDate(d.data)}</td><td>{d.tipo === 'final' ? 'Final' : 'Parcial'}</td>
          <td><span className="dev-text">{d.descricao}</span>{d.funcionalidades && <div className="dev-small dev-text">Funcionalidades: {d.funcionalidades}</div>}{d.documentacao && <div className="dev-small">Documentação: {d.documentacao}</div>}<Files list={d.anexos} /></td>
          <td>{d.responsavel_nome}</td>
          <td>{acc.canEdit ? <select value={d.resultado_homologacao} onChange={async (e) => { try { await dev.put(`/projects/${project.id}/deliveries/${d.id}`, { resultado_homologacao: e.target.value, observacoes: d.observacoes, documentacao: d.documentacao }); load(); } catch (err: any) { setError(err.message); } }}>{Object.entries(HOMOLOG).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select> : HOMOLOG[d.resultado_homologacao]}</td></tr>)}</tbody></table>
        {!rows.length && <p className="dev-empty">Nenhuma entrega registrada.</p>}</div>}
      {form && <Modal title="Registrar entrega" onClose={() => setForm(null)}>
        <form className="dev-form" onSubmit={async (e) => {
          e.preventDefault(); setError('');
          try { await dev.upload(`/projects/${project.id}/deliveries`, form, files); setForm(null); setFiles([]); load(); reload(); } catch (err: any) { setError(err.message); }
        }}>
          <label>Versão<input required maxLength={50} value={form.versao} onChange={(e) => setForm({ ...form, versao: e.target.value })} placeholder="1.0.0" /></label>
          <label>Data<input type="date" required value={form.data} max={today()} onChange={(e) => setForm({ ...form, data: e.target.value })} /></label>
          <label>Tipo<select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}><option value="parcial">Parcial</option><option value="final">Final</option></select></label>
          <UserSelect label="Responsável" value={form.responsavel_id} onChange={(v) => setForm({ ...form, responsavel_id: v })} users={meta?.users || []} placeholder="Eu mesmo" />
          <label className="full">Descrição<textarea required rows={3} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></label>
          <label className="full">Funcionalidades entregues<textarea rows={2} value={form.funcionalidades} onChange={(e) => setForm({ ...form, funcionalidades: e.target.value })} /></label>
          <label>Resultado da homologação<select value={form.resultado_homologacao} onChange={(e) => setForm({ ...form, resultado_homologacao: e.target.value })}>{Object.entries(HOMOLOG).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Documentação<input value={form.documentacao} onChange={(e) => setForm({ ...form, documentacao: e.target.value })} /></label>
          <label className="full">Observações<textarea rows={2} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} /></label>
          {project.sistema_id && <label className="dev-check full"><input type="checkbox" checked={form.atualizar_sistema} onChange={(e) => setForm({ ...form, atualizar_sistema: e.target.checked })} />Atualizar a versão atual do sistema “{project.sistema_nome}”</label>}
          <div className="full"><FileInput files={files} onChange={setFiles} /></div>
          <ErrorBox error={error} />
          <div className="dev-actions full"><button className="dev-btn">Salvar</button><button type="button" className="dev-btn sec" onClick={() => setForm(null)}>Cancelar</button></div>
        </form>
      </Modal>}
    </section>
  );
};
