import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { Group, GroupMember, Sector, Category, User } from '../../types';
import {
  Users,
  Shield,
  Building2,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Layers,
  Inbox,
  UserCheck,
  Crown,
  Search,
  RefreshCw,
  AlertCircle,
  Save,
  X,
} from 'lucide-react';

export const GroupsManagementPage: React.FC = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingGroup, setLoadingGroup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal / Edição de Grupo
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [editNome, setEditNome] = useState('');
  const [editDescricao, setEditDescricao] = useState('');
  const [editSetorId, setEditSetorId] = useState('');
  const [editGestorId, setEditGestorId] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  // Modal de Adicionar Integrante
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [memberUserId, setMemberUserId] = useState('');
  const [memberPapel, setMemberPapel] = useState<'atendente' | 'gestor'>('atendente');
  const [userSearch, setUserSearch] = useState('');
  const [savingMember, setSavingMember] = useState(false);

  // Modal de Vincular Categorias
  const [isLinkingCategories, setIsLinkingCategories] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [savingCategories, setSavingCategories] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [grpRes, secRes, catRes, usrRes] = await Promise.all([
        api.getGroups(),
        api.getSectors(true),
        api.getCategories(),
        api.getUsers('?limit=100'),
      ]);

      const grps = grpRes.groups || [];
      setGroups(grps);
      setSectors(secRes.sectors || []);
      setAllCategories(catRes.categories || []);
      setAllUsers(usrRes.users || []);

      if (grps.length > 0) {
        loadGroupDetails(grps[0].id);
      }
    } catch (err: any) {
      console.error('Erro ao carregar dados:', err);
      setError(err.message || 'Erro ao carregar grupos de atendimento');
    } finally {
      setLoading(false);
    }
  };

  const loadGroupDetails = async (id: string) => {
    try {
      setLoadingGroup(true);
      const res = await api.getGroup(id);
      setSelectedGroup(res.group);
    } catch (err: any) {
      console.error('Erro ao carregar detalhes do grupo:', err);
    } finally {
      setLoadingGroup(false);
    }
  };

  const handleOpenEditGroup = () => {
    if (!selectedGroup) return;
    setEditNome(selectedGroup.nome);
    setEditDescricao(selectedGroup.descricao || '');
    setEditSetorId(selectedGroup.setor_id || '');
    setEditGestorId(selectedGroup.gestor_id || '');
    setIsEditingGroup(true);
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup) return;
    try {
      setSavingGroup(true);
      setError(null);
      await api.updateGroup(selectedGroup.id, {
        nome: editNome,
        descricao: editDescricao,
        setor_id: editSetorId || null,
        gestor_id: editGestorId || null,
      });

      setSuccess('Grupo atualizado com sucesso!');
      setIsEditingGroup(false);
      // Recarregar
      const grpRes = await api.getGroups();
      setGroups(grpRes.groups || []);
      await loadGroupDetails(selectedGroup.id);
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar grupo');
    } finally {
      setSavingGroup(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !memberUserId) return;
    try {
      setSavingMember(true);
      setError(null);
      await api.addGroupMember(selectedGroup.id, {
        usuario_id: memberUserId,
        papel: memberPapel,
      });
      setSuccess('Integrante adicionado com sucesso!');
      setIsAddingMember(false);
      setMemberUserId('');
      await loadGroupDetails(selectedGroup.id);
      const grpRes = await api.getGroups();
      setGroups(grpRes.groups || []);
    } catch (err: any) {
      setError(err.message || 'Erro ao adicionar integrante');
    } finally {
      setSavingMember(false);
    }
  };

  const handleToggleMemberStatus = async (member: GroupMember) => {
    if (!selectedGroup) return;
    try {
      setError(null);
      await api.updateGroupMember(selectedGroup.id, member.usuario_id, {
        ativo: !member.ativo,
      });
      setSuccess(`Integrante ${member.ativo ? 'desativado' : 'ativado'} com sucesso!`);
      await loadGroupDetails(selectedGroup.id);
      const grpRes = await api.getGroups();
      setGroups(grpRes.groups || []);
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar status');
    }
  };

  const handleChangeMemberRole = async (member: GroupMember) => {
    if (!selectedGroup) return;
    const novoPapel = member.papel === 'gestor' ? 'atendente' : 'gestor';
    try {
      setError(null);
      await api.updateGroupMember(selectedGroup.id, member.usuario_id, {
        papel: novoPapel,
      });
      setSuccess(`Papel alterado para ${novoPapel}!`);
      await loadGroupDetails(selectedGroup.id);
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar papel');
    }
  };

  const handleRemoveMember = async (member: GroupMember) => {
    if (!selectedGroup) return;
    if (!window.confirm(`Tem certeza que deseja remover ${member.nome} do grupo ${selectedGroup.nome}?`)) {
      return;
    }
    try {
      setError(null);
      await api.removeGroupMember(selectedGroup.id, member.usuario_id);
      setSuccess('Integrante removido do grupo!');
      await loadGroupDetails(selectedGroup.id);
      const grpRes = await api.getGroups();
      setGroups(grpRes.groups || []);
    } catch (err: any) {
      setError(err.message || 'Erro ao remover integrante');
    }
  };

  const handleOpenLinkCategories = () => {
    if (!selectedGroup) return;
    const currentCatIds = (selectedGroup.categorias || []).map((c) => c.id);
    setSelectedCategoryIds(currentCatIds);
    setIsLinkingCategories(true);
  };

  const handleSaveCategories = async () => {
    if (!selectedGroup) return;
    try {
      setSavingCategories(true);
      setError(null);
      await api.linkGroupCategories(selectedGroup.id, selectedCategoryIds);
      setSuccess('Categorias vinculadas com sucesso!');
      setIsLinkingCategories(false);
      await loadGroupDetails(selectedGroup.id);
      const grpRes = await api.getGroups();
      setGroups(grpRes.groups || []);
    } catch (err: any) {
      setError(err.message || 'Erro ao vincular categorias');
    } finally {
      setSavingCategories(false);
    }
  };

  const filteredUsersForAdd = allUsers.filter(
    (u) =>
      !selectedGroup?.integrantes?.some((m) => m.usuario_id === u.id) &&
      (u.nome.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.login.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.re.includes(userSearch))
  );

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-3" />
        <p className="text-sm font-semibold text-slate-600">Carregando grupos de atendimento...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
            <Shield className="w-4 h-4" />
            Administração Sistech Desk
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Grupos de Atendimento
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure as equipes responsáveis (TI, Comunicação e Marketing, Manutenção), vincule atendentes, gestores e categorias.
          </p>
        </div>
      </div>

      {/* Alertas */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-600 hover:text-rose-800 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-600 hover:text-emerald-800 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cards de Grupos Cadastrados */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {groups.map((g) => {
          const isSelected = selectedGroup?.id === g.id;
          return (
            <div
              key={g.id}
              onClick={() => {
                loadGroupDetails(g.id);
              }}
              className={`cursor-pointer p-5 rounded-2xl border transition-all ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/40 shadow-md ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    g.slug === 'ti'
                      ? 'bg-blue-100 text-blue-800'
                      : g.slug === 'marketing'
                      ? 'bg-pink-100 text-pink-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {g.slug || 'GRUPO'}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {g.total_integrantes || 0} integrantes
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base mb-1">{g.nome}</h3>
              <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                {g.descricao || 'Sem descrição cadastrada'}
              </p>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate max-w-[130px]">{g.setor_nome || 'Setor não vinculado'}</span>
                </div>
                <div className="flex items-center gap-1 font-semibold text-blue-600">
                  <Inbox className="w-3.5 h-3.5" />
                  <span>{g.total_chamados || 0} chamados</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detalhes do Grupo Selecionado */}
      {selectedGroup && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
          {/* Header do Grupo */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">{selectedGroup.nome}</h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                  {selectedGroup.slug}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Setor Hospitalar:{' '}
                <strong className="text-slate-800">{selectedGroup.setor_nome || 'Não definido'}</strong> • Gestor:{' '}
                <strong className="text-slate-800">{selectedGroup.gestor_nome || 'Não definido'}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenEditGroup}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Editar Grupo
              </button>
              <button
                onClick={handleOpenLinkCategories}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
              >
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                Vincular Categorias
              </button>
              <button
                onClick={() => setIsAddingMember(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-600/20 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar Integrante
              </button>
            </div>
          </div>

          {/* Categorias Vinculadas */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Categorias Encaminhadas Automaticamente para este Grupo:
            </h3>
            <div className="flex flex-wrap gap-2">
              {(selectedGroup.categorias || []).map((cat) => (
                <span
                  key={cat.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200"
                >
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  {cat.nome} (SLA: {cat.sla_horas}h)
                </span>
              ))}
              {(selectedGroup.categorias || []).length === 0 && (
                <span className="text-xs text-slate-400 italic">Nenhuma categoria vinculada</span>
              )}
            </div>
          </div>

          {/* Tabela de Integrantes / Atendentes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Atendentes e Gestores Autorizados ({selectedGroup.integrantes?.length || 0})
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3">Colaborador / R.E.</th>
                    <th className="py-2.5 px-3">Login / Cargo</th>
                    <th className="py-2.5 px-3">Papel no Grupo</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Chamados em Andamento</th>
                    <th className="py-2.5 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(selectedGroup.integrantes || []).map((m) => (
                    <tr key={m.usuario_id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        <div>{m.nome}</div>
                        <div className="text-[11px] text-slate-400 font-mono">RE: {m.re}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-slate-700">{m.login}</div>
                        <div className="text-[11px] text-slate-400">{m.cargo || 'Funcionário'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            m.papel === 'gestor'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {m.papel === 'gestor' ? <Crown className="w-3 h-3 text-purple-600" /> : <UserCheck className="w-3 h-3 text-blue-600" />}
                          {m.papel === 'gestor' ? 'Gestor' : 'Atendente'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          onClick={() => handleToggleMemberStatus(m)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold transition ${
                            m.ativo
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                          }`}
                        >
                          {m.ativo ? <CheckCircle className="w-3 h-3 text-emerald-600" /> : <XCircle className="w-3 h-3 text-slate-500" />}
                          {m.ativo ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700">
                        {m.chamados_em_andamento || 0}
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        <button
                          onClick={() => handleChangeMemberRole(m)}
                          className="text-[11px] font-semibold text-blue-600 hover:underline"
                          title="Alternar entre Atendente e Gestor"
                        >
                          Tornar {m.papel === 'gestor' ? 'Atendente' : 'Gestor'}
                        </button>
                        <button
                          onClick={() => handleRemoveMember(m)}
                          className="text-rose-500 hover:text-rose-700 p-1"
                          title="Remover do grupo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(selectedGroup.integrantes || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Nenhum integrante cadastrado neste grupo de atendimento.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Grupo */}
      {isEditingGroup && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Editar Grupo de Atendimento</h3>
              <button onClick={() => setIsEditingGroup(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nome do Grupo</label>
                <input
                  type="text"
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Setor Hospitalar Vinculado</label>
                <select
                  value={editSetorId}
                  onChange={(e) => setEditSetorId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                >
                  <option value="">Selecione um setor...</option>
                  {sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gestor Responsável</label>
                <select
                  value={editGestorId}
                  onChange={(e) => setEditGestorId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                >
                  <option value="">Selecione um gestor...</option>
                  {allUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome} ({u.login})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Descrição</label>
                <textarea
                  rows={3}
                  value={editDescricao}
                  onChange={(e) => setEditDescricao(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingGroup(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingGroup}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                >
                  {savingGroup ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Adicionar Integrante */}
      {isAddingMember && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Adicionar Integrante ao Grupo</h3>
              <button onClick={() => setIsAddingMember(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Buscar Usuário</label>
                <div className="relative mb-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Digite nome, login ou RE..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                  />
                </div>

                <select
                  size={5}
                  value={memberUserId}
                  onChange={(e) => setMemberUserId(e.target.value)}
                  required
                  className="w-full p-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {filteredUsersForAdd.slice(0, 30).map((u) => (
                    <option key={u.id} value={u.id} className="py-1 px-2 hover:bg-blue-50">
                      {u.nome} — {u.login} (RE: {u.re})
                    </option>
                  ))}
                  {filteredUsersForAdd.length === 0 && (
                    <option disabled className="py-2 text-slate-400 text-center">
                      Nenhum usuário encontrado com este filtro
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Papel no Grupo</label>
                <select
                  value={memberPapel}
                  onChange={(e) => setMemberPapel(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                >
                  <option value="atendente">Atendente (Recebe e atende chamados)</option>
                  <option value="gestor">Gestor (Supervisão e distribuição do grupo)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingMember(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingMember || !memberUserId}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingMember ? 'Adicionando...' : 'Adicionar Integrante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Vincular Categorias */}
      {isLinkingCategories && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Vincular Categorias ao Grupo</h3>
              <button onClick={() => setIsLinkingCategories(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Selecione quais categorias serão automaticamente direcionadas para a fila de{' '}
              <strong>{selectedGroup?.nome}</strong>:
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {allCategories.map((cat) => {
                const isChecked = selectedCategoryIds.includes(cat.id);
                return (
                  <label
                    key={cat.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                      isChecked
                        ? 'border-blue-600 bg-blue-50/60 text-blue-900 font-semibold'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCategoryIds((prev) => [...prev, cat.id]);
                          } else {
                            setSelectedCategoryIds((prev) => prev.filter((id) => id !== cat.id));
                          }
                        }}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs">{cat.nome}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">SLA: {cat.sla_horas}h</span>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsLinkingCategories(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCategories}
                disabled={savingCategories}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700"
              >
                {savingCategories ? 'Salvando...' : 'Salvar Vínculos'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
