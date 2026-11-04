import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { SistechAssistantModal } from '../assistant/SistechAssistantModal';
import { FirstAccessPasswordModal } from '../auth/FirstAccessPasswordModal';

export const AppLayout: React.FC = () => {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col justify-between">
          <div>
            <Outlet />
          </div>
          <footer className="mt-12 pt-4 border-t border-slate-200 text-center text-xs text-slate-400">
            SIC — Sistema Integrado de Chamados | Santa Casa de Pelotas
          </footer>
        </main>
      </div>
      <SistechAssistantModal />
      <FirstAccessPasswordModal />
    </div>
  );
};
