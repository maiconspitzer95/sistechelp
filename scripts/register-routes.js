const fs = require('fs');

// 1. Atualizar server/src/server.ts
let serverTs = fs.readFileSync('server/src/server.ts', 'utf8');
if (!serverTs.includes('groups.routes.js')) {
  serverTs = serverTs.replace(
    "import auditRoutes from './modules/audit/audit.routes.js';",
    "import auditRoutes from './modules/audit/audit.routes.js';\nimport groupsRoutes from './modules/groups/groups.routes.js';"
  );
  serverTs = serverTs.replace(
    "app.use('/api/audit', auditRoutes);",
    "app.use('/api/audit', auditRoutes);\napp.use('/api/groups', groupsRoutes);"
  );
  fs.writeFileSync('server/src/server.ts', serverTs, 'utf8');
  console.log('server/src/server.ts atualizado com groupsRoutes');
}

// 2. Atualizar server.js
let serverJs = fs.readFileSync('server.js', 'utf8');
if (!serverJs.includes('groups.routes.js')) {
  serverJs = serverJs.replace(
    "const auditRoutes = require('./server/dist/modules/audit/audit.routes.js').default;",
    "const auditRoutes = require('./server/dist/modules/audit/audit.routes.js').default;\n  const groupsRoutes = require('./server/dist/modules/groups/groups.routes.js').default;"
  );
  serverJs = serverJs.replace(
    "app.use('/api/audit', auditRoutes);",
    "app.use('/api/audit', auditRoutes);\n  app.use('/api/groups', groupsRoutes);"
  );
  fs.writeFileSync('server.js', serverJs, 'utf8');
  console.log('server.js atualizado com groupsRoutes');
}
