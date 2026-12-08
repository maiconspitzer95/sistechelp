import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { User, Sector } from '../../types';
import {
  Users,
  UserPlus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  KeyRound,
  Filter,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Check,
  Shield,
  Building,
  RefreshCw,
} from 'lucide-react';

export const UsersManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros e Busca
  const [search, setSearch] = useState('');
  const [selectedPerfil, setSelectedPerfil] = useState('');
  const [selectedSetor, setSelectedSetor] = useState('');
  const [selectedAtivo, setSelectedAtivo] = useState('todos');

  // Paginação
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modal de Criação / Edição
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    re: '',
    login: '',
    email: '',
    senha: '',
    perfil_id: '',
    setor_id: '',
    cargo: '',
    pode_atender: false,
    ativo: true,
    grupos: [] as Array<{ equipe_id: string; papel: 'atendente' | 'gestor' }>,
  });

  // Modal de Redefinição de Senha
  const [resetModalUser, setResetModalUser] = useState<any | null>(null);
  const [tempPassword, setTempPassword] = useState('123456');
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    loadAuxData();
  }, []);

  useEffect(() => {
    loadUsers();
  }, [page, limit, selectedPerfil, selectedSetor, selectedAtivo]);

  const loadAuxData = async () => {
    try {
      const [secRes, profRes, grpRes] = await Promise.all([api.getSectors(true), api.getProfiles(), api.getGroups()]);
      setSectors(secRes.sectors || []);
      setProfiles(profRes.profiles || []);
      setGroups(grpRes.groups || []);
    } catch (err) {
      console.error('Erro ao carregar setores/perfis/grupos:', err);
    }
  };

  const loadUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(limit));
      if (search.trim()) params.append('search', search.trim());
      if (selectedPerfil) params.append('perfil', selectedPerfil);
      if (selectedSetor) params.append('setor_id', selectedSetor);
      if (selectedAtivo !== 'todos') params.append('ativo', selectedAtivo);

      const data = await api.getUsers(`?${params.toString()}`);
      setUsers(data.users || []);
      if (data.pagination) {
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      console.error('Erro ao carregar usuários:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadUsers();
  };

  const handleOpenCreate = () => {
    setEditingUserId(null);
    setFormData({
      nome: '',
      re: '',
      login: '',
      email: '',
      senha: '',
      perfil_id: profiles.find((p) => p.codigo === 'colaborador')?.id || profiles[0]?.id || '',
      setor_id: '',
      cargo: '',
      pode_atender: false,
      ativo: true,
      grupos: [],
    });
    setShowModal(true);
  };

  const handleOpenEdit = (u: any) => {
    setEditingUserId(u.id);
    const userGroups = Array.isArray(u.equipes)
      ? u.equipes.map((eq: any) => ({
          equipe_id: eq.id,
          papel: eq.papel === 'gestor' ? 'gestor' : 'atendente',
        }))
      : [];
    setFormData({
      nome: u.nome,
      re: u.re,
      login: u.login,
      email: u.email || '',
      senha: '',
      perfil_id: profiles.find((p) => p.codigo === u.perfil_codigo)?.id || '',
      setor_id: u.setor_id || '',
      cargo: u.cargo || '',
      pode_atender: Boolean(u.pode_atender),
      ativo: Boolean(u.ativo),
      grupos: userGroups,
    });
    setShowModal(true);
  };

  const toggleFormGroup = (equipeId: string) => {
    setFormData((prev) => {
      const exists = prev.grupos.find((g) => g.equipe_id === equipeId);
      if (exists) {
        return { ...prev, grupos: prev.grupos.filter((g) => g.equipe_id !== equipeId) };
      }
      const selectedProfile = profiles.find((p) => p.id === prev.perfil_id);
      const defaultPapel = selectedProfile?.codigo === 'gestor' ? 'gestor' : 'atendente';
      return { ...prev, grupos: [...prev.grupos, { equipe_id: equipeId, papel: defaultPapel }] };
    });
  };

  const setFormGroupRole = (equipeId: string, papel: 'atendente' | 'gestor') => {
    setFormData((prev) => ({
      ...prev,
      grupos: prev.grupos.map((g) => (g.equipe_id === equipeId ? { ...g, papel } : g)),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUserId) {
        await api.updateUser(editingUserId, formData);
      } else {
        await api.createUser(formData);
      }
      setShowModal(false);
      loadUsers();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar usuário');
    }
  };

  // Toggle rápido de permissão técnica
  const handleTogglePodeAtender = async (u: any) => {
    try {
      const novoValor = !u.pode_atender;
      await api.updateUser(u.id, { pode_atender: novoValor });
      loadUsers();
    } catch (err: any) {
      alert(err.message || 'Erro ao alterar permissão de atendimento');
    }
  };

  // Toggle rápido de ativo/inativo
  const handleToggleAtivo = async (u: any) => {
    if (u.perfil_codigo === 'master') {
      alert('A conta Administrador Master não pode ser desativada.');
      return;
    }
    try {
      const novoValor = !u.ativo;
      await api.updateUser(u.id, { ativo: novoValor });
      loadUsers();
    } catch (err: any) {
      alert(err.message || 'Erro ao alterar status do usuário');
    }
  };

  // Modal de Redefinição de Senha
  const handleOpenResetPassword = (u: any) => {
    setResetModalUser(u);
    setTempPassword('123456');
    setResetSuccessMessage(null);
  };

  const handleConfirmResetPassword = async () => {
    if (!resetModalUser) return;
    try {
      setResetLoading(true);
      await api.resetPassword(resetModalUser.id, tempPassword);
      setResetSuccessMessage(
        `Senha temporária definida para "${tempPassword}". A alteração obrigatória de senha será exigida no próximo acesso de ${resetModalUser.nome}.`
      );
      loadUsers();
    } catch (err: any) {
      alert(err.message || 'Erro ao redefinir senha');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Topo do Módulo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>Gestão de Usuários</span>
            <span className="text-xs font-semibold bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full">
              {total} colaboradores
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Santa Casa de Pelotas • Gerenciamento completo de acessos, perfis, técnicos e redefinição de senhas
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 transition self-start sm:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Cadastrar Novo Usuário</span>
        </button>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por nome, R.E., login ou cargo..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* Filtro Perfil */}
            <select
              value={selectedPerfil}
              onChange={(e) => {
                setSelectedPerfil(e.target.value);
                setPage(1);
              }}
              className="py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white"
            >
              <option value="">Todos os Perfis</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.codigo}>
                  {p.nome}
                </option>
              ))}
            </select>

            {/* Filtro Setor */}
            <select
              value={selectedSetor}
              onChange={(e) => {
                setSelectedSetor(e.target.value);
                setPage(1);
              }}
              className="py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white"
            >
              <option value="">Todos os Setores</option>
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>

            {/* Filtro Status */}
            <select
              value={selectedAtivo}
              onChange={(e) => {
                setSelectedAtivo(e.target.value);
                setPage(1);
              }}
              className="py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white"
            >
              <option value="todos">Todos os Status</option>
              <option value="true">Apenas Ativos</option>
              <option value="false">Apenas Inativos</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition"
          >
            Buscar
          </button>
        </form>
      </div>

      {/* Tabela de Usuários */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center space-y-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
            <span>Carregando base de usuários da Santa Casa...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            Nenhum usuário encontrado para os critérios de busca selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-600 uppercase font-semibold text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Colaborador</th>
                  <th className="py-3 px-4">Login / R.E.</th>
                  <th className="py-3 px-4">Perfil</th>
                  <th className="py-3 px-4">Setor</th>
                  <th className="py-3 px-4 text-center">Atendimento Técnico</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u: any) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <span>{u.nome}</span>
                        {u.trocar_senha && (
                          <span
                            title="Troca de senha pendente no próximo acesso"
                            className="w-2 h-2 rounded-full bg-amber-500 inline-block"
                          />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">{u.cargo || 'Colaborador Santa Casa'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-blue-700 font-semibold">{u.login}</div>
                      <div className="text-[10px] text-slate-400 font-mono">RE: {u.re}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.perfil_codigo === 'master'
                            ? 'bg-purple-100 text-purple-800'
                            : u.perfil_codigo === 'gestor'
                            ? 'bg-amber-100 text-amber-800'
                            : u.perfil_codigo === 'tecnico'
                            ? 'bg-blue-100 text-blue-800'
                            : u.perfil_codigo === 'desenvolvedor'
                            ? 'bg-cyan-100 text-cyan-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.perfil_nome}
                      </span>
                      {Array.isArray(u.equipes) && u.equipes.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {u.equipes.map((eq: any) => (
                            <span
                              key={eq.id}
                              className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                              title={`Papel no grupo: ${eq.papel}`}
                            >
                              {eq.nome} ({eq.papel === 'gestor' ? 'Gestor' : 'Atendente'})
                            </span>
                          ))}
                        </div>
                      )}
                      {u.perfil_codigo !== 'master' &&
                        (u.pode_atender || ['tecnico', 'desenvolvedor', 'gestor'].includes(u.perfil_codigo)) &&
                        (!Array.isArray(u.equipes) || u.equipes.length === 0 || !u.pode_atender) && (
                          <div className="text-[10px] font-semibold text-rose-600 mt-1">
                            {!Array.isArray(u.equipes) || u.equipes.length === 0
                              ? 'Vínculo incompleto: sem grupo de atendimento'
                              : 'Vínculo incompleto: atendimento desabilitado'}
                          </div>
                        )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {u.setor_nome ? (
                        <span>{u.setor_nome}</span>
                      ) : (
                        <span className="text-slate-400 italic">Pendente vinculação</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePodeAtender(u)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer inline-flex items-center gap-1 ${
                          u.pode_atender
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                        title="Clique para alternar permissão de atender chamados da TI"
                      >
                        <Headphones className="w-3 h-3" />
                        <span>{u.pode_atender ? 'Habilitado' : 'Não Habilitado'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleAtivo(u)}
                        className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-md transition ${
                          u.ativo
                            ? 'text-emerald-700 hover:bg-emerald-50'
                            : 'text-slate-400 hover:bg-slate-100'
                        }`}
                        title="Clique para ativar/desativar usuário"
                      >
                        {u.ativo ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                            Ativo
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 mr-1 text-slate-400" />
                            Inativo
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => handleOpenResetPassword(u)}
                          className="p-1.5 hover:bg-amber-50 text-amber-600 rounded-lg transition"
                          title="Redefinir senha temporária"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition"
                          title="Editar dados cadastrais"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Rodapé com Paginação */}
        <div className="bg-slate-50/70 border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Mostrando página <strong className="text-slate-800">{page}</strong> de{' '}
            <strong className="text-slate-800">{totalPages}</strong> ({total} registros no total)
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1">
              <span className="text-[11px] text-slate-500">Por página:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
              >
                <option value={15}>15</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <div className="flex items-center space-x-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition"
                title="Página Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition"
                title="Próxima Página"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Criação / Edição */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Edit2 className="w-4 h-4 text-blue-600" />
              <span>{editingUserId ? 'Editar Colaborador / Técnico' : 'Cadastrar Novo Usuário'}</span>
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo *</label>
                  <input
                    type="text"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    required
                    className="w-full border rounded-xl p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">R.E. *</label>
                  <input
                    type="text"
                    value={formData.re}
                    onChange={(e) => setFormData({ ...formData, re: e.target.value })}
                    required
                    className="w-full border rounded-xl p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Login de Acesso *</label>
                  <input
                    type="text"
                    value={formData.login}
                    onChange={(e) => setFormData({ ...formData, login: e.target.value })}
                    required
                    className="w-full border rounded-xl p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {editingUserId ? 'Nova Senha (opcional)' : 'Senha Inicial *'}
                  </label>
                  <input
                    type="password"
                    value={formData.senha}
                    onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
                    required={!editingUserId}
                    placeholder={editingUserId ? 'Deixe vazio para manter atual' : 'Senha temporária (ex: 123456)'}
                    className="w-full border rounded-xl p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Perfil de Acesso *</label>
                  <select
                    value={formData.perfil_id}
                    onChange={(e) => setFormData({ ...formData, perfil_id: e.target.value })}
                    required
                    className="w-full border rounded-xl p-2 text-xs bg-white"
                  >
                    {profiles
                      // O perfil Administrador Master só pode ser concedido pelo próprio Master (validado também no servidor)
                      .filter((p) => p.codigo !== 'master' || currentUser?.perfil_codigo === 'master' || p.id === formData.perfil_id)
                      .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Setor Hospitalar</label>
                  <select
                    value={formData.setor_id}
                    onChange={(e) => setFormData({ ...formData, setor_id: e.target.value })}
                    className="w-full border rounded-xl p-2 text-xs bg-white"
                  >
                    <option value="">Sem setor definido</option>
                    {sectors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cargo / Especialidade</label>
                <input
                  type="text"
                  value={formData.cargo}
                  onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                  placeholder="Ex: Técnico de Enfermagem, Médico, Assistente Administrativo"
                  className="w-full border rounded-xl p-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">E-mail Institucional</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="nome@santacasadepelotas.com.br"
                  className="w-full border rounded-xl p-2 text-xs"
                />
              </div>

              <div className="space-y-2 pt-2 border-t">
                <label className="block text-xs font-bold text-slate-700">
                  Grupos de Atendimento Autorizados
                </label>
                <div className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  {groups.length === 0 ? (
                    <span className="text-[11px] text-slate-400">Nenhum grupo disponível</span>
                  ) : (
                    groups.map((grp: any) => {
                      const selected = formData.grupos.find((g) => g.equipe_id === grp.id);
                      return (
                        <div key={grp.id} className="flex items-center justify-between gap-2">
                          <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(selected)}
                              onChange={() => toggleFormGroup(grp.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                            />
                            <span className="font-medium">{grp.nome}</span>
                          </label>
                          {selected && (
                            <select
                              value={selected.papel}
                              onChange={(e) =>
                                setFormGroupRole(grp.id, e.target.value === 'gestor' ? 'gestor' : 'atendente')
                              }
                              className="border border-slate-200 rounded-lg px-2 py-1 text-[11px] bg-white"
                            >
                              <option value="atendente">Atendente</option>
                              <option value="gestor">Gestor do Grupo</option>
                            </select>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t">
                <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.pode_atender}
                    onChange={(e) => setFormData({ ...formData, pode_atender: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <span>Permitir Atendimento de Chamados (Habilita Fila Técnica e Meus Atendimentos)</span>
                </label>

                <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.ativo}
                    onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <span>Usuário Ativo no Sistema</span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Redefinição de Senha Administrativa */}
      {resetModalUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-amber-600 font-bold text-sm">
              <KeyRound className="w-5 h-5" />
              <span>Redefinir Senha do Colaborador</span>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <p>
                Colaborador: <strong>{resetModalUser.nome}</strong>
              </p>
              <p>
                Login: <strong>{resetModalUser.login}</strong> (RE: {resetModalUser.re})
              </p>
            </div>

            {resetSuccessMessage ? (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                  {resetSuccessMessage}
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => setResetModalUser(null)}
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nova Senha Temporária Providenciada *
                  </label>
                  <input
                    type="text"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    className="w-full border rounded-xl p-2.5 text-xs font-mono font-bold bg-slate-50"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    O sistema exigirá obrigatoriamente que o colaborador troque essa senha assim que fizer o login.
                  </p>
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setResetModalUser(null)}
                    className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={resetLoading}
                    onClick={handleConfirmResetPassword}
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow"
                  >
                    {resetLoading ? 'Gravando...' : 'Confirmar Redefinição'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
