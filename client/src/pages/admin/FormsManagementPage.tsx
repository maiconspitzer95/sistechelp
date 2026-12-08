import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { FormFieldOption } from '../../types';
import {
  Sliders,
  Monitor,
  Wifi,
  Plus,
  Search,
  Edit2,
  CheckCircle,
  XCircle,
  Trash2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Layers,
  ArrowUpDown,
  Wrench,
} from 'lucide-react';

const TAB_FIELD_MAP: Record<'software' | 'hardware-rede' | 'manutencao', string> = {
  software: 'sistema_problema',
  'hardware-rede': 'tipo_equipamento',
  manutencao: 'area_manutencao',
};

export const FormsManagementPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'software' | 'hardware-rede' | 'manutencao'>('software');
  const [options, setOptions] = useState<FormFieldOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal de Adicionar / Editar
  const [showModal, setShowModal] = useState(false);
  const [editingOption, setEditingOption] = useState<FormFieldOption | null>(null);
  const [modalNome, setModalNome] = useState('');
  const [modalOrdem, setModalOrdem] = useState<number>(1);
  const [modalAtivo, setModalAtivo] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Modal de Confirmação de Exclusão
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingOption, setDeletingOption] = useState<FormFieldOption | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isMaster = user?.perfil_codigo === 'master';

  useEffect(() => {
    loadOptions();
  }, [activeTab]);

  const loadOptions = async () => {
    try {
      setLoading(true);
      setError(null);
      const fieldName = TAB_FIELD_MAP[activeTab];
      const res = await api.getFormOptions(`?category=${activeTab}&field=${fieldName}&all=true`);
      setOptions(res.options || []);
    } catch (err: any) {
      console.error('Erro ao carregar opções:', err);
      setError(err.message || 'Erro ao carregar opções de formulário');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingOption(null);
    setModalNome('');
    setModalAtivo(true);
    // Próxima ordem sugerida
    const maxOrdem = options.reduce((max, opt) => (opt.ordem > max ? opt.ordem : max), 0);
    setModalOrdem(maxOrdem + 1);
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (opt: FormFieldOption) => {
    setEditingOption(opt);
    setModalNome(opt.nome);
    setModalOrdem(opt.ordem);
    setModalAtivo(opt.ativo);
    setModalError(null);
    setShowModal(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalNome.trim()) {
      setModalError('O nome da opção é obrigatório');
      return;
    }

    try {
      setSaving(true);
      setModalError(null);

      const fieldName = TAB_FIELD_MAP[activeTab];

      if (editingOption) {
        // Atualização
        await api.updateFormOption(editingOption.id, {
          nome: modalNome.trim(),
          ordem: Number(modalOrdem),
          ativo: modalAtivo,
        });
        setSuccessMsg(`Opção "${modalNome.trim()}" atualizada com sucesso!`);
      } else {
        // Criação
        await api.createFormOption({
          categoria_slug: activeTab,
          nome_campo: fieldName,
          nome: modalNome.trim(),
          ordem: Number(modalOrdem),
          ativo: modalAtivo,
        });
        setSuccessMsg(`Nova opção "${modalNome.trim()}" cadastrada com sucesso!`);
      }

      setShowModal(false);
      await loadOptions();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setModalError(err.message || 'Erro ao salvar opção');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (opt: FormFieldOption) => {
    try {
      const novoStatus = !opt.ativo;
      await api.updateFormOption(opt.id, { ativo: novoStatus });
      setSuccessMsg(`Opção "${opt.nome}" ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      await loadOptions();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar status da opção');
    }
  };

  const handleOpenDeleteModal = (opt: FormFieldOption) => {
    setDeletingOption(opt);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingOption) return;
    try {
      setDeleting(true);
      await api.deleteFormOption(deletingOption.id);
      setSuccessMsg(`Opção "${deletingOption.nome}" excluída com sucesso!`);
      setShowDeleteModal(false);
      setDeletingOption(null);
      await loadOptions();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir opção');
    } finally {
      setDeleting(false);
    }
  };

  // Filtragem pela busca
  const filteredOptions = options.filter((opt) =>
    opt.nome.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  if (!isMaster) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Acesso Restrito ao Administrador Master</h2>
        <p className="text-sm text-slate-500">
          Você não possui permissão para acessar o gerenciamento de configurações dos formulários do SIC.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Topo / Cabeçalho */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Configuração dos Formulários</h1>
            <p className="text-xs text-slate-500">
              Gerencie dinamicamente as opções dos campos de seleção das categorias Software e Hardware e Rede
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-1.5 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Adicionar Opção</span>
        </button>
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

      {/* Navegação por Abas */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('software')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeTab === 'software'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Monitor className="w-4 h-4" />
          <span>Software</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full ${
              activeTab === 'software' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Campo: Qual Sistema ou Módulo Apresenta Problemas?
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('hardware-rede')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeTab === 'hardware-rede'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Wifi className="w-4 h-4" />
          <span>Hardware e Rede</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full ${
              activeTab === 'hardware-rede' ? 'bg-cyan-700 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Campo: Tipo de Equipamento ou Serviço
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('manutencao')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeTab === 'manutencao'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Manutenção</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full ${
              activeTab === 'manutencao' ? 'bg-amber-700 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Campo: Área de manutenção
          </span>
        </button>
      </div>

      {/* Painel Principal com Tabela e Busca */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Barra de Pesquisa e Indicador */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={`Pesquisar opções em ${activeTab === 'software' ? 'Software' : activeTab === 'hardware-rede' ? 'Hardware e Rede' : 'Manutenção'}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="text-xs text-slate-500 font-medium flex items-center space-x-2">
            <span>Total de opções: <strong>{filteredOptions.length}</strong></span>
            <span>•</span>
            <span className="text-emerald-700 font-semibold">
              {filteredOptions.filter((o) => o.ativo).length} ativas
            </span>
          </div>
        </div>

        {/* Tabela de Opções */}
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Carregando opções...</div>
        ) : filteredOptions.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Layers className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-medium text-slate-600">Nenhuma opção encontrada</p>
            <p className="text-xs text-slate-400">
              {searchTerm ? 'Tente outros termos de pesquisa ou limpe o filtro.' : 'Clique em "+ Adicionar Opção" para cadastrar.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Ordem</th>
                  <th className="py-3 px-5">Nome da Opção</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-center">Vínculos Históricos</th>
                  <th className="py-3 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOptions.map((opt) => (
                  <tr key={opt.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-500 w-20">
                      <span className="px-2 py-0.5 bg-slate-100 rounded-md">#{opt.ordem}</span>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-800">{opt.nome}</div>
                      <div className="text-[10px] text-slate-400">
                        {activeTab === 'software' ? 'Sistema / Módulo' : 'Equipamento / Serviço'}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      {opt.ativo ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                          <XCircle className="w-3 h-3 mr-1" />
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      {opt.total_chamados_vinculados && opt.total_chamados_vinculados > 0 ? (
                        <span
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200"
                          title={`${opt.total_chamados_vinculados} chamado(s) utilizam esta opção`}
                        >
                          {opt.total_chamados_vinculados} chamado(s)
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Sem vínculos</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1 whitespace-nowrap">
                      {/* Editar */}
                      <button
                        onClick={() => handleOpenEditModal(opt)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] transition inline-flex items-center gap-1"
                        title="Editar nome ou ordem"
                      >
                        <Edit2 className="w-3 h-3 text-slate-500" />
                        <span>Editar</span>
                      </button>

                      {/* Ativar / Desativar */}
                      <button
                        onClick={() => handleToggleStatus(opt)}
                        className={`px-2.5 py-1 rounded-lg border font-semibold text-[11px] transition inline-flex items-center gap-1 ${
                          opt.ativo
                            ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                            : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                        }`}
                        title={opt.ativo ? 'Desativar opção (oculta dos novos formulários)' : 'Reativar opção'}
                      >
                        {opt.ativo ? (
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

                      {/* Excluir (Permitido quando não há vínculos) */}
                      <button
                        onClick={() => handleOpenDeleteModal(opt)}
                        className={`px-2.5 py-1 rounded-lg border font-semibold text-[11px] transition inline-flex items-center gap-1 ${
                          opt.total_chamados_vinculados && opt.total_chamados_vinculados > 0
                            ? 'border-slate-100 text-slate-300 hover:border-slate-200 hover:text-slate-500'
                            : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                        }`}
                        title={
                          opt.total_chamados_vinculados && opt.total_chamados_vinculados > 0
                            ? 'Opção vinculada a chamados. Desative para preservar o histórico.'
                            : 'Excluir opção definitivamente'
                        }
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

      {/* Modal de Criação / Edição */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-blue-600" />
                <span>{editingOption ? 'Editar Opção' : 'Nova Opção de Formulário'}</span>
              </h3>
              <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {activeTab === 'software' ? 'Software' : 'Hardware e Rede'}
              </span>
            </div>

            {modalError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center space-x-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nome da Opção *
                </label>
                <input
                  type="text"
                  required
                  value={modalNome}
                  onChange={(e) => setModalNome(e.target.value)}
                  placeholder={activeTab === 'software' ? 'Ex: SISHOS, Tasy, MV, E-mail...' : 'Ex: Computador, Impressora, Wi-Fi...'}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Ordem de Exibição
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={modalOrdem}
                    onChange={(e) => setModalOrdem(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Status Inicial
                  </label>
                  <select
                    value={modalAtivo ? 'true' : 'false'}
                    onChange={(e) => setModalAtivo(e.target.value === 'true')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo (Oculto)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || !modalNome.trim()}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
                >
                  {saving ? 'Salvando...' : 'Salvar Opção'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {showDeleteModal && deletingOption && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-800">
                Excluir Opção "{deletingOption.nome}"?
              </h3>

              {deletingOption.total_chamados_vinculados && deletingOption.total_chamados_vinculados > 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 text-left space-y-1.5">
                  <p className="font-bold">⚠️ Vínculo com Histórico de Chamados</p>
                  <p>
                    Esta opção está registrada em <strong>{deletingOption.total_chamados_vinculados} chamado(s)</strong> no sistema.
                    Para não corromper os dados históricos, a exclusão física é bloqueada.
                  </p>
                  <p className="font-medium text-amber-800">
                    👉 Recomendado: Clique em <strong>Desativar</strong> para ocultá-la de novos formulários sem perder o histórico.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Esta opção não possui vínculos históricos e será removida permanentemente do banco de dados. Deseja continuar?
                </p>
              )}
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingOption(null);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Voltar
              </button>

              {deletingOption.total_chamados_vinculados && deletingOption.total_chamados_vinculados > 0 ? (
                <button
                  type="button"
                  onClick={async () => {
                    await handleToggleStatus(deletingOption);
                    setShowDeleteModal(false);
                    setDeletingOption(null);
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
                >
                  Desativar Opção
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
                >
                  {deleting ? 'Excluindo...' : 'Confirmar Exclusão'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
