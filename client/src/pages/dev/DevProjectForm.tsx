import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { dev, ETAPAS, PRIORIDADE, useDevMeta, PageHead, Loading, Denied, ErrorBox, MultiPick, FileInput, UserSelect } from './devShared';

/** Cadastro interno de projeto (inclui projetos históricos já entregues). */
export const DevNewProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const { meta, opts, can, error: metaError } = useDevMeta();
  const [f, setF] = useState<Record<string, any>>({
    titulo: '', descricao: '', objetivo: '', beneficios: '', origem: '', tipo: params.get('tipo') || '', complexidade: '',
    setor_solicitante_id: '', sistema_id: params.get('sistema') || '', responsavel_id: '', etapa: 'solicitacao_recebida', prioridade: '',
    data_inicio_real: '', previsao_entrega: '', data_conclusao_real: '', observacoes_internas: '', estimativa_horas: '',
  });
  const [setores, setSetores] = useState<string[]>([]);
  const [participantes, setParticipantes] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  if (metaError) return <Denied message={metaError} />;
  if (!meta) return <div className="dev dev-page"><Loading /></div>;
  if (!can('cadastrar')) return <Denied message="Você não possui permissão para cadastrar projetos." />;
  const historico = f.etapa === 'entregue';
  const eligible = can('atribuir') ? meta.eligible : meta.eligible.filter((u) => u.id === user?.id);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!f.titulo.trim() || !f.origem || !f.tipo) return setError('Informe nome, origem e tipo do projeto.');
    if (historico && !f.data_conclusao_real) return setError('Para projetos já entregues informe a data real de conclusão. Datas de etapas anteriores não serão inventadas.');
    setSaving(true);
    try {
      const r = await dev.upload('/projects', { ...f, setores, participantes, prioridade: f.prioridade || undefined }, files);
      navigate(`/dev/projetos/${r.project.id}`);
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  };

  return (
    <div className="dev dev-page">
      <PageHead icon={<FilePlus2 className="w-6 h-6 text-cyan-300" />} title="Cadastrar Projeto" subtitle="Cadastro interno da equipe de T.I. Projetos já em andamento ou entregues podem ser registrados na etapa atual." />
      <form onSubmit={submit} className="dev-panel">
        <ErrorBox error={error} />
        <div className="dev-form">
          <label className="full">Nome do projeto *<input value={f.titulo} onChange={set('titulo')} maxLength={255} required /></label>
          <label className="full">Descrição<textarea rows={4} value={f.descricao} onChange={set('descricao')} /></label>
          <label>Objetivo<textarea rows={3} value={f.objetivo} onChange={set('objetivo')} /></label>
          <label>Benefícios esperados<textarea rows={3} value={f.beneficios} onChange={set('beneficios')} /></label>
          <label>Origem *<select value={f.origem} onChange={set('origem')} required><option value="">Selecione</option>{opts('origem').map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
          <label>Tipo do projeto *<select value={f.tipo} onChange={set('tipo')} required><option value="">Selecione</option>{opts('tipo_projeto').map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
          <label>Complexidade<select value={f.complexidade} onChange={set('complexidade')}><option value="">Não avaliada</option>{opts('complexidade').map((o) => <option key={o.codigo} value={o.codigo}>{o.nome}</option>)}</select></label>
          <label>Prioridade inicial<select value={f.prioridade} onChange={set('prioridade')}><option value="">Média (padrão, avaliar pela matriz)</option>{Object.entries(PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Setor solicitante<select value={f.setor_solicitante_id} onChange={set('setor_solicitante_id')}><option value="">Não informado</option>{meta.sectors.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
          <label>Sistema relacionado<select value={f.sistema_id} onChange={set('sistema_id')}><option value="">Nenhum / novo sistema</option>{meta.systems.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
          <UserSelect label="Responsável principal" value={f.responsavel_id} onChange={(v) => setF({ ...f, responsavel_id: v })} users={eligible} placeholder="Sem responsável (vai para a fila)" />
          <label>Etapa atual<select value={f.etapa} onChange={set('etapa')}>{ETAPAS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Data real de início<input type="date" value={f.data_inicio_real} onChange={set('data_inicio_real')} /></label>
          <label>Previsão de entrega<input type="date" value={f.previsao_entrega} onChange={set('previsao_entrega')} /></label>
          {historico && <label>Data real de conclusão *<input type="date" value={f.data_conclusao_real} onChange={set('data_conclusao_real')} required /></label>}
          <label>Esforço estimado (horas)<input type="number" min={0} step="0.5" value={f.estimativa_horas} onChange={set('estimativa_horas')} /></label>
          <div className="full"><MultiPick label="Setores beneficiados" items={meta.sectors} value={setores} onChange={setSetores} /></div>
          <div className="full"><MultiPick label="Desenvolvedores participantes" items={meta.eligible.filter((u) => u.id !== f.responsavel_id)} value={participantes} onChange={setParticipantes} hint="Somente usuários autorizados para o desenvolvimento." /></div>
          <label className="full">Observações internas<textarea rows={3} value={f.observacoes_internas} onChange={set('observacoes_internas')} /></label>
          <div className="full"><FileInput files={files} onChange={setFiles} /></div>
        </div>
        {f.etapa !== 'solicitacao_recebida' && <p className="dev-hint mt-3">O projeto começa a contar tempo a partir deste cadastro. Datas e tempos das etapas anteriores aparecerão como “Não registrado”.</p>}
        <div className="dev-actions mt-4">
          <button type="button" className="dev-btn sec" onClick={() => navigate(-1)}>Cancelar</button>
          <button className="dev-btn" disabled={saving}><Save className="w-4 h-4" />{saving ? 'Salvando…' : 'Cadastrar projeto'}</button>
        </div>
      </form>
    </div>
  );
};
