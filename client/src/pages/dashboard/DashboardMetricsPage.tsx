import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  BarChart3,
  CheckCircle,
  Clock,
  UserCheck,
  Star,
  Layers,
  Building,
  TrendingUp,
  RotateCcw,
  PauseCircle,
  Timer,
  Filter,
  Info,
  Wrench,
} from 'lucide-react';

function fmtDuration(sec?: number | null): string {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return '—';
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  if (mins < 60) return `${mins}m ${s % 60}s`;
  const hours = Math.floor(s / 3600);
  const remMins = Math.floor((s % 3600) / 60);
  if (hours < 24) return `${hours}h ${String(remMins).padStart(2, '0')}m`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}d ${remHours}h`;
}

export const DashboardMetricsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('30d');
  const [dataInicio, setDataInicio] = useState<string>('');
  const [dataFim, setDataFim] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedSector, setSelectedSector] = useState<string>('');
  const [selectedTech, setSelectedTech] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedAreaManutencao, setSelectedAreaManutencao] = useState<string>('');

  useEffect(() => {
    if (selectedPeriod === 'personalizado' && !dataInicio && !dataFim) return;
    loadDashboard();
  }, [
    selectedGroup,
    selectedPeriod,
    dataInicio,
    dataFim,
    selectedCategory,
    selectedSector,
    selectedTech,
    selectedStatus,
    selectedAreaManutencao,
  ]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedGroup) params.set('grupo_id', selectedGroup);
      if (selectedPeriod) params.set('periodo', selectedPeriod);
      if (selectedPeriod === 'personalizado') {
        if (dataInicio) params.set('data_inicio', dataInicio);
        if (dataFim) params.set('data_fim', dataFim);
      }
      if (selectedCategory) params.set('categoria_id', selectedCategory);
      if (selectedSector) params.set('setor_id', selectedSector);
      if (selectedTech) params.set('tecnico_id', selectedTech);
      if (selectedStatus) params.set('status', selectedStatus);
      if (selectedAreaManutencao) params.set('area_manutencao', selectedAreaManutencao);
      const qs = params.toString();
      const res = await api.getDashboardOverview(qs ? `?${qs}` : '');
      setData(res);
    } catch (err) {
      console.error('Erro ao carregar métricas:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !data) {
    return <div className="p-8 text-center text-xs text-slate-400">Carregando indicadores de SLA e produtividade...</div>;
  }

  if (!data) {
    return <div className="p-8 text-center text-xs text-red-500">Não foi possível carregar os indicadores.</div>;
  }

  const {
    resumo,
    tempos,
    tempos_concluidos,
    tempos_ativos,
    distribuicao_tempo,
    evolucao_diaria = [],
    categorias = [],
    setores = [],
    produtividade_tecnicos = [],
    manutencao_areas = [],
    filtros_disponiveis = {},
  } = data;

  const totalDistSeg =
    Number(distribuicao_tempo?.fila_seg || 0) +
    Number(distribuicao_tempo?.tecnico_seg || 0) +
    Number(distribuicao_tempo?.aguardando_solicitante_seg || 0);

  const pctFila = totalDistSeg > 0 ? Math.round((Number(distribuicao_tempo.fila_seg) / totalDistSeg) * 100) : 0;
  const pctTec = totalDistSeg > 0 ? Math.round((Number(distribuicao_tempo.tecnico_seg) / totalDistSeg) * 100) : 0;
  const pctAguard = totalDistSeg > 0 ? Math.max(0, 100 - pctFila - pctTec) : 0;

  const maxCatTotal = Math.max(1, ...categorias.map((c: any) => Number(c.total || 0)));
  const maxSecTotal = Math.max(1, ...setores.map((s: any) => Number(s.total || 0)));
  const maxEvoVal = Math.max(1, ...evolucao_diaria.map((d: any) => Math.max(Number(d.abertos || 0), Number(d.concluidos || 0))));

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Cabeçalho e Filtros */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <span>Painel de Produtividade & SLA</span>
              {loading && (
                <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">
                  Atualizando...
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Santa Casa de Pelotas • Monitoramento de filas, tempo técnico efetivo, espera e reaberturas
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>
              Período por <strong>data de abertura</strong> (conclusões por <strong>data de conclusão</strong>)
            </span>
          </div>
        </div>

        {/* Barra de Filtros */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtros:</span>
          </div>

          <select
            aria-label="Filtrar por período"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
          >
            <option value="hoje">Hoje</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="mes_atual">Mês atual</option>
            <option value="todos">Todo o período</option>
            <option value="personalizado">Período personalizado</option>
          </select>

          {selectedPeriod === 'personalizado' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                aria-label="Data inicial"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
              />
              <span className="text-xs text-slate-400">até</span>
              <input
                type="date"
                aria-label="Data final"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
              />
            </div>
          )}

          {Array.isArray(data.grupos_disponiveis) && data.grupos_disponiveis.length > 1 && (
            <select
              aria-label="Filtrar por grupo"
              value={selectedGroup}
              onChange={(e) => {
                setSelectedGroup(e.target.value);
                setSelectedAreaManutencao('');
              }}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
            >
              <option value="">Todos os grupos</option>
              {data.grupos_disponiveis.map((g: any) => (
                <option key={g.id} value={g.id}>
                  {g.nome}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filtrar por categoria"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
          >
            <option value="">Todas as categorias</option>
            {(filtros_disponiveis.categorias || []).map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por setor solicitante"
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
          >
            <option value="">Todos os setores</option>
            {(filtros_disponiveis.setores || []).map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.sigla ? `${s.sigla} — ${s.nome}` : s.nome}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por técnico responsável"
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
          >
            <option value="">Todos os técnicos</option>
            {(filtros_disponiveis.tecnicos || []).map((t: any) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
          >
            <option value="">Todos os status</option>
            <option value="aguardando_tecnico">Aguardando técnico</option>
            <option value="em_atendimento">Em atendimento</option>
            <option value="aguardando_solicitante">Aguardando solicitante</option>
            <option value="concluido">Concluídos</option>
            <option value="reabertos">Reabertos</option>
            <option value="cancelado">Cancelados</option>
          </select>

          {Array.isArray(filtros_disponiveis.areas_manutencao) && filtros_disponiveis.areas_manutencao.length > 0 && (
            <select
              aria-label="Filtrar por área de manutenção"
              value={selectedAreaManutencao}
              onChange={(e) => setSelectedAreaManutencao(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
            >
              <option value="">Todas as áreas de manutenção</option>
              {filtros_disponiveis.areas_manutencao.map((a: string) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </div>

        {Number(resumo?.historico_incompleto_count || 0) > 0 && (
          <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Nota: {resumo.historico_incompleto_count} chamado(s) histórico(s) com dados incompletos foram excluídos das médias de tempo para preservar a precisão dos indicadores.
          </div>
        )}
      </div>

      {/* 6 Cards de Situação */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total de chamados</div>
          <div className="text-2xl font-black text-slate-800 mt-1">{Number(resumo?.total || 0)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Abertos no período</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-blue-600 uppercase flex items-center justify-between">
            <span>Aguardando técnico</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-blue-700 mt-1">{Number(resumo?.aguardando_tecnico || 0)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Na fila sem responsável</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-cyan-700 uppercase flex items-center justify-between">
            <span>Em atendimento</span>
            <UserCheck className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-cyan-700 mt-1">{Number(resumo?.em_atendimento || 0)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">SLA técnico ativo</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-amber-700 uppercase flex items-center justify-between">
            <span>Aguard. solicitante</span>
            <PauseCircle className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-1">{Number(resumo?.aguardando_solicitante || 0)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">SLA técnico pausado</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-emerald-700 uppercase flex items-center justify-between">
            <span>Concluídos</span>
            <CheckCircle className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{Number(resumo?.concluidos || 0)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {Number(resumo?.concluidos_no_periodo || 0)} concluídos pela data de conclusão
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-rose-700 uppercase flex items-center justify-between">
            <span>Reabertos</span>
            <RotateCcw className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-rose-600 mt-1">{Number(resumo?.reabertos || 0)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {Number(resumo?.percentual_reabertos || 0)}% do total ({Number(resumo?.total_reaberturas || 0)} ciclos)
          </div>
        </div>
      </div>

      {/* Indicadores de Tempo (Definitivos vs Parciais) */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Timer className="w-4 h-4 text-blue-600" />
            <span>Indicadores de Tempo (SLA)</span>
          </h3>
          <span className="text-[11px] text-slate-500">
            Tempos de chamados concluídos (definitivos) separados dos chamados ativos (parciais)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Média 1ª atribuição</div>
            <div className="text-lg font-black text-slate-800 mt-1">{fmtDuration(tempos?.media_primeira_atribuicao_seg)}</div>
          </div>
          <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-100">
            <div className="text-[10px] font-bold text-blue-700 uppercase">Média espera fila</div>
            <div className="text-lg font-black text-blue-800 mt-1">{fmtDuration(tempos?.media_fila_seg)}</div>
          </div>
          <div className="p-3 rounded-2xl bg-cyan-50/60 border border-cyan-100">
            <div className="text-[10px] font-bold text-cyan-700 uppercase">Média técnico efetivo</div>
            <div className="text-lg font-black text-cyan-800 mt-1">{fmtDuration(tempos?.media_tecnico_seg)}</div>
          </div>
          <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100">
            <div className="text-[10px] font-bold text-amber-700 uppercase">Média aguard. solicitante</div>
            <div className="text-lg font-black text-amber-800 mt-1">{fmtDuration(tempos?.media_aguardando_solicitante_seg)}</div>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100">
            <div className="text-[10px] font-bold text-emerald-700 uppercase">Média total conclusão</div>
            <div className="text-lg font-black text-emerald-800 mt-1">{fmtDuration(tempos?.media_total_conclusao_seg)}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Maior espera fila</div>
            <div className="text-lg font-black text-slate-800 mt-1">{fmtDuration(tempos?.maior_fila_seg)}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Maior tempo técnico</div>
            <div className="text-lg font-black text-slate-800 mt-1">{fmtDuration(tempos?.maior_tecnico_seg)}</div>
          </div>
        </div>

        {/* Separação Concluídos vs Ativos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/30 space-y-2">
            <div className="text-xs font-bold text-emerald-800">
              Chamados Concluídos — Tempos Definitivos ({tempos_concluidos?.total || 0})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div><span className="text-[10px] text-slate-500 block">1ª Atribuição</span><strong>{fmtDuration(tempos_concluidos?.media_primeira_atribuicao_seg)}</strong></div>
              <div><span className="text-[10px] text-slate-500 block">Fila</span><strong>{fmtDuration(tempos_concluidos?.media_fila_seg)}</strong></div>
              <div><span className="text-[10px] text-slate-500 block">Técnico</span><strong>{fmtDuration(tempos_concluidos?.media_tecnico_seg)}</strong></div>
              <div><span className="text-[10px] text-slate-500 block">Solicitante</span><strong>{fmtDuration(tempos_concluidos?.media_aguardando_solicitante_seg)}</strong></div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-blue-200/80 bg-blue-50/30 space-y-2">
            <div className="text-xs font-bold text-blue-800">
              Chamados Ativos — Tempos Parciais em Andamento ({tempos_ativos?.total || 0})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div><span className="text-[10px] text-slate-500 block">1ª Atribuição</span><strong>{fmtDuration(tempos_ativos?.media_primeira_atribuicao_seg)}</strong></div>
              <div><span className="text-[10px] text-slate-500 block">Fila</span><strong>{fmtDuration(tempos_ativos?.media_fila_seg)}</strong></div>
              <div><span className="text-[10px] text-slate-500 block">Técnico</span><strong>{fmtDuration(tempos_ativos?.media_tecnico_seg)}</strong></div>
              <div><span className="text-[10px] text-slate-500 block">Solicitante</span><strong>{fmtDuration(tempos_ativos?.media_aguardando_solicitante_seg)}</strong></div>
            </div>
          </div>
        </div>
      </div>

      {/* Distribuição de Tempo + Evolução */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribuição do Tempo */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <span>Distribuição do Tempo Ativo</span>
          </h3>
          <div className="w-full h-5 rounded-full overflow-hidden flex bg-slate-100">
            {pctFila > 0 && <div style={{ width: `${pctFila}%` }} className="bg-blue-500 h-full" title={`Fila: ${pctFila}%`} />}
            {pctTec > 0 && <div style={{ width: `${pctTec}%` }} className="bg-cyan-500 h-full" title={`Técnico: ${pctTec}%`} />}
            {pctAguard > 0 && <div style={{ width: `${pctAguard}%` }} className="bg-amber-400 h-full" title={`Aguardando solicitante: ${pctAguard}%`} />}
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs pt-2">
            <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-100">
              <div className="flex items-center gap-1.5 font-bold text-blue-800">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span>Fila ({pctFila}%)</span>
              </div>
              <div className="text-slate-600 mt-1 font-mono">{fmtDuration(distribuicao_tempo?.fila_seg)}</div>
            </div>
            <div className="p-3 rounded-2xl bg-cyan-50/70 border border-cyan-100">
              <div className="flex items-center gap-1.5 font-bold text-cyan-800">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                <span>Técnico ({pctTec}%)</span>
              </div>
              <div className="text-slate-600 mt-1 font-mono">{fmtDuration(distribuicao_tempo?.tecnico_seg)}</div>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Solicitante ({pctAguard}%)</span>
              </div>
              <div className="text-slate-600 mt-1 font-mono">{fmtDuration(distribuicao_tempo?.aguardando_solicitante_seg)}</div>
            </div>
          </div>
        </div>

        {/* Evolução Abertos x Concluídos */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Evolução: Abertos vs. Concluídos</span>
            </h3>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-blue-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" /> Abertos
              </span>
              <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Concluídos
              </span>
            </div>
          </div>

          {evolucao_diaria.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">Sem movimentações no período selecionado.</div>
          ) : (
            <div className="flex items-end gap-1.5 h-36 pt-4 overflow-x-auto pb-2">
              {evolucao_diaria.slice(-20).map((d: any) => {
                const hA = Math.max(4, Math.round((Number(d.abertos || 0) / maxEvoVal) * 100));
                const hC = Math.max(4, Math.round((Number(d.concluidos || 0) / maxEvoVal) * 100));
                return (
                  <div key={d.data} className="flex-1 min-w-[26px] flex flex-col items-center gap-1" title={`${d.data}: ${d.abertos} abertos, ${d.concluidos} concluídos`}>
                    <div className="w-full flex items-end justify-center gap-0.5 h-24">
                      <div style={{ height: `${hA}%` }} className="w-2.5 bg-blue-500 rounded-t" />
                      <div style={{ height: `${hC}%` }} className="w-2.5 bg-emerald-500 rounded-t" />
                    </div>
                    <span className="text-[9px] text-slate-400 rotate-0 whitespace-nowrap">{d.data.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Categorias (Volume + Tempos Médios) & Setores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>Chamados e SLA Médio por Categoria</span>
          </h3>
          <div className="space-y-3">
            {categorias.map((c: any) => {
              const pct = Math.round((Number(c.total || 0) / maxCatTotal) * 100);
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">{c.nome}</span>
                    <span className="font-bold text-slate-900">{c.total}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex flex-wrap gap-3 text-[10px] text-slate-500">
                    <span>Fila: <strong>{fmtDuration(c.media_fila_seg)}</strong></span>
                    <span>Técnico: <strong>{fmtDuration(c.media_tecnico_seg)}</strong></span>
                    <span>Solicitante: <strong>{fmtDuration(c.media_aguardando_seg)}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Building className="w-4 h-4 text-purple-600" />
            <span>Setores com Maior Quantidade de Solicitações</span>
          </h3>
          {setores.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">Nenhum chamado registrado no período.</div>
          ) : (
            <div className="space-y-3">
              {setores.map((s: any, idx: number) => {
                const pct = Math.round((Number(s.total || 0) / maxSecTotal) * 100);
                return (
                  <div key={s.id || idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700 truncate">{s.nome}</span>
                      <span className="font-bold text-slate-900">{s.total} chamados</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div className="bg-purple-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Áreas de Manutenção (quando aplicável) */}
      {Array.isArray(manutencao_areas) && manutencao_areas.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-600" />
            <span>Indicadores por Área de Manutenção</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Área</th>
                  <th className="py-2.5 px-3 text-center">Total</th>
                  <th className="py-2.5 px-3 text-center">Aguard. Técnico</th>
                  <th className="py-2.5 px-3 text-center">Em Atendimento</th>
                  <th className="py-2.5 px-3 text-center">Concluídos</th>
                  <th className="py-2.5 px-3 text-center">Reabertos</th>
                  <th className="py-2.5 px-3 text-center">Média Fila</th>
                  <th className="py-2.5 px-3 text-center">Média Técnico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {manutencao_areas.map((a: any) => (
                  <tr key={a.area} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{a.area}</td>
                    <td className="py-2.5 px-3 text-center font-bold">{a.total}</td>
                    <td className="py-2.5 px-3 text-center text-blue-600">{a.aguardando_tecnico}</td>
                    <td className="py-2.5 px-3 text-center text-cyan-700">{a.em_atendimento}</td>
                    <td className="py-2.5 px-3 text-center text-emerald-700 font-semibold">{a.concluidos}</td>
                    <td className="py-2.5 px-3 text-center text-rose-600">{a.reabertos}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{fmtDuration(a.media_fila_seg)}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{fmtDuration(a.media_tecnico_seg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Produtividade Individual dos Técnicos */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Produtividade Individual dos Técnicos</span>
          </h3>
          <span className="text-[11px] text-slate-500">
            Considera exclusivamente o tempo técnico efetivo em que cada profissional foi responsável pelo chamado
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                <th className="py-3 px-3">Técnico</th>
                <th className="py-3 px-3">Equipe</th>
                <th className="py-3 px-3 text-center">Atribuídos Agora</th>
                <th className="py-3 px-3 text-center">Em Atendimento</th>
                <th className="py-3 px-3 text-center">Aguard. Solicitante</th>
                <th className="py-3 px-3 text-center">Concluídos</th>
                <th className="py-3 px-3 text-center">Tempo Médio Técnico</th>
                <th className="py-3 px-3 text-center">Reabertos</th>
                <th className="py-3 px-3 text-center">Avaliação Média</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {produtividade_tecnicos.map((t: any) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-800">{t.nome}</div>
                    <div className="text-[10px] text-slate-400">{t.cargo || 'Atendente'}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{t.equipe || '—'}</td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded-full">
                      {t.chamados_atribuidos_atualmente}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-cyan-700">
                    {t.chamados_em_atendimento}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-amber-600">
                    {t.chamados_aguardando_solicitante}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded-full">
                      {t.chamados_concluidos}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-slate-700">
                    {fmtDuration(t.media_tempo_tecnico_seg)}
                  </td>
                  <td className="py-3 px-3 text-center text-rose-600 font-semibold">
                    {t.chamados_reabertos}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {t.media_avaliacao ? (
                      <div className="inline-flex items-center space-x-1 font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{t.media_avaliacao}</span>
                      </div>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
