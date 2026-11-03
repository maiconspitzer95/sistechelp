const fs = require('fs');

let code = fs.readFileSync('client/src/App.tsx', 'utf8');

code = code.replace(
  "import { AuditLogsPage } from './pages/admin/AuditLogsPage';",
  "import { AuditLogsPage } from './pages/admin/AuditLogsPage';\nimport { GroupsManagementPage } from './pages/admin/GroupsManagementPage';"
);

code = code.replace(
  '<Route path="admin/sectors" element={<SectorsManagementPage />} />',
  '<Route path="admin/sectors" element={<SectorsManagementPage />} />\n            <Route path="admin/groups" element={<GroupsManagementPage />} />'
);

fs.writeFileSync('client/src/App.tsx', code, 'utf8');
console.log('client/src/App.tsx updated successfully');
