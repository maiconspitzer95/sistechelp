const fs = require('fs');

let code = fs.readFileSync('client/src/pages/dashboard/DashboardMetricsPage.tsx', 'utf8');

code = code.replace(
  'export const DashboardMetricsPage: React.FC = () => {\n  const [data, setData] = useState<any>(null);\n  const [loading, setLoading] = useState(true);',
  'export const DashboardMetricsPage: React.FC = () => {\n  const [data, setData] = useState<any>(null);\n  const [loading, setLoading] = useState(true);\n  const [selectedGroup, setSelectedGroup] = useState<string>(\'\');'
);

code = code.replace(
  '  useEffect(() => {\n    loadDashboard();\n  }, []);',
  '  useEffect(() => {\n    loadDashboard();\n  }, [selectedGroup]);'
);

fs.writeFileSync('client/src/pages/dashboard/DashboardMetricsPage.tsx', code, 'utf8');
console.log('DashboardMetricsPage.tsx fixed');
