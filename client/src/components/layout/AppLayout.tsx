import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { SistechAssistantModal } from '../assistant/SistechAssistantModal';
import { FirstAccessPasswordModal } from '../auth/FirstAccessPasswordModal';
import { useAuth } from '../../contexts/AuthContext';
import { hasStaffOrManagementAccess } from '../../utils/permissions';
import { useDevAccess } from '../../pages/dev/useDevAccess';

export const AppLayout: React.FC = () => {
  const { user } = useAuth();
  const devPerms = useDevAccess(user?.id);
  // Usuários sem perfil técnico, mas autorizados no módulo de Desenvolvimento, também recebem o menu
  const showSidebar = hasStaffOrManagementAccess(user) || Boolean(devPerms.visualizar);

  return (
    <div className="sic-app-bg flex h-screen overflow-hidden font-sans">
      {/* Sidebar é exibido exclusivamente para técnicos, atendentes, gestores e master */}
      {showSidebar && <Sidebar />}

      {/* Conteúdo Principal: expande ocupando 100% da largura quando a Sidebar está oculta */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 flex flex-col justify-between">
          <div className="w-full">
            <Outlet />
          </div>
          <footer className="mt-12 pt-4 border-t border-white/10 text-center text-xs text-slate-400">
            SIC — Sistema Integrado de Chamados | Santa Casa de Pelotas
          </footer>
        </main>
      </div>

      <SistechAssistantModal />
      <FirstAccessPasswordModal />
    </div>
  );
};
