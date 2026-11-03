const fs = require('fs');

let code = fs.readFileSync('client/src/components/layout/Sidebar.tsx', 'utf8');

// Add Layers to lucide-react imports if not there
if (!code.includes('Layers,')) {
  code = code.replace('  HelpCircle,', '  HelpCircle,\n  Layers,');
}

// Add Groups link under Gestão & Controle
const groupsLink = `              {isMaster && (
                <NavLink to="/admin/groups" className={linkClass}>
                  <Layers className="w-4 h-4 text-purple-400" />
                  <span>Grupos de Atendimento</span>
                </NavLink>
              )}`;

code = code.replace(
  '<NavLink to="/admin/sectors" className={linkClass}>\n                <Building2 className="w-4 h-4 text-slate-400" />\n                <span>Setores da Santa Casa</span>\n              </NavLink>',
  `<NavLink to="/admin/sectors" className={linkClass}>\n                <Building2 className="w-4 h-4 text-slate-400" />\n                <span>Setores da Santa Casa</span>\n              </NavLink>\n${groupsLink}`
);

fs.writeFileSync('client/src/components/layout/Sidebar.tsx', code, 'utf8');
console.log('Sidebar.tsx updated successfully');
