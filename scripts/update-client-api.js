const fs = require('fs');

let code = fs.readFileSync('client/src/services/api.ts', 'utf8');

code = code.replace(
  'getQueueStats: () => apiRequest(\'/tickets/queue-stats\'),',
  'getQueueStats: (queryString = \'\') => apiRequest(`/tickets/queue-stats${queryString}`),'
);

code = code.replace(
  'getDashboardOverview: () => apiRequest(\'/dashboard/overview\'),',
  'getDashboardOverview: (queryString = \'\') => apiRequest(`/dashboard/overview${queryString}`),'
);

const groupMethods = `
  // Grupos de Atendimento
  getGroups: () => apiRequest('/groups'),
  getGroup: (id: string) => apiRequest(\`/groups/\${id}\`),
  updateGroup: (id: string, data: any) =>
    apiRequest(\`/groups/\${id}\`, { method: 'PUT', body: JSON.stringify(data) }),
  addGroupMember: (groupId: string, data: { usuario_id: string; papel?: string }) =>
    apiRequest(\`/groups/\${groupId}/members\`, { method: 'POST', body: JSON.stringify(data) }),
  updateGroupMember: (groupId: string, userId: string, data: { papel?: string; ativo?: boolean }) =>
    apiRequest(\`/groups/\${groupId}/members/\${userId}\`, { method: 'PUT', body: JSON.stringify(data) }),
  removeGroupMember: (groupId: string, userId: string) =>
    apiRequest(\`/groups/\${groupId}/members/\${userId}\`, { method: 'DELETE' }),
  linkGroupCategories: (groupId: string, categoria_ids: string[]) =>
    apiRequest(\`/groups/\${groupId}/categories\`, { method: 'PUT', body: JSON.stringify({ categoria_ids }) }),
`;

code = code.replace('  // Auditoria', groupMethods + '\n  // Auditoria');

fs.writeFileSync('client/src/services/api.ts', code, 'utf8');
console.log('client/src/services/api.ts updated successfully');
