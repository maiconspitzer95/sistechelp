import { apiRequest } from '../../services/api';
import React, {useEffect,useState} from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ChipMascot } from '../common/ChipMascot';
import {
  Package,
  Home,
  PlusCircle,
  Inbox,
  UserCheck,
  BarChart3,
  BookOpen,
  Users,
  ShieldCheck,
  Building2,
  HelpCircle,
  Layers,
  PhoneCall,
  Code2,
  ChevronDown,
  LayoutDashboard,
  FilePlus2,
  ListTodo,
  Columns3,
  CalendarDays,
  Clock,
  Server,
  PackageCheck,
  Settings2,
} from 'lucide-react';
import { useDevAccess, isConsultaOnly } from '../../pages/dev/useDevAccess';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const [stockAccess,setStockAccess]=useState(false);
  useEffect(()=>{apiRequest('/stock/permissions').then(r=>setStockAccess(r.permissions.includes('visualizar'))).catch(()=>setStockAccess(false));},[user]);
  const permissoes = Array.isArray(user?.permissoes) ? user.permissoes : [];
  const devPerms = useDevAccess(user?.id);
  const devConsulta = isConsultaOnly(devPerms); // Técnico de Suporte da T.I.: somente acompanhamento
  const [devOpen, setDevOpen] = useState(() => localStorage.getItem('sic_menu_dev') !== 'fechado');
  const toggleDev = () => { setDevOpen((v) => { localStorage.setItem('sic_menu_dev', v ? 'fechado' : 'aberto'); return !v; }); };

  const isMaster = user?.perfil_codigo === 'master' || permissoes.includes('*');
  const isGestor =
    isMaster ||
    user?.perfil_codigo === 'gestor' ||
    permissoes.some((p) =>
      ['users:manage', 'sectors:manage', 'groups:manage', 'reports:view', 'dashboard:view'].includes(p)
    );
  const isTechOrAdmin =
    isMaster ||
    isGestor ||
    Boolean(user?.pode_atender) ||
    user?.perfil_codigo === 'tecnico' ||
    user?.perfil_codigo === 'desenvolvedor' ||
    permissoes.some((p) =>
      ['tickets:handle', 'tickets:view', 'tickets:assign', 'chat:internal_notes'].includes(p)
    );

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
    }`;

  return (
    <aside className="w-64 bg-navy-900/90 backdrop-blur-xl border-r border-slate-800 flex flex-col h-screen sticky top-0 text-white select-none shrink-0">
      {/* Topo: Mascote Chip e Título */}
      <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
        <div className="relative">
          <ChipMascot
            size="sm"
            className="w-11 h-11 drop-shadow-[0_0_8px_rgba(6,182,212,0.4)]"
            alt="Mascote Chip"
            showStatus={true}
          />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-extrabold tracking-wide text-white flex items-center gap-1">
            SIC
          </span>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">
            Santa Casa de Pelotas
          </span>
        </div>
      </div>

      {/* Navegação Principal */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Sessão Colaborador */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Atendimento
          </div>
          <nav className="space-y-1">
            <NavLink to="/collaborator" end className={linkClass}>
              <Home className="w-4 h-4 text-blue-400" />
              <span>Portal Principal</span>
            </NavLink>
            <NavLink to="/tickets/new" className={linkClass}>
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span>Novo Chamado</span>
            </NavLink>
            <NavLink to="/collaborator/tickets" className={linkClass}>
              <Inbox className="w-4 h-4 text-amber-400" />
              <span>Meus Chamados</span>
            </NavLink>
            <NavLink to="/reunioes" className={linkClass}>
              <CalendarDays className="w-4 h-4 text-violet-400" />
              <span>Minhas Reuniões</span>
            </NavLink>
          </nav>
        </div>

        {/* Sessão da Equipe Técnica */}
        {isTechOrAdmin && (
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Painel Técnico de TI
            </div>
            <nav className="space-y-1">
              <NavLink to="/technician" end className={linkClass}>
                <Inbox className="w-4 h-4 text-blue-400" />
                <span>Fila de Chamados</span>
              </NavLink>
              <NavLink to="/technician/my-tickets" className={linkClass}>
                <UserCheck className="w-4 h-4 text-cyan-400" />
                <span>Meus Atendimentos</span>
              </NavLink>
              <NavLink to="/technician/dashboard" className={linkClass}>
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                <span>Produtividade & SLAs</span>
              </NavLink>
              <NavLink to="/knowledge" className={linkClass}>
                <BookOpen className="w-4 h-4 text-purple-400" />
                <span>Base de Conhecimento</span>
              </NavLink>
            </nav>
          </div>
        )}


        {/* Gestão de Desenvolvimento (seção recolhível, conforme permissões do módulo) */}
        {devPerms.visualizar && (
          <div>
            <button type="button" onClick={toggleDev} aria-expanded={devOpen}
              className="w-full px-3 mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-300">
              <span className="flex items-center gap-1.5"><Code2 className="w-3.5 h-3.5" />Desenvolvimento</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${devOpen ? '' : '-rotate-90'}`} />
            </button>
            {devOpen && (
              <nav className="space-y-1">
                <NavLink to="/dev" end className={linkClass}><LayoutDashboard className="w-4 h-4 text-cyan-400" /><span>Visão Geral</span></NavLink>
                {devPerms.cadastrar && <NavLink to="/dev/novo" className={linkClass}><FilePlus2 className="w-4 h-4 text-emerald-400" /><span>Cadastrar Projeto</span></NavLink>}
                <NavLink to="/dev/fila" className={linkClass}><ListTodo className="w-4 h-4 text-blue-400" /><span>Fila de Projetos</span></NavLink>
                {!devConsulta && <NavLink to="/dev/meus" className={linkClass}><UserCheck className="w-4 h-4 text-cyan-400" /><span>Meus Projetos</span></NavLink>}
                {devPerms.ver_equipe && <NavLink to="/dev/equipe" className={linkClass}><Users className="w-4 h-4 text-violet-400" /><span>Projetos da Equipe</span></NavLink>}
                <NavLink to="/dev/backlog" className={linkClass}><Layers className="w-4 h-4 text-amber-400" /><span>Backlog</span></NavLink>
                <NavLink to="/dev/kanban" className={linkClass}><Columns3 className="w-4 h-4 text-blue-400" /><span>Quadro Kanban</span></NavLink>
                {!devConsulta && <NavLink to="/dev/agenda" className={linkClass}><CalendarDays className="w-4 h-4 text-pink-400" /><span>Agenda de Reuniões</span></NavLink>}
                {!devConsulta && <NavLink to="/dev/atividades" className={linkClass}><Clock className="w-4 h-4 text-emerald-400" /><span>Registro de Atividades</span></NavLink>}
                <NavLink to="/dev/sistemas" className={linkClass}><Server className="w-4 h-4 text-cyan-400" /><span>Catálogo de Sistemas</span></NavLink>
                <NavLink to="/dev/entregues" className={linkClass}><PackageCheck className="w-4 h-4 text-emerald-400" /><span>Projetos Entregues</span></NavLink>
                {devPerms.indicadores && <NavLink to="/dev/indicadores" className={linkClass}><BarChart3 className="w-4 h-4 text-amber-400" /><span>Indicadores</span></NavLink>}
              </nav>
            )}
          </div>
        )}

        {stockAccess && <NavLink to="/stock" className={linkClass}><Package className="w-4 h-4 text-cyan-400"/><span>Estoque</span></NavLink>}
        {!isMaster && devPerms.configurar && <NavLink to="/dev/config" className={linkClass}><Settings2 className="w-4 h-4 text-cyan-400"/><span>Configurações do Desenvolvimento</span></NavLink>}
        {/* Sessão Administrativa */}
        {isGestor && (
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Gestão & Controle
            </div>
            <nav className="space-y-1">
              <NavLink to="/admin/users" className={linkClass}>
                <Users className="w-4 h-4 text-slate-400" />
                <span>Usuários & Equipe</span>
              </NavLink>
              <NavLink to="/admin/sectors" className={linkClass}>
                <Building2 className="w-4 h-4 text-slate-400" />
                <span>Setores da Santa Casa</span>
              </NavLink>
              {isMaster && (
                <>
                  <NavLink to="/admin/stock-permissions" className={linkClass}><ShieldCheck className="w-4 h-4 text-cyan-400"/><span>Permissões de Estoque</span></NavLink>
                  <NavLink to="/dev/config" className={linkClass}><Settings2 className="w-4 h-4 text-cyan-400"/><span>Permissões de Desenvolvimento</span></NavLink>
                  <NavLink to="/admin/forms" className={linkClass}>
                    <Layers className="w-4 h-4 text-cyan-400" />
                    <span>Configuração dos Formulários</span>
                  </NavLink>
                  <NavLink to="/admin/extensions" className={linkClass}>
                    <PhoneCall className="w-4 h-4 text-amber-400" />
                    <span>Lista de Ramais</span>
                  </NavLink>
                  <NavLink to="/admin/audit" className={linkClass}>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Auditoria & Segurança</span>
                  </NavLink>
                </>
              )}
            </nav>
          </div>
        )}
      </div>

      {/* Rodapé: Versão e Suporte do Mascote */}
      <div className="p-4 border-t border-slate-800 bg-navy-950/40">
        <div className="flex items-center space-x-2.5 text-xs text-slate-400">
          <HelpCircle className="w-4 h-4 text-blue-400 shrink-0" />
          <div className="leading-tight">
            <div className="font-medium text-slate-300">Suporte Interno TI</div>
          </div>
        </div>
      </div>
    </aside>
  );
};
