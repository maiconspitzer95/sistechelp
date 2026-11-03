import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Sector } from '../../types';
import { Building2, Plus, CheckCircle2, XCircle, Edit2, Search } from 'lucide-react';

export const SectorsManagementPage: React.FC = () => {
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    eh_setor_atendimento: false,
    ativo: true,
  });

  useEffect(() => {
    loadSectors();
  }, []);

  const loadSectors = async () => {
    try {
      setLoading(true);
      const res = await api.getSectors(true);
      const list = res.sectors || [];
      // Ordenar alfabeticamente
      list.sort((a: Sector, b: Sector) => a.nome.localeCompare(b.nome));
      setSectors(list);
    } catch (err) {
      console.error('Erro ao carregar setores:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({ nome: '', eh_setor_atendimento: false, ativo: true });
    setShowModal(true);
  };

  const handleOpenEdit = (s: Sector) => {
    setEditingId(s.id);
    setFormData({
      nome: s.nome,
      eh_setor_atendimento: Boolean(s.eh_setor_atendimento),
      ativo: Boolean(s.ativo),
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNome = formData.nome.trim();

    if (!trimmedNome) {
      alert('Por favor, informe o nome do setor.');
      return;
    }

    // Validação local contra duplicidades
    const exists = sectors.some(
      (s) => s.nome.toLowerCase().trim() === trimmedNome.toLowerCase() && s.id !== editingId
    );
    if (exists) {
      alert('Já existe um setor cadastrado com este nome.');
      return;
    }

    try {
      if (editingId) {
        await api.updateSector(editingId, {
          nome: trimmedNome,
          eh_setor_atendimento: formData.eh_setor_atendimento,
          ativo: formData.ativo,
        });
      } else {
        await api.createSector({
          nome: trimmedNome,
          eh_setor_atendimento: formData.eh_setor_atendimento,
        });
      }
      setShowModal(false);
      loadSectors();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar setor');
    }
  };

  const filteredSectors = sectors.filter((s) =>
    s.nome.toLowerCase().includes(search.toLowerCase().trim())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" />
            <span>Setores Hospitalares da Santa Casa</span>
            <span className="text-xs font-semibold bg-teal-100 text-teal-800 px-2.5 py-0.5 rounded-full">
              {sectors.length} setores
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Arquitetura modular preparada para TI, Manutenção, Engenharia Clínica e Patrimônio
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 transition self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Setor</span>
        </button>
      </div>

      {/* Barra de Busca */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome do setor..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
          />
        </div>
      </div>

      {/* Tabela de Setores */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Carregando setores hospitalares...</div>
        ) : filteredSectors.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Nenhum setor encontrado para a busca informada.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-600 uppercase font-semibold text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Nome do Setor</th>
                  <th className="py-3 px-4 text-center">Setor de Atendimento?</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSectors.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-bold text-slate-800">{s.nome}</td>
                    <td className="py-3 px-4 text-center">
                      {s.eh_setor_atendimento ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                          Atende Chamados (Equipe)
                        </span>
                      ) : (
                        <span className="text-slate-400">Solicitante</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {s.ativo ? (
                        <span className="text-emerald-600 font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ativo
                        </span>
                      ) : (
                        <span className="text-slate-400 inline-flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" /> Inativo
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenEdit(s)}
                        className="p-1.5 hover:bg-slate-100 text-blue-600 rounded-lg transition cursor-pointer"
                        title="Editar setor"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Cadastro / Edição */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              <span>{editingId ? 'Editar Setor' : 'Cadastrar Setor'}</span>
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Setor *</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: Engenharia Clínica"
                  required
                  className="w-full border rounded-xl p-2.5 text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                />
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center space-x-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.eh_setor_atendimento}
                    onChange={(e) =>
                      setFormData({ ...formData, eh_setor_atendimento: e.target.checked })
                    }
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <span>Setor de Atendimento (Recebe e atende chamados da fila)</span>
                </label>

                <label className="flex items-center space-x-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.ativo}
                    onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <span>Setor Ativo</span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 transition cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
