const fs = require('fs');

let code = fs.readFileSync('client/src/pages/dashboard/DashboardMetricsPage.tsx', 'utf8');

// Add selectedGroup state and useEffect
code = code.replace(
  '  const [data, setData] = useState<any>(null);\n  const [loading, setLoading] = useState(true);',
  '  const [data, setData] = useState<any>(null);\n  const [loading, setLoading] = useState(true);\n  const [selectedGroup, setSelectedGroup] = useState<string>(\'\');'
);

code = code.replace(
  '  useEffect(() => {\n    loadDashboard();\n  }, []);',
  '  useEffect(() => {\n    loadDashboard();\n  }, [selectedGroup]);'
);

code = code.replace(
  'const res = await api.getDashboardOverview();',
  'const res = await api.getDashboardOverview(selectedGroup ? `?grupo_id=${selectedGroup}` : \'\');'
);

// Top header with Group Filter
const topBarWithFilter = `      {/* Topo com Filtro de Grupo */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span>Painel de Produtividade & Indicadores</span>
            <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
              Em Tempo Real
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Santa Casa de Pelotas • Monitoramento segmentado por grupo de atendimento e eficiência da equipe
          </p>
        </div>

        {/* Seletor de Grupo */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-600 whitespace-nowrap">Grupo:</label>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Visão Consolidada / Todos os Grupos</option>
            {(data?.grupos_disponiveis || []).map((g: any) => (
              <option key={g.id} value={g.id}>
                {g.nome}
              </option>
            ))}
          </select>
        </div>
      </div>`;

code = code.replace(
  '      {/* Topo */}\n      <div>\n        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">\n          <span>Painel de Produtividade & Indicadores de TI</span>\n          <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">\n            Em Tempo Real\n          </span>\n        </h1>\n        <p className="text-xs text-slate-500">\n          Santa Casa de Pelotas • Monitoramento de chamados, SLAs e eficiência da equipe\n        </p>\n      </div>',
  topBarWithFilter
);

fs.writeFileSync('client/src/pages/dashboard/DashboardMetricsPage.tsx', code, 'utf8');
console.log('DashboardMetricsPage.tsx updated successfully');
