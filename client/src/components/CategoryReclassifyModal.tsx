import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, X, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { Category, FormFieldOption, Ticket } from '../types';

interface Props {
  ticket: Ticket;
  onClose: () => void;
  onSuccess: (result: { changedDepartment: boolean }) => void;
}

export const CategoryReclassifyModal: React.FC<Props> = ({ ticket, onClose, onSuccess }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [newCategoryId, setNewCategoryId] = useState('');
  const [maintenanceAreas, setMaintenanceAreas] = useState<FormFieldOption[]>([]);
  const [hardwareOptions, setHardwareOptions] = useState<FormFieldOption[]>([]);
  const [areaManutencao, setAreaManutencao] = useState('');
  const [tipoEquipamento, setTipoEquipamento] = useState('');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingCats(true);
    api
      .getCategories()
      .then((res) => {
        if (!active) return;
        const list: Category[] = (res.categories || []).filter(
          (c: Category) => c.ativo && c.id !== ticket.categoria_id
        );
        setCategories(list);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Erro ao carregar categorias');
      })
      .finally(() => {
        if (active) setLoadingCats(false);
      });
    return () => {
      active = false;
    };
  }, [ticket.categoria_id]);

  const targetCategory = categories.find((c) => c.id === newCategoryId);

  useEffect(() => {
    setAreaManutencao('');
    setTipoEquipamento('');
    if (!targetCategory) return;

    if (targetCategory.slug === 'manutencao' && maintenanceAreas.length === 0) {
      api
        .getFormOptions('?category=manutencao&field=area_manutencao')
        .then((res) => setMaintenanceAreas(res.options || []))
        .catch(() => {});
    } else if (targetCategory.slug === 'hardware-rede' && hardwareOptions.length === 0) {
      api
        .getFormOptions('?category=hardware-rede&field=tipo_equipamento')
        .then((res) => setHardwareOptions(res.options || []))
        .catch(() => {});
    }
  }, [newCategoryId, targetCategory?.slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!newCategoryId) {
      setError('Selecione a nova categoria.');
      return;
    }
    if (targetCategory?.slug === 'manutencao' && !areaManutencao.trim()) {
      setError('Por favor, selecione a área de manutenção.');
      return;
    }
    if (!motivo.trim()) {
      setError('Informe o motivo da alteração.');
      return;
    }

    const respostas: Record<string, any> = {};
    if (targetCategory?.slug === 'manutencao') {
      respostas.area_manutencao = areaManutencao.trim();
    } else if (targetCategory?.slug === 'hardware-rede' && tipoEquipamento.trim()) {
      respostas.tipo_equipamento = tipoEquipamento.trim();
    }

    try {
      setSubmitting(true);
      const res = await api.reclassifyTicket(ticket.id, {
        nova_categoria_id: newCategoryId,
        motivo: motivo.trim(),
        respostas,
      });
      onSuccess({ changedDepartment: Boolean(res.changedDepartment) });
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar categoria do chamado');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Alterar categoria do chamado</h3>
              <p className="text-xs text-slate-500">
                Chamado <span className="font-mono font-bold text-blue-700">{ticket.protocolo}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Categoria atual</span>
            <span className="font-bold text-slate-800">{ticket.categoria_nome}</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Nova categoria *
            </label>
            <select
              value={newCategoryId}
              onChange={(e) => setNewCategoryId(e.target.value)}
              disabled={loadingCats || submitting}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:bg-white"
            >
              <option value="">
                {loadingCats ? 'Carregando categorias...' : 'Selecione a nova categoria'}
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          {targetCategory?.slug === 'manutencao' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Área de manutenção *
              </label>
              <select
                value={areaManutencao}
                onChange={(e) => setAreaManutencao(e.target.value)}
                disabled={submitting}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="">Selecione a área de manutenção</option>
                {maintenanceAreas.map((opt) => (
                  <option key={opt.id} value={opt.nome}>
                    {opt.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetCategory?.slug === 'hardware-rede' && hardwareOptions.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Tipo de Equipamento ou Serviço (opcional)
              </label>
              <select
                value={tipoEquipamento}
                onChange={(e) => setTipoEquipamento(e.target.value)}
                disabled={submitting}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="">Selecione (opcional)</option>
                {hardwareOptions.map((opt) => (
                  <option key={opt.id} value={opt.nome}>
                    {opt.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Motivo da alteração *
            </label>
            <textarea
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              disabled={submitting}
              placeholder="Descreva o motivo da reclassificação para registro no histórico..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || loadingCats}
              className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow transition cursor-pointer"
            >
              {submitting ? 'Transferindo...' : 'Confirmar transferência'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
