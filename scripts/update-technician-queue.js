const fs = require('fs');

let code = fs.readFileSync('client/src/pages/technician/TechnicianQueuePage.tsx', 'utf8');

// 1. Import Group
code = code.replace(
  "import { Ticket, Category, Sector } from '../../types';",
  "import { Ticket, Category, Sector, Group } from '../../types';"
);

// 2. Add groups state
code = code.replace(
  '  const [technicians, setTechnicians] = useState<any[]>([]);',
  '  const [technicians, setTechnicians] = useState<any[]>([]);\n  const [groups, setGroups] = useState<Group[]>([]);\n  const [selectedGroup, setSelectedGroup] = useState<string>(\'\');'
);

// 3. Update loadStats
code = code.replace(
  'const data = await api.getQueueStats();',
  'const data = await api.getQueueStats(selectedGroup ? `?grupo_id=${selectedGroup}` : \'\');'
);

// 4. Update loadAuxData
code = code.replace(
  `      const [catsRes, sectsRes, techsRes] = await Promise.all([
        api.getCategories(),
        api.getSectors(true),
        api.getTechnicians(),
      ]);
      setCategories(catsRes.categories || []);
      setSectors(sectsRes.sectors || []);
      setTechnicians(techsRes.technicians || []);`,
  `      const [catsRes, sectsRes, techsRes, grpsRes] = await Promise.all([
        api.getCategories(),
        api.getSectors(true),
        api.getTechnicians(),
        api.getGroups(),
      ]);
      setCategories(catsRes.categories || []);
      setSectors(sectsRes.sectors || []);
      setTechnicians(techsRes.technicians || []);
      setGroups(grpsRes.groups || []);`
);

// 5. Update loadQueue
code = code.replace(
  "        if (selectedCategory) {\n          params.append('categoria_id', selectedCategory);\n        }",
  `        if (selectedGroup) {
          params.append('grupo_id', selectedGroup);
        }
        if (selectedCategory) {
          params.append('categoria_id', selectedCategory);
        }`
);

// Update dependencies of loadQueue
code = code.replace(
  'selectedPeriod, selectedSort, page]',
  'selectedPeriod, selectedSort, selectedGroup, page]'
);
code = code.replace(
  'loadStats = useCallback(async () => {',
  'loadStats = useCallback(async () => {\n    // Recarrega stats por grupo'
);
code = code.replace(
  '  }, []);\n\n  // Carregar listas auxiliares',
  '  }, [selectedGroup]);\n\n  // Carregar listas auxiliares'
);

// 6. Update hasActiveFilters
code = code.replace(
  'Boolean(selectedCategory) ||',
  'Boolean(selectedGroup) || Boolean(selectedCategory) ||'
);

// 7. Update handleResetFilters
code = code.replace(
  'setSelectedCategory(\'\');',
  'setSelectedGroup(\'\');\n    setSelectedCategory(\'\');'
);

// 8. Add Group filter dropdown in the filters grid
const groupDropdown = `          {/* Grupo Responsável */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Grupo Responsável
            </label>
            <select
              value={selectedGroup}
              onChange={(e) => {
                setSelectedGroup(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">{user?.perfil_codigo === 'master' ? 'Todos os Grupos' : 'Meus Grupos'}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nome}
                </option>
              ))}
            </select>
          </div>
`;

code = code.replace(
  '        {/* Linha 2: Filtros Combinados (Dropdowns) */}\n        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">',
  `        {/* Linha 2: Filtros Combinados (Dropdowns) */}\n        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">\n${groupDropdown}`
);

// 9. Add Group badge in ticket row
const groupBadge = `                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span
                            className={\`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold uppercase tracking-wider \${
                              t.grupo_atendimento_slug === 'marketing'
                                ? 'bg-pink-100 text-pink-800'
                                : t.grupo_atendimento_slug === 'manutencao'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                            }\`}
                          >
                            {t.grupo_atendimento_nome || 'TI'}
                          </span>
                        </div>`;

code = code.replace(
  '                      {/* Chamado & Categoria */}\n                      <td className="py-3 px-3 max-w-xs">\n                        <div className="font-semibold text-slate-900 line-clamp-1 group-hover:text-blue-600">\n                          {t.titulo}\n                        </div>',
  `                      {/* Chamado & Categoria */}\n                      <td className="py-3 px-3 max-w-xs">\n${groupBadge}\n                        <div className="font-semibold text-slate-900 line-clamp-1 group-hover:text-blue-600">\n                          {t.titulo}\n                        </div>`
);

fs.writeFileSync('client/src/pages/technician/TechnicianQueuePage.tsx', code, 'utf8');
console.log('TechnicianQueuePage.tsx updated successfully');
