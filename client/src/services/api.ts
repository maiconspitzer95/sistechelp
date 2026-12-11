const BASE_URL = import.meta.env.VITE_API_URL || '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('sistech_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Erro na requisição com o servidor');
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials: { loginOrRe: string; senha: string }) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => apiRequest('/auth/me'),
  changePassword: (data: { senhaAtual: string; novaSenha: string }) =>
    apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),

  // Setores
  getSectors: (all = false) => apiRequest(`/sectors?all=${all}`),
  createSector: (data: any) => apiRequest('/sectors', { method: 'POST', body: JSON.stringify(data) }),
  updateSector: (id: string, data: any) =>
    apiRequest(`/sectors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Usuários
  getUsers: (params: string = '') => apiRequest(`/users${params}`),
  getTechnicians: () => apiRequest('/users/technicians'),
  getProfiles: () => apiRequest('/users/profiles'),
  createUser: (data: any) => apiRequest('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: any) =>
    apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  resetPassword: (id: string, novaSenha?: string) =>
    apiRequest(`/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ novaSenha }) }),

  // Categorias & Chamados
  // incluirInternas: inclui categorias de uso interno (ex.: Suporte a reuniões) em filtros e telas administrativas
  getCategories: (incluirInternas = false) => apiRequest(`/tickets/categories${incluirInternas ? '?incluir_internas=true' : ''}`),
  getCategoryBySlug: (slug: string) => apiRequest(`/tickets/categories/${slug}`),
  getTickets: (queryString = '') => apiRequest(`/tickets${queryString}`),
  getQueueStats: (queryString = '') => apiRequest(`/tickets/queue-stats${queryString}`),
  getMyAssignedStats: () => apiRequest('/tickets/my-stats'),
  getMyAssignedTickets: (queryString = '') => apiRequest(`/tickets/my-assigned${queryString}`),
  getTicket: (id: string) => apiRequest(`/tickets/${id}`),
  createTicket: async (data: any) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      const token = localStorage.getItem('sistech_token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await fetch(`${BASE_URL}/tickets`, {
        method: 'POST',
        headers,
        body: data,
      });
      const resData = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(resData.error || 'Erro ao registrar chamado');
      }
      return resData;
    }
    return apiRequest('/tickets', { method: 'POST', body: JSON.stringify(data) });
  },
  getAttachmentUrl: (ticketId: string, attachmentId: string, download = false) => {
    const token = localStorage.getItem('sistech_token') || '';
    return `${BASE_URL}/tickets/${ticketId}/attachments/${attachmentId}/${download ? 'download' : 'preview'}?token=${encodeURIComponent(token)}`;
  },
  assignTicket: (id: string, data: { tecnico_id?: string | null; motivo?: string; devolver_fila?: boolean }) =>
    apiRequest(`/tickets/${id}/assign`, { method: 'POST', body: JSON.stringify(data) }),
  returnTicketToQueue: (id: string, data?: { motivo?: string }) =>
    apiRequest(`/tickets/${id}/return-to-queue`, { method: 'POST', body: JSON.stringify(data || {}) }),
  updateTicketStatus: (id: string, data: { status: string; motivo?: string }) =>
    apiRequest(`/tickets/${id}/status`, { method: 'POST', body: JSON.stringify(data) }),
  reclassifyTicket: (
    id: string,
    data: { nova_categoria_id: string; motivo: string; respostas?: Record<string, any> }
  ) => apiRequest(`/tickets/${id}/reclassify`, { method: 'POST', body: JSON.stringify(data) }),
  resolveTicket: (id: string, data: { solucao: string }) =>
    apiRequest(`/tickets/${id}/resolve`, { method: 'POST', body: JSON.stringify(data) }),
  completeTicket: (id: string, data: { solucao?: string; nota?: number; comentario?: string }) =>
    apiRequest(`/tickets/${id}/complete`, { method: 'POST', body: JSON.stringify(data) }),
  rateTicket: (id: string, data: { nota: number; comentario?: string }) =>
    apiRequest(`/tickets/${id}/rate`, { method: 'POST', body: JSON.stringify(data) }),
  reopenTicket: (id: string, data: { justificativa: string }) =>
    apiRequest(`/tickets/${id}/reopen`, { method: 'POST', body: JSON.stringify(data) }),

  // Chat & Mensagens
  getMessages: (chamadoId: string) => apiRequest(`/chat/${chamadoId}`),
  sendMessage: (
    chamadoId: string,
    data: {
      conteudo: string;
      eh_nota_interna?: boolean;
      solicitar_info?: boolean;
      acao_resposta?: 'aguardar_solicitante' | 'continuar_atendimento';
    }
  ) => apiRequest(`/chat/${chamadoId}`, { method: 'POST', body: JSON.stringify(data) }),

  // Assistente Virtual Chip
  askAssistant: (question: string) =>
    apiRequest('/assistant/ask', { method: 'POST', body: JSON.stringify({ question }) }),

  // Notificações
  getNotifications: () => apiRequest('/notifications'),
  markNotificationAsRead: (id: string) => apiRequest(`/notifications/${id}/read`, { method: 'POST' }),

  // Dashboard & Métricas
  getDashboardOverview: (queryString = '') => apiRequest(`/dashboard/overview${queryString}`),

  // Base de Conhecimento
  getKnowledgeArticles: (queryString = '') => apiRequest(`/knowledge${queryString}`),
  getKnowledgeArticle: (id: string) => apiRequest(`/knowledge/${id}`),
  voteKnowledgeArticle: (id: string, util: boolean) =>
    apiRequest(`/knowledge/${id}/vote`, { method: 'POST', body: JSON.stringify({ util }) }),


  // Grupos de Atendimento
  getGroups: () => apiRequest('/groups'),
  getGroup: (id: string) => apiRequest(`/groups/${id}`),
  updateGroup: (id: string, data: any) =>
    apiRequest(`/groups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  addGroupMember: (groupId: string, data: { usuario_id: string; papel?: string }) =>
    apiRequest(`/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify(data) }),
  updateGroupMember: (groupId: string, userId: string, data: { papel?: string; ativo?: boolean }) =>
    apiRequest(`/groups/${groupId}/members/${userId}`, { method: 'PUT', body: JSON.stringify(data) }),
  removeGroupMember: (groupId: string, userId: string) =>
    apiRequest(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
  linkGroupCategories: (groupId: string, categoria_ids: string[]) =>
    apiRequest(`/groups/${groupId}/categories`, { method: 'PUT', body: JSON.stringify({ categoria_ids }) }),

  // Opções Dinâmicas dos Formulários
  getFormOptions: (queryString = '') => apiRequest(`/forms/options${queryString}`),
  createFormOption: (data: any) =>
    apiRequest('/forms/options', { method: 'POST', body: JSON.stringify(data) }),
  updateFormOption: (id: string, data: any) =>
    apiRequest(`/forms/options/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFormOption: (id: string) =>
    apiRequest(`/forms/options/${id}`, { method: 'DELETE' }),

  // Lista de Ramais Internos da Santa Casa
  getExtensions: (queryString = '') => apiRequest(`/extensions${queryString}`),
  createExtension: (data: any) =>
    apiRequest('/extensions', { method: 'POST', body: JSON.stringify(data) }),
  updateExtension: (id: string, data: any) =>
    apiRequest(`/extensions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExtension: (id: string) =>
    apiRequest(`/extensions/${id}`, { method: 'DELETE' }),
  previewPdfExtensions: async (formData: FormData) => {
    const token = localStorage.getItem('sistech_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(`${BASE_URL}/extensions/preview-pdf`, {
      method: 'POST',
      headers,
      body: formData,
    });
    const resData = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(resData.error || 'Erro ao processar prévia do PDF');
    }
    return resData;
  },
  applyPdfExtensions: (data: any) =>
    apiRequest('/extensions/apply-pdf', { method: 'POST', body: JSON.stringify(data) }),
  getExtensionsHistory: () => apiRequest('/extensions/history'),

  // Auditoria
  getAuditLogs: (queryString = '') => apiRequest(`/audit${queryString}`),
};
