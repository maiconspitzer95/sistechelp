import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Bell, LogOut, User as UserIcon } from 'lucide-react';
import { api } from '../../services/api';
import { NotificationItem } from '../../types';
import { useNavigate } from 'react-router-dom';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data.notifications || []);
    } catch (err) {}
  };

  const unreadCount = notifications.filter((n) => !n.lida).length;

  const handleMarkAllRead = async () => {
    await api.markNotificationAsRead('all');
    setNotifications((prev) => prev.map((n) => ({ ...n, lida: true })));
  };

  return (
    <header className="h-16 bg-[#06122e]/70 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-lg shadow-black/20">
      {/* Esquerda: Identificação Institucional Clicável (Retorna ao Portal Principal) */}
      <button
        type="button"
        onClick={() => navigate('/collaborator')}
        className="flex items-center space-x-3 text-left focus:outline-none rounded-lg p-1 hover:bg-white/10 transition cursor-pointer group"
        title="Ir para o Portal Principal"
      >
        <div className="flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300 group-hover:text-cyan-200 transition">
            Santa Casa de Pelotas
          </span>
          <span className="text-sm font-bold text-white group-hover:text-cyan-100 transition">
            SIC — Sistema Integrado de Chamados
          </span>
        </div>
      </button>

      {/* Direita: Notificações e Usuário */}
      <div className="flex items-center space-x-4">
        {/* Notificações */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-full relative transition cursor-pointer"
            title="Notificações do sistema"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Notificações</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                  >
                    Marcar lidas
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Nenhuma notificação recente.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (n.link) navigate(n.link);
                        setShowNotifDropdown(false);
                      }}
                      className={`p-3 text-xs cursor-pointer hover:bg-slate-50 transition ${
                        !n.lida ? 'bg-blue-50/50 font-medium' : 'text-slate-600'
                      }`}
                    >
                      <div className="font-semibold text-slate-800">{n.titulo}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5">{n.mensagem}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Perfil do Usuário */}
        <div className="flex items-center space-x-3 pl-2 border-l border-white/15">
          <div className="w-8 h-8 rounded-full bg-blue-500/25 text-cyan-100 font-bold flex items-center justify-center text-xs border border-cyan-300/30">
            {user?.nome ? user.nome.charAt(0).toUpperCase() : <UserIcon className="w-4 h-4" />}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-bold text-white leading-tight">
              {user?.nome}
            </span>
            <span className="text-[10px] text-slate-300">
              {user?.perfil_nome} • {user?.setor_sigla || 'Santa Casa'}
            </span>
          </div>
          <button
            onClick={logout}
            className="p-1.5 text-slate-300 hover:text-red-300 hover:bg-red-500/15 rounded-lg transition cursor-pointer"
            title="Sair do sistema"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
