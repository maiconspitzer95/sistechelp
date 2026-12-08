import {StockPage,StockPermissions} from './pages/stock/StockPage';
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';

// Páginas
import { LoginPage } from './pages/auth/LoginPage';
import { CollaboratorDashboard } from './pages/collaborator/CollaboratorDashboard';
import { CollaboratorTicketsPage } from './pages/collaborator/CollaboratorTicketsPage';
import { NewTicketRoute, TiServicePage } from './pages/tickets/ServiceGroups';
import { TicketDetailPage } from './pages/tickets/TicketDetailPage';
import { TechnicianQueuePage } from './pages/technician/TechnicianQueuePage';
import { MyTicketsPage } from './pages/technician/MyTicketsPage';
import { DashboardMetricsPage } from './pages/dashboard/DashboardMetricsPage';
import { UsersManagementPage } from './pages/admin/UsersManagementPage';
import { SectorsManagementPage } from './pages/admin/SectorsManagementPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { GroupsManagementPage } from './pages/admin/GroupsManagementPage';
import { FormsManagementPage } from './pages/admin/FormsManagementPage';
import { ExtensionsManagementPage } from './pages/admin/ExtensionsManagementPage';
import { KnowledgeBasePage } from './pages/knowledge/KnowledgeBasePage';
import { DevOverviewPage, DevQueuePage, DevMyProjectsPage, DevTeamPage, DevBacklogPage, DevDeliveredPage } from './pages/dev/DevLists';
import { DevNewProjectPage } from './pages/dev/DevProjectForm';
import { DevProjectPage } from './pages/dev/DevProjectPage';
import { DevKanbanPage, DevAgendaPage } from './pages/dev/DevPlanning';
import { DevHoursPage, DevSystemsPage, DevSystemPage, DevIndicatorsPage } from './pages/dev/DevCatalog';
import { DevConfigPage } from './pages/dev/DevConfig';
import { MyDevRequestsPage, DevRequestDetailPage } from './pages/dev/DevRequests';
import { MyMeetingsPage, MeetingInvitePage } from './pages/meetings/MeetingInvites';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-xs">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Carregando SIC...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rota Pública */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rotas Protegidas no Layout Central */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/collaborator" replace />} />
            
            {/* Colaborador */}
            <Route path="collaborator" element={<CollaboratorDashboard />} />
            <Route path="collaborator/tickets" element={<CollaboratorTicketsPage />} />
            <Route path="collaborator/tickets/:id" element={<TicketDetailPage />} />

            {/* Abertura de Chamado */}
            <Route path="tickets/new" element={<NewTicketRoute />} />
            <Route path="tickets/new/ti" element={<TiServicePage />} />

            {/* Painel Técnico */}
            <Route path="technician" element={<TechnicianQueuePage />} />
            <Route path="technician/my-tickets" element={<MyTicketsPage />} />
            <Route path="technician/tickets/:id" element={<TicketDetailPage />} />
            <Route path="technician/dashboard" element={<DashboardMetricsPage />} />
            <Route path="technician/reports" element={<DashboardMetricsPage />} />

            <Route path="stock" element={<StockPage />} />
            <Route path="admin/stock-permissions" element={<StockPermissions />} />
            {/* Base de Conhecimento */}
            <Route path="knowledge" element={<KnowledgeBasePage />} />

            {/* Gestão de Desenvolvimento */}
            <Route path="dev" element={<DevOverviewPage />} />
            <Route path="dev/novo" element={<DevNewProjectPage />} />
            <Route path="dev/fila" element={<DevQueuePage />} />
            <Route path="dev/meus" element={<DevMyProjectsPage />} />
            <Route path="dev/equipe" element={<DevTeamPage />} />
            <Route path="dev/backlog" element={<DevBacklogPage />} />
            <Route path="dev/kanban" element={<DevKanbanPage />} />
            <Route path="dev/agenda" element={<DevAgendaPage />} />
            <Route path="dev/atividades" element={<DevHoursPage />} />
            <Route path="dev/sistemas" element={<DevSystemsPage />} />
            <Route path="dev/sistemas/:id" element={<DevSystemPage />} />
            <Route path="dev/entregues" element={<DevDeliveredPage />} />
            <Route path="dev/indicadores" element={<DevIndicatorsPage />} />
            <Route path="dev/projetos/:id" element={<DevProjectPage />} />
            <Route path="dev/config" element={<DevConfigPage />} />
            <Route path="collaborator/dev-requests" element={<MyDevRequestsPage />} />
            <Route path="collaborator/dev-requests/:id" element={<DevRequestDetailPage />} />
            <Route path="reunioes" element={<MyMeetingsPage />} />
            <Route path="reunioes/:id" element={<MeetingInvitePage />} />

            {/* Administração */}
            <Route path="admin/users" element={<UsersManagementPage />} />
            <Route path="admin/sectors" element={<SectorsManagementPage />} />
            <Route path="admin/groups" element={<GroupsManagementPage />} />
            <Route path="admin/forms" element={<FormsManagementPage />} />
            <Route path="admin/extensions" element={<ExtensionsManagementPage />} />
            <Route path="admin/audit" element={<AuditLogsPage />} />
          </Route>

          {/* Rota Coringa */}
          <Route path="*" element={<Navigate to="/collaborator" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
