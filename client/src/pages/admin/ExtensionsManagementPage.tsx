import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { RamalItem, RamaisStats, RamaisDiffPreview } from '../../types';
import {
  Phone,
  PhoneCall,
  Search,
  Plus,
  Upload,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  AlertTriangle,
  History,
  FileText,
  Clock,
  ArrowRight,
  RefreshCw,
  X,
  FileCheck,
} from 'lucide-react';

export const ExtensionsManagementPage: React.FC = () => {
  const { user } = useAuth();
  const isMaster = user?.perfil_codigo === 'master';

  const [ramais, setRamais] = useState<RamalItem[]>([]);
  const [stats, setStats] = useState<RamaisStats>({
    total_geral: 0,
    total_ativos: 0,
    total_inativos: 0,
    ultima_atualizacao: null,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativo' | 'inativo'>('todos');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal de Adicionar / Editar Ramal Manual
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingRamal, setEditingRamal] = useState<RamalItem | null>(null);
  const [formSetor, setFormSetor] = useState('');
  const [formRamal, setFormRamal] = useState('');
  const [formDescricao, setFormDescricao] = useState('');
  const [formObservacoes, setFormObservacoes] = useState('');
  const [formAtivo, setFormAtivo] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal de Exclusão
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingRamal, setDeletingRamal] = useState<RamalItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal e Fluxo de Atualização via PDF
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingPreview, setUploadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<RamaisDiffPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [applyingImport, setApplyingImport] = useState(false);
  const [desativarRemovidos, setDesativarRemovidos] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal de Histórico de Importações
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    loadRamais();
  }, [statusFilter]);

  const loadRamais = async () => {
    try {
      setLoading(true);
      setError(null);
      const queryParams = new URLSearchParams();
      if (statusFilter !== 'todos') queryParams.append('status', statusFilter);
      queryParams.append('limit', '150');

      const res = await api.getExtensions(`?${queryParams.toString()}`);
      setRamais(res.extensions || res.data || []);
      if (res.stats) {
        setStats(res.stats);
      }
    } catch (err: any) {
      console.error('Erro ao carregar ramais:', err);
      setError(err.message || 'Erro ao carregar lista de ramais');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingRamal(null);
    setFormSetor('');
    setFormRamal('');
    setFormDescricao('');
    setFormObservacoes('');
    setFormAtivo(true);
    setFormError(null);
    setShowFormModal(true);
  };

  const handleOpenEditModal = (r: RamalItem) => {
    setEditingRamal(r);
    setFormSetor(r.setor);
    setFormRamal(r.ramal);
    setFormDescricao(r.descricao || '');
    setFormObservacoes(r.observacoes || '');
    setFormAtivo(r.ativo);
    setFormError(null);
    setShowFormModal(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSetor.trim() || !formRamal.trim()) {
      setFormError('Setor e Ramal são campos obrigatórios');
      return;
    }

    try {
      setSaving(true);
      setFormError(null);

      if (editingRamal) {
        await api.updateExtension(editingRamal.id, {
          setor: formSetor.trim(),
          ramal: formRamal.trim(),
          descricao: formDescricao.trim() || null,
          observacoes: formObservacoes.trim() || null,
          ativo: formAtivo,
        });
        setSuccessMsg(`Ramal do setor "${formSetor.trim()}" atualizado com sucesso!`);
      } else {
        await api.createExtension({
          setor: formSetor.trim(),
          ramal: formRamal.trim(),
          descricao: formDescricao.trim() || null,
          observacoes: formObservacoes.trim() || null,
          ativo: formAtivo,
        });
        setSuccessMsg(`Novo ramal "${formRamal.trim()}" (${formSetor.trim()}) adicionado com sucesso!`);
      }

      setShowFormModal(false);
      await loadRamais();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setFormError(err.message || 'Erro ao salvar ramal');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (r: RamalItem) => {
    try {
      const novoStatus = !r.ativo;
      await api.updateExtension(r.id, { ativo: novoStatus });
      setSuccessMsg(`Ramal "${r.ramal}" (${r.setor}) ${novoStatus ? 'reativado' : 'desativado'} com sucesso!`);
      await loadRamais();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar status');
    }
  };

  const handleOpenDelete = (r: RamalItem) => {
    setDeletingRamal(r);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingRamal) return;
    try {
      setDeleting(true);
      await api.deleteExtension(deletingRamal.id);
      setSuccessMsg(`Ramal do setor "${deletingRamal.setor}" excluído com sucesso!`);
      setShowDeleteModal(false);
      setDeletingRamal(null);
      await loadRamais();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir ramal');
    } finally {
      setDeleting(false);
    }
  };

  // Upload e Prévia do PDF
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setPreviewError('Por favor, selecione um arquivo em formato PDF.');
      return;
    }

    setSelectedFile(file);
    setPreviewError(null);
    setPreviewData(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadingPreview(true);
      const res = await api.previewPdfExtensions(formData);
      setPreviewData(res);
    } catch (err: any) {
      setPreviewError(err.message || 'Erro ao processar prévia do documento');
    } finally {
      setUploadingPreview(false);
    }
  };

  const handleConfirmApplyPdf = async () => {
    if (!previewData) return;
    try {
      setApplyingImport(true);
      setPreviewError(null);

      await api.applyPdfExtensions({
        filename: previewData.filename,
        filesize: previewData.filesize,
        extracted: previewData.extracted,
        desativar_removidos: desativarRemovidos,
      });

      setSuccessMsg(`Lista de ramais atualizada com sucesso a partir de "${previewData.filename}"!`);
      setShowUploadModal(false);
      setPreviewData(null);
      setSelectedFile(null);
      await loadRamais();
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setPreviewError(err.message || 'Erro ao aplicar importação');
    } finally {
      setApplyingImport(false);
    }
  };

  const handleOpenHistory = async () => {
    setShowHistoryModal(true);
    try {
      setLoadingHistory(true);
      const res = await api.getExtensionsHistory();
      setHistoryList(res.history || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const filteredRamais = ramais.filter((r) => {
    const s = searchTerm.toLowerCase().trim();
    if (!s) return true;
    return (
      r.setor.toLowerCase().includes(s) ||
      r.ramal.toLowerCase().includes(s) ||
      (r.descricao && r.descricao.toLowerCase().includes(s)) ||
      (r.observacoes && r.observacoes.toLowerCase().includes(s))
    );
  });

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return 'Nunca';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  if (!isMaster) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Acesso Restrito ao Administrador Master</h2>
        <p className="text-sm text-slate-500">
          Você não possui permissão para gerenciar a lista de ramais da Santa Casa de Pelotas.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Topo / Cabeçalho */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-800">Lista de Ramais</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 uppercase tracking-wide">
                Oficial Santa Casa
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Base oficial consultada pelo assistente virtual Chip e colaboradores da Santa Casa de Pelotas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {/* Botão Histórico */}
          <button
            onClick={handleOpenHistory}
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center space-x-1.5"
            title="Ver histórico de importações"
          >
            <History className="w-4 h-4 text-slate-500" />
            <span>Histórico</span>
          </button>

          {/* Botão Atualizar Lista de Ramais (PDF) */}
          <button
            onClick={() => {
              setSelectedFile(null);
              setPreviewData(null);
              setPreviewError(null);
              setShowUploadModal(true);
            }}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-1.5"
            title="Importar novo arquivo PDF da lista de ramais"
          >
            <Upload className="w-4 h-4" />
            <span>Atualizar Lista de Ramais</span>
          </button>

          {/* Botão Adicionar Manual */}
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Adicionar Ramal</span>
          </button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Total de Ramais
          </span>
          <span className="text-2xl font-black text-slate-800">{stats.total_geral}</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
            Ramais Ativos
          </span>
          <span className="text-2xl font-black text-emerald-600">{stats.total_ativos}</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Desativados
          </span>
          <span className="text-2xl font-black text-slate-500">{stats.total_inativos}</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Última Atualização
          </span>
          <span className="text-xs font-bold text-slate-700 block mt-1">
            {formatDate(stats.ultima_atualizacao)}
          </span>
        </div>
      </div>

      {/* Alertas */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center space-x-2 animate-fade-in">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center space-x-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabela com Filtros e Pesquisa */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Barra Superior */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Campo de Busca */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Pesquisar por setor, número do ramal ou descrição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Filtro de Status */}
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="todos">Todos</option>
              <option value="ativo">Somente Ativos</option>
              <option value="inativo">Somente Desativados</option>
            </select>
          </div>
        </div>

        {/* Listagem */}
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Carregando lista de ramais...</div>
        ) : filteredRamais.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Phone className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-medium text-slate-600">Nenhum ramal encontrado</p>
            <p className="text-xs text-slate-400">
              {searchTerm ? 'Tente outros termos na busca ou limpe o filtro.' : 'Clique em "+ Adicionar Ramal" ou atualize a lista via PDF.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Setor ou Unidade</th>
                  <th className="py-3 px-5">Número do Ramal</th>
                  <th className="py-3 px-5">Descrição / Localização</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRamais.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-5">
                      <div className="font-bold text-slate-800">{r.setor}</div>
                      {r.observacoes && (
                        <div className="text-[10px] text-slate-400 truncate max-w-xs">{r.observacoes}</div>
                      )}
                    </td>
                    <td className="py-3 px-5 font-mono font-bold text-blue-700">
                      <span className="px-2.5 py-1 bg-blue-50 border border-blue-200/80 rounded-lg">
                        {r.ramal}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-slate-600">
                      {r.descricao || <span className="text-slate-300 italic">—</span>}
                    </td>
                    <td className="py-3 px-5">
                      {r.ativo ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                          <XCircle className="w-3 h-3 mr-1" />
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right space-x-1 whitespace-nowrap">
                      {/* Editar */}
                      <button
                        onClick={() => handleOpenEditModal(r)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] transition inline-flex items-center gap-1"
                        title="Editar setor ou ramal"
                      >
                        <Edit2 className="w-3 h-3 text-slate-500" />
                        <span>Editar</span>
                      </button>

                      {/* Ativar / Desativar */}
                      <button
                        onClick={() => handleToggleStatus(r)}
                        className={`px-2.5 py-1 rounded-lg border font-semibold text-[11px] transition inline-flex items-center gap-1 ${
                          r.ativo
                            ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                            : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                        }`}
                        title={r.ativo ? 'Desativar ramal' : 'Reativar ramal'}
                      >
                        {r.ativo ? (
                          <>
                            <XCircle className="w-3 h-3 text-amber-600" />
                            <span>Desativar</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>Reativar</span>
                          </>
                        )}
                      </button>

                      {/* Excluir com confirmação */}
                      <button
                        onClick={() => handleOpenDelete(r)}
                        className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] transition inline-flex items-center gap-1"
                        title="Excluir ramal"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Excluir</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Adicionar / Editar */}
      {showFormModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Phone className="w-5 h-5 text-blue-600" />
                <span>{editingRamal ? 'Editar Ramal' : 'Novo Ramal Interno'}</span>
              </h3>
              <button
                onClick={() => setShowFormModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center space-x-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveForm} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Setor ou Unidade *
                </label>
                <input
                  type="text"
                  required
                  value={formSetor}
                  onChange={(e) => setFormSetor(e.target.value)}
                  placeholder="Ex: Farmácia Central, Bloco Cirúrgico..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Número do Ramal *
                </label>
                <input
                  type="text"
                  required
                  value={formRamal}
                  onChange={(e) => setFormRamal(e.target.value)}
                  placeholder="Ex: 713 ou 703 - 893"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Descrição ou Localização (Opcional)
                </label>
                <input
                  type="text"
                  value={formDescricao}
                  onChange={(e) => setFormDescricao(e.target.value)}
                  placeholder="Ex: Prédio Central 2º andar, Posto 4..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Status
                </label>
                <select
                  value={formAtivo ? 'true' : 'false'}
                  onChange={(e) => setFormAtivo(e.target.value === 'true')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:bg-white"
                >
                  <option value="true">Ativo (visível para o Chip e colaboradores)</option>
                  <option value="false">Desativado (inativo)</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || !formSetor.trim() || !formRamal.trim()}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
                >
                  {saving ? 'Salvando...' : 'Salvar Registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Exclusão */}
      {showDeleteModal && deletingRamal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-800">Confirmar Exclusão</h3>
              <p className="text-xs text-slate-500">
                Deseja realmente remover o ramal <strong>{deletingRamal.ramal}</strong> do setor{' '}
                <strong>{deletingRamal.setor}</strong>?
              </p>
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200 text-left mt-2">
                Dica: Se o ramal for reativado futuramente, prefira <strong>Desativar</strong> em vez de excluir.
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingRamal(null);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {deleting ? 'Excluindo...' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Atualização via PDF com Prévia de Diferenças */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Atualizar Lista de Ramais (PDF)</h3>
                  <p className="text-xs text-slate-400">
                    O sistema extrairá os registros e apresentará uma prévia das alterações para aprovação
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{previewError}</span>
              </div>
            )}

            {/* Etapa 1: Seleção de Arquivo */}
            {!previewData && (
              <div className="space-y-4 py-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-cyan-200 hover:border-cyan-400 bg-cyan-50/30 hover:bg-cyan-50/60 rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <div className="w-12 h-12 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      {selectedFile ? selectedFile.name : 'Clique para selecionar o novo arquivo PDF de ramais'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Aceita documentos no formato "Lista de Ramal.pdf" da Santa Casa de Pelotas
                    </p>
                  </div>
                </div>

                {uploadingPreview && (
                  <div className="text-center py-4 text-xs font-medium text-cyan-800 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-cyan-600" />
                    <span>Analisando PDF e calculando diferenças...</span>
                  </div>
                )}
              </div>
            )}

            {/* Etapa 2: Prévia das Diferenças */}
            {previewData && (
              <div className="space-y-4 overflow-y-auto flex-1 pr-1">
                {/* Resumo do Diff */}
                <div className="grid grid-cols-4 gap-2.5 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Total PDF</span>
                    <span className="text-lg font-black text-slate-800">{previewData.total_pdf}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                    <span className="text-[10px] font-bold uppercase block">Novos (+{previewData.resumo.novos})</span>
                    <span className="text-lg font-black">{previewData.resumo.novos}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                    <span className="text-[10px] font-bold uppercase block">Alterados</span>
                    <span className="text-lg font-black">{previewData.resumo.alterados}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                    <span className="text-[10px] font-bold uppercase block">Ausentes (-{previewData.resumo.removidos})</span>
                    <span className="text-lg font-black">{previewData.resumo.removidos}</span>
                  </div>
                </div>

                {/* Opção de Desativação de Ausentes */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-700 block">Registros Ausentes no Novo Documento</span>
                    <span className="text-[11px] text-slate-500">
                      Desativar mantém os registros históricos inativos em vez de apagar do banco.
                    </span>
                  </div>
                  <label className="flex items-center space-x-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={desativarRemovidos}
                      onChange={(e) => setDesativarRemovidos(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Desativar</span>
                  </label>
                </div>

                {/* Listas de Detalhes do Diff */}
                {previewData.diff.novos.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wide flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" /> Novos Setores / Ramais ({previewData.diff.novos.length})
                    </h4>
                    <div className="max-h-32 overflow-y-auto border border-emerald-200 rounded-xl bg-emerald-50/50 p-2 text-xs space-y-1">
                      {previewData.diff.novos.map((n, i) => (
                        <div key={i} className="flex justify-between text-[11px]">
                          <span className="font-semibold text-slate-700">{n.setor}</span>
                          <span className="font-mono font-bold text-emerald-700">Ramal {n.ramal}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewData.diff.alterados.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wide flex items-center gap-1">
                      <RefreshCw className="w-3.5 h-3.5" /> Ramais Alterados ({previewData.diff.alterados.length})
                    </h4>
                    <div className="max-h-32 overflow-y-auto border border-amber-200 rounded-xl bg-amber-50/50 p-2 text-xs space-y-1">
                      {previewData.diff.alterados.map((a, i) => (
                        <div key={i} className="flex justify-between items-center text-[11px]">
                          <span className="font-semibold text-slate-700">{a.setor}</span>
                          <div className="flex items-center gap-1 font-mono">
                            <span className="line-through text-slate-400">{a.ramal_anterior}</span>
                            <ArrowRight className="w-3 h-3 text-amber-600" />
                            <span className="font-bold text-amber-700">{a.ramal_novo}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewData.diff.removidos.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wide flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Setores Ausentes no PDF ({previewData.diff.removidos.length})
                    </h4>
                    <div className="max-h-32 overflow-y-auto border border-rose-200 rounded-xl bg-rose-50/50 p-2 text-xs space-y-1">
                      {previewData.diff.removidos.map((r, i) => (
                        <div key={i} className="flex justify-between text-[11px]">
                          <span className="font-semibold text-slate-700">{r.setor}</span>
                          <span className="font-mono text-rose-700">Ramal {r.ramal}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewData(null);
                      setSelectedFile(null);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
                  >
                    ← Escolher outro arquivo
                  </button>

                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowUploadModal(false)}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmApplyPdf}
                      disabled={applyingImport}
                      className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm flex items-center space-x-1.5"
                    >
                      <FileCheck className="w-4 h-4" />
                      <span>{applyingImport ? 'Aplicando Atualização...' : 'Confirmar e Atualizar Base'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Histórico de Importações */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                <span>Histórico de Importações de Ramais</span>
              </h3>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {loadingHistory ? (
                <div className="p-6 text-center text-xs text-slate-400">Carregando histórico...</div>
              ) : historyList.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">Nenhuma importação registrada ainda.</div>
              ) : (
                historyList.map((h) => (
                  <div key={h.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-800">{h.nome_arquivo}</span>
                      <span className="text-[10px] text-slate-400">{formatDate(h.created_at)}</span>
                    </div>
                    <div className="flex gap-3 text-[11px] text-slate-600">
                      <span>Total: <strong>{h.total_registros}</strong></span>
                      <span className="text-emerald-700">Novos: <strong>+{h.novos}</strong></span>
                      <span className="text-amber-700">Alterados: <strong>{h.alterados}</strong></span>
                      <span className="text-rose-700">Removidos: <strong>-{h.removidos}</strong></span>
                    </div>
                    {h.usuario_nome && (
                      <div className="text-[10px] text-slate-400">Importado por: {h.usuario_nome}</div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
