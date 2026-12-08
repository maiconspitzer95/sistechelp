import React, { useCallback, useEffect, useState } from 'react';
import { Settings2, Save, Plus, RefreshCw } from 'lucide-react';
import { dev, useDevMeta, invalidateMeta, PageHead, Loading, Denied, ErrorBox } from './devShared';

const PERM_NOMES: Record<string, string> = {
  visualizar: 'Visualizar o módulo', consultar: 'Consultar todos os projetos (somente leitura)', reunioes_convidado: 'Consultar somente as reuniões em que foi convidado (sem acesso ao módulo)', cadastrar: 'Cadastrar projetos', assumir: 'Assumir projetos da fila', gerenciar: 'Gerenciar projetos sob sua responsabilidade',
  participar: 'Participar de projetos', ver_equipe: 'Visualizar projetos da equipe', atribuir: 'Atribuir e transferir responsáveis', aprovar: 'Aprovar e reprovar projetos',
  priorizar: 'Definir prioridade', catalogo: 'Gerenciar catálogo de sistemas', indicadores: 'Visualizar indicadores', exportar: 'Exportar relatórios', configurar: 'Configurar o módulo',
};
const GRUPO_NOMES: Record<string, string> = { tipo_projeto: 'Tipos de projeto', origem: 'Origens', complexidade: 'Complexidades', tipo_atividade: 'Tipos de atividade' };
const NOTIF_NOMES: Record<string, string> = {
  nova_solicitacao: 'Nova solicitação', atribuicao: 'Atribuição de projeto', transferencia: 'Transferência', nova_tarefa: 'Nova tarefa', etapa: 'Mudança de etapa',
  aprovacao: 'Aprovação / reprovação', reuniao: 'Reuniões', mensagem: 'Mensagens', prazo: 'Prazos próximos e vencidos', entrega: 'Entregas',
};
type Grant = { permissao: string; usuario_id?: string | null; perfil_id?: string | null; setor_id?: string | null; grupo_id?: string | null };
const KEYS = { perfil: 'perfil_id', grupo: 'grupo_id', setor: 'setor_id', usuario: 'usuario_id' } as const;

export const DevConfigPage: React.FC = () => {
  const { meta } = useDevMeta();
  const [cfg, setCfg] = useState<any>(null);
  const [tab, setTab] = useState('permissoes');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const load = useCallback(() => { dev.get('/config').then((r) => { setCfg(r); setError(''); }).catch((e) => setError(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  if (error && !cfg) return <div className="dev dev-page"><Denied message={error} /></div>;
  if (!cfg) return <div className="dev dev-page"><Loading /></div>;
  const done = (m: string) => { setOk(m); setError(''); invalidateMeta(); load(); setTimeout(() => setOk(''), 4000); };
  return (
    <div className="dev dev-page">
      <PageHead icon={<Settings2 className="w-6 h-6 text-cyan-300" />} title="Configurações do Desenvolvimento" subtitle="Permissões, equipe, cadastros auxiliares, matriz de priorização e notificações. Todas as alterações são auditadas." />
      <div className="dev-tabs">{[['permissoes', 'Permissões'], ['equipe', 'Equipe'], ['opcoes', 'Cadastros auxiliares'], ['matriz', 'Matriz de priorização'], ['notificacoes', 'Notificações'], ['integracao', 'Integração com chamados']].map(([k, v]) => (
        <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{v}</button>))}</div>
      <ErrorBox error={error} />{ok && <div className="dev-ok">{ok}</div>}
      {tab === 'permissoes' && <PermissionsTab cfg={cfg} users={meta?.users || []} onSaved={() => done('Permissões salvas.')} onError={setError} />}
      {tab === 'equipe' && <TeamConfig cfg={cfg} users={meta?.users || []} onSaved={() => done('Equipe atualizada.')} onError={setError} />}
      {tab === 'opcoes' && <OptionsConfig cfg={cfg} onSaved={() => done('Cadastro atualizado.')} onError={setError} />}
      {tab === 'matriz' && <MatrixConfig cfg={cfg} onSaved={() => done('Matriz de priorização salva.')} onError={setError} />}
      {tab === 'notificacoes' && <NotifConfig cfg={cfg} onSaved={() => done('Notificações salvas.')} onError={setError} />}
      {tab === 'integracao' && <ImportConfig onError={setError} />}
    </div>
  );
};

const PermissionsTab: React.FC<{ cfg: any; users: { id: string; nome: string }[]; onSaved: () => void; onError: (e: string) => void }> = ({ cfg, users, onSaved, onError }) => {
  const [grants, setGrants] = useState<Grant[]>(cfg.grants.map((g: any) => ({ permissao: g.permissao, usuario_id: g.usuario_id, perfil_id: g.perfil_id, setor_id: g.setor_id, grupo_id: g.grupo_id })));
  const [extraUsers, setExtraUsers] = useState<{ id: string; nome: string }[]>(cfg.grantUsers);
  const [addUser, setAddUser] = useState('');
  const [busy, setBusy] = useState(false);
  const has = (key: string, value: string, perm: string) => grants.some((g) => (g as any)[key] === value && g.permissao === perm);
  const toggle = (key: string, value: string, perm: string) => setGrants(has(key, value, perm) ? grants.filter((g) => !((g as any)[key] === value && g.permissao === perm)) : [...grants, { permissao: perm, [key]: value }]);
  const matrix = (title: string, key: string, rows: { id: string; nome: string }[], note?: string) => (
    <section className="dev-panel"><h2>{title}</h2>{note && <p className="dev-hint mb-2">{note}</p>}
      <div className="dev-table dev-perm"><table><thead><tr><th>{title}</th>{cfg.permissions.map((p: string) => <th key={p} title={PERM_NOMES[p]} style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: 11 }}>{PERM_NOMES[p]}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td className="nowrap">{r.nome}</td>{cfg.permissions.map((p: string) => <td key={p} style={{ textAlign: 'center' }}><input type="checkbox" aria-label={`${r.nome}: ${PERM_NOMES[p]}`} checked={has(key, r.id, p)} onChange={() => toggle(key, r.id, p)} /></td>)}</tr>)}</tbody></table>
        {!rows.length && <p className="dev-empty">Nenhum registro.</p>}</div></section>
  );
  return (
    <>
      <div className="dev-warn">O perfil Master sempre possui acesso total. O Gestor vinculado ao grupo de atendimento da T.I. possui acesso gerencial (exceto configurar). As permissões abaixo são somadas: o usuário recebe as do seu perfil, setor, grupos de atendimento e as individuais.</div>
      {matrix('Perfis', KEYS.perfil, cfg.profiles.filter((p: any) => p.codigo !== 'master'))}
      {matrix('Grupos de atendimento', KEYS.grupo, cfg.groups)}
      {matrix('Setores', KEYS.setor, cfg.sectors)}
      {matrix('Usuários', KEYS.usuario, extraUsers, 'Adicione usuários para conceder permissões individuais.')}
      <section className="dev-panel"><div className="dev-filters">
        <label>Adicionar usuário à matriz<select value={addUser} onChange={(e) => setAddUser(e.target.value)}><option value="">Selecione</option>{users.filter((u) => !extraUsers.some((x) => x.id === u.id)).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
        <button className="dev-btn sec" disabled={!addUser} onClick={() => { const u = users.find((x) => x.id === addUser); if (u) setExtraUsers([...extraUsers, u]); setAddUser(''); }}><Plus className="w-4 h-4" />Adicionar</button>
        <button className="dev-btn" disabled={busy} onClick={async () => { setBusy(true); try { await dev.put('/config/permissions', { grants }); onSaved(); } catch (e: any) { onError(e.message); } finally { setBusy(false); } }}><Save className="w-4 h-4" />Salvar permissões</button>
      </div></section>
    </>
  );
};

const TeamConfig: React.FC<{ cfg: any; users: { id: string; nome: string }[]; onSaved: () => void; onError: (e: string) => void }> = ({ cfg, users, onSaved, onError }) => {
  const [user, setUser] = useState('');
  const [funcao, setFuncao] = useState('');
  const save = async (usuario_id: string, f: string | null, ativo: boolean) => { try { await dev.put('/config/team', { usuario_id, funcao: f, ativo }); onSaved(); } catch (e: any) { onError(e.message); } };
  return (
    <section className="dev-panel"><h2>Equipe de desenvolvimento</h2>
      <p className="dev-hint mb-2">Profissionais elegíveis para serem responsáveis ou participantes. Quem possui as permissões assumir, gerenciar ou participar também é elegível.</p>
      <div className="dev-table"><table><thead><tr><th>Profissional</th><th>Setor</th><th>Função</th><th>Situação</th><th></th></tr></thead>
        <tbody>{cfg.team.map((t: any) => <tr key={t.usuario_id}><td>{t.nome}</td><td>{t.setor || '—'}</td><td>{t.funcao || '—'}</td><td>{t.ativo ? <span className="dev-badge b-entregue">Ativo</span> : <span className="dev-badge b-sit-cancelado">Inativo</span>}</td>
          <td><button className="dev-btn sec sm" onClick={() => save(t.usuario_id, t.funcao, !t.ativo)}>{t.ativo ? 'Desativar' : 'Reativar'}</button></td></tr>)}</tbody></table>
        {!cfg.team.length && <p className="dev-empty">Nenhum profissional cadastrado.</p>}</div>
      <div className="dev-filters mt-3">
        <label>Profissional<select value={user} onChange={(e) => setUser(e.target.value)}><option value="">Selecione</option>{users.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
        <label>Função<input value={funcao} onChange={(e) => setFuncao(e.target.value)} placeholder="Desenvolvedor, Analista…" /></label>
        <button className="dev-btn" disabled={!user} onClick={() => { save(user, funcao, true); setUser(''); setFuncao(''); }}><Plus className="w-4 h-4" />Adicionar / atualizar</button>
      </div>
    </section>
  );
};

const OptionsConfig: React.FC<{ cfg: any; onSaved: () => void; onError: (e: string) => void }> = ({ cfg, onSaved, onError }) => {
  const [novo, setNovo] = useState<Record<string, string>>({});
  const [edits, setEdits] = useState<Record<string, string>>({});
  const update = async (o: any, patch: any) => { try { await dev.put(`/config/options/${o.id}`, { nome: o.nome, ativo: o.ativo, ordem: o.ordem, ...patch }); onSaved(); } catch (e: any) { onError(e.message); } };
  return (
    <div className="dev-chart-grid">{Object.entries(GRUPO_NOMES).map(([g, title]) => (
      <section className="dev-panel" key={g}><h2>{title}</h2>
        <p className="dev-hint mb-2">Opções em uso não podem ser excluídas: desative-as para ocultá-las de novos cadastros.</p>
        <div className="dev-table"><table><tbody>{cfg.options.filter((o: any) => o.grupo === g).map((o: any) => <tr key={o.id}>
          <td><input value={edits[o.id] ?? o.nome} onChange={(e) => setEdits({ ...edits, [o.id]: e.target.value })} /></td>
          <td className="dev-small">{o.usos} uso(s)</td>
          <td><div className="dev-actions" style={{ flexWrap: 'nowrap' }}>
            {edits[o.id] !== undefined && edits[o.id] !== o.nome && <button className="dev-btn sm" onClick={() => update(o, { nome: edits[o.id] })}>Salvar</button>}
            <button className="dev-btn sec sm" onClick={() => update(o, { ativo: !o.ativo })}>{o.ativo ? 'Desativar' : 'Ativar'}</button></div></td></tr>)}</tbody></table></div>
        <div className="dev-filters mt-2"><label>Nova opção<input value={novo[g] || ''} onChange={(e) => setNovo({ ...novo, [g]: e.target.value })} /></label>
          <button className="dev-btn sm" disabled={!novo[g]} onClick={async () => { try { await dev.post('/config/options', { grupo: g, nome: novo[g] }); setNovo({ ...novo, [g]: '' }); onSaved(); } catch (e: any) { onError(e.message); } }}><Plus className="w-3 h-3" />Adicionar</button></div>
      </section>))}</div>
  );
};

const MatrixConfig: React.FC<{ cfg: any; onSaved: () => void; onError: (e: string) => void }> = ({ cfg, onSaved, onError }) => {
  const [criterios, setCriterios] = useState<any[]>(cfg.matrix?.criterios || []);
  const [faixas, setFaixas] = useState<any>(cfg.matrix?.faixas || { media: 40, alta: 60, critica: 80 });
  const soma = Math.round(criterios.filter((c) => c.ativo !== false).reduce((n, c) => n + Number(c.peso || 0), 0) * 100) / 100;
  const upd = (i: number, patch: any) => setCriterios(criterios.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <section className="dev-panel"><h2>Matriz de priorização</h2>
      <p className="dev-hint mb-2">Cada critério recebe nota de 0 a 5. Pontuação = Σ (nota ÷ 5 × peso). A soma dos pesos ativos deve ser 100%.</p>
      <div className="dev-table"><table><thead><tr><th>Critério</th><th>Peso (%)</th><th>Ativo</th></tr></thead>
        <tbody>{criterios.map((c, i) => <tr key={i}><td><input value={c.nome} onChange={(e) => upd(i, { nome: e.target.value })} /></td><td><input type="number" min={0} max={100} step="0.5" value={c.peso} onChange={(e) => upd(i, { peso: e.target.value })} /></td>
          <td><input type="checkbox" checked={c.ativo !== false} onChange={(e) => upd(i, { ativo: e.target.checked })} /></td></tr>)}</tbody></table></div>
      <p className={`mt-2 ${soma === 100 ? 'dev-ok' : 'dev-error'}`}>Soma dos pesos ativos: {soma}%</p>
      <button className="dev-btn sec sm mt-2" onClick={() => setCriterios([...criterios, { nome: '', peso: 0, ativo: true }])}><Plus className="w-3 h-3" />Critério</button>
      <h3 className="mt-4 mb-1"><b>Faixas de classificação</b></h3>
      <div className="dev-filters">
        <label>Baixa: abaixo de</label>
        <label>Média a partir de<input type="number" value={faixas.media} onChange={(e) => setFaixas({ ...faixas, media: Number(e.target.value) })} /></label>
        <label>Alta a partir de<input type="number" value={faixas.alta} onChange={(e) => setFaixas({ ...faixas, alta: Number(e.target.value) })} /></label>
        <label>Crítica a partir de<input type="number" value={faixas.critica} onChange={(e) => setFaixas({ ...faixas, critica: Number(e.target.value) })} /></label>
      </div>
      <p className="dev-hint">Alterar a matriz não recalcula avaliações já registradas; novas avaliações usam a configuração vigente.</p>
      <button className="dev-btn mt-3" disabled={soma !== 100} onClick={async () => { try { await dev.put('/config/matrix', { criterios, faixas }); onSaved(); } catch (e: any) { onError(e.message); } }}><Save className="w-4 h-4" />Salvar matriz</button>
    </section>
  );
};

const NotifConfig: React.FC<{ cfg: any; onSaved: () => void; onError: (e: string) => void }> = ({ cfg, onSaved, onError }) => {
  const [v, setV] = useState<any>(cfg.notifications || {});
  return (
    <section className="dev-panel"><h2>Notificações internas</h2>
      <div className="dev-form">{Object.entries(NOTIF_NOMES).map(([k, l]) => <label key={k} className="dev-check"><input type="checkbox" checked={v[k] !== false} onChange={(e) => setV({ ...v, [k]: e.target.checked })} />{l}</label>)}
        <label>Avisar prazos com antecedência de (dias)<input type="number" min={0} max={60} value={v.dias_prazo_proximo ?? 3} onChange={(e) => setV({ ...v, dias_prazo_proximo: Number(e.target.value) })} /></label></div>
      <button className="dev-btn mt-3" onClick={async () => { try { await dev.put('/config/notifications', v); onSaved(); } catch (e: any) { onError(e.message); } }}><Save className="w-4 h-4" />Salvar</button>
    </section>
  );
};

const ImportConfig: React.FC<{ onError: (e: string) => void }> = ({ onError }) => {
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  return (
    <section className="dev-panel"><h2>Integração dos chamados “Novo Software”</h2>
      <p className="dev-muted">Converte chamados existentes da categoria Novo Software em projetos de desenvolvimento, preservando mensagens, anexos e histórico. Os chamados originais não são alterados nem excluídos. A operação é idempotente: chamados já integrados são ignorados.</p>
      <button className="dev-btn mt-3" disabled={busy} onClick={async () => { if (!window.confirm('Executar a integração dos chamados Novo Software agora?')) return; setBusy(true); try { setResult(await dev.post('/config/import-tickets')); } catch (e: any) { onError(e.message); } finally { setBusy(false); } }}><RefreshCw className="w-4 h-4" />{busy ? 'Integrando…' : 'Executar integração'}</button>
      {result && <pre className="dev-text dev-small mt-3">{JSON.stringify(result, null, 2)}</pre>}
    </section>
  );
};
