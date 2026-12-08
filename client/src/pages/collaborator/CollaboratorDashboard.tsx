import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Ticket } from '../../types';
import { ChipMascot } from '../../components/common/ChipMascot';
import { useUpcomingInvites, summarizeInvites, invitesApi } from '../meetings/MeetingInvites';
import { ServiceGroupCards, BigServiceCard } from '../tickets/ServiceGroups';
import {
  CalendarDays,
  ArrowRight,
  Clock,
  ExternalLink,
  Inbox,
  X,
} from 'lucide-react';

export const CollaboratorDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showChipSpeech, setShowChipSpeech] = useState(false);

  const speechBubbleRef = useRef<HTMLDivElement>(null);
  const chipButtonRef = useRef<HTMLButtonElement>(null);

  const userFirstName = user?.nome ? user.nome.trim().split(' ')[0] : 'Colaborador';

  // Minhas Reuniões: card só aparece com reunião futura não cancelada; o histórico fica acessível pelo link abaixo
  const invites = useUpcomingInvites();
  const meetings = summarizeInvites(invites.upcoming, invites.now);
  const [hasMeetingHistory, setHasMeetingHistory] = useState(false);
  useEffect(() => { invitesApi.list('todas').then((r) => setHasMeetingHistory((r.meetings || []).length > 0)).catch(() => undefined); }, []);

  useEffect(() => {
    loadRecentTickets();
  }, []);

  // Fechamento do balão ao clicar fora ou apertar Escape
  useEffect(() => {
    if (!showChipSpeech) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        speechBubbleRef.current &&
        !speechBubbleRef.current.contains(event.target as Node) &&
        chipButtonRef.current &&
        !chipButtonRef.current.contains(event.target as Node)
      ) {
        setShowChipSpeech(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowChipSpeech(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showChipSpeech]);

  const loadRecentTickets = async () => {
    try {
      setLoading(true);
      const data = await api.getTickets('?apenas_meus=true');
      setRecentTickets((data.tickets || []).slice(0, 5));
    } catch (err) {
      console.error('Erro ao carregar chamados recentes:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'aberto':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">Aberto</span>;
      case 'em_triagem':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">Em Triagem</span>;
      case 'em_atendimento':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800">Em Atendimento</span>;
      case 'aguardando_usuario':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 animate-pulse">Aguardando Você</span>;
      case 'aguardando_terceiro':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">Aguardando Terceiro</span>;
      case 'resolvido':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Resolvido</span>;
      case 'concluido':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">Concluído</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Hero Banner de Boas-Vindas com Mascote Oficial Interativo */}
      <div className="relative rounded-3xl bg-gradient-to-r from-navy-900 via-blue-900 to-blue-800 text-white p-6 sm:p-8 shadow-xl border border-blue-900/40">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8">
          {/* Lado Esquerdo: Identificação e Saudação Institucional Limpa */}
          <div className="space-y-3 text-center md:text-left max-w-2xl py-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-cyan-300 text-xs font-semibold border border-white/10">
              <span>Santa Casa de Pelotas • SIC — Sistema Integrado de Chamados</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Bem-vindo ao SIC, <span className="text-cyan-300">{userFirstName}</span>!
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              Abra chamados para suporte a TI, Comunicação e Marketing, Manutenção e solicitações gerais com facilidade.
              Nossas equipes e o assistente Chip estão à sua disposição!
            </p>
          </div>

          {/* Lado Direito: Mascote Chip Interativo com Balão de Apresentação */}
          <div className="relative shrink-0 flex items-center justify-center">
            {/* Balão de Fala do Chip */}
            {showChipSpeech && (
              <div
                ref={speechBubbleRef}
                role="dialog"
                aria-label="Apresentação do Mascote Chip"
                className="absolute bottom-full mb-3 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:right-full md:mr-4 z-40 w-72 sm:w-80 max-w-[calc(100vw-48px)] bg-white text-slate-800 p-4 rounded-2xl shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                    Olá, <strong className="font-bold text-blue-700">{userFirstName}</strong>! Eu sou o Chip, mascote da T.I. Dúvidas? É só falar comigo no chat!
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowChipSpeech(false);
                    }}
                    aria-label="Fechar mensagem do Chip"
                    className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Seta visual apontando para o Chip */}
                {/* Desktop: seta à direita apontando para o Chip */}
                <div className="hidden md:block absolute top-1/2 -right-2 -translate-y-1/2 w-0 h-0 border-y-8 border-y-transparent border-l-8 border-l-white drop-shadow-sm" />
                {/* Mobile: seta abaixo apontando para o Chip */}
                <div className="md:hidden absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-x-8 border-x-transparent border-t-8 border-t-white drop-shadow-sm" />
              </div>
            )}

            {/* Imagem Interativa do Chip com Acessibilidade e Efeitos Discretos */}
            <button
              ref={chipButtonRef}
              type="button"
              onClick={() => setShowChipSpeech((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setShowChipSpeech((prev) => !prev);
                }
              }}
              aria-label="Apresentação do Chip — Mascote da T.I."
              aria-expanded={showChipSpeech}
              title="Clique para falar com o Chip"
              className="group relative rounded-full p-1.5 focus:outline-none focus:ring-4 focus:ring-cyan-300/80 focus:ring-offset-2 focus:ring-offset-blue-900 cursor-pointer transition-all duration-200"
            >
              <div className="relative group-hover:scale-105 active:scale-95 transition-transform duration-200">
                <ChipMascot
                  size="banner"
                  alt="Mascote Chip — Assistente Virtual do SIC"
                  className="drop-shadow-2xl group-hover:drop-shadow-[0_0_18px_rgba(6,182,212,0.7)] transition-all duration-200 pointer-events-none"
                />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Como podemos ajudar? — macrogrupos de atendimento (+ Minhas Reuniões, quando houver reunião futura) */}
      <section aria-labelledby="como-ajudar">
        <div className="mb-4">
          <h2 id="como-ajudar" className="text-base font-bold text-slate-800">Como podemos ajudar?</h2>
          <p className="text-xs text-slate-500">Selecione o setor responsável pelo atendimento.</p>
        </div>
        <ServiceGroupCards
          from="/collaborator"
          extra={meetings.total > 0 ? (
            <BigServiceCard
              title="Minhas Reuniões"
              icon={CalendarDays}
              color="from-violet-600 to-indigo-700"
              cta="Ver minhas reuniões"
              onClick={() => navigate('/reunioes')}
              desc={<>
                <span className="font-semibold text-slate-700">{meetings.total} {meetings.total === 1 ? 'reunião agendada' : 'reuniões agendadas'}</span>
                {meetings.aguardando > 0 && <span className="text-amber-700"> · {meetings.aguardando} aguardando confirmação</span>}
              </>}
            >
              <div className="mt-3 rounded-xl bg-white/50 border border-white/60 px-3 py-2 text-xs text-slate-600">
                <div className="font-semibold text-slate-700">Próxima: {meetings.nextLabel}</div>
                <div className="text-blue-700 font-bold mt-0.5">{meetings.countdown}</div>
              </div>
            </BigServiceCard>
          ) : undefined}
        />
      </section>

      {/* Seção 3: Tabela de Chamados Recentes */}
      <div className="sic-glass rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-white/60 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-800">Meus Chamados Recentes</h2>
          </div>
          <div className="flex items-center gap-4">
          {hasMeetingHistory && (
            <button
              onClick={() => navigate('/reunioes')}
              className="text-xs font-semibold text-violet-600 hover:text-violet-800 hover:underline cursor-pointer"
            >
              Minhas Reuniões
            </button>
          )}
          <button
            onClick={() => navigate('/collaborator/dev-requests')}
            className="text-xs font-semibold text-purple-600 hover:text-purple-800 hover:underline cursor-pointer"
          >
            Solicitações de Desenvolvimento
          </button>
          <button
            onClick={() => navigate('/collaborator/tickets')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center space-x-1 cursor-pointer"
          >
            <span>Ver todos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Carregando chamados...</div>
        ) : recentTickets.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">Nenhum chamado aberto ainda</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Quando você registrar um chamado de software, impressora ou login, ele aparecerá aqui com atualizações em tempo real.
            </p>
            <button
              onClick={() => navigate('/tickets/new')}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold shadow hover:bg-blue-700 transition cursor-pointer"
            >
              Abrir Primeiro Chamado
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/35 text-slate-600 uppercase font-semibold text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Protocolo</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Resumo</th>
                  <th className="py-3 px-4">Setor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">{t.protocolo}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{t.categoria_nome}</td>
                    <td className="py-3 px-4 max-w-xs truncate text-slate-600">{t.titulo}</td>
                    <td className="py-3 px-4 text-slate-500">{t.setor_solicitante_sigla || 'Santa Casa'}</td>
                    <td className="py-3 px-4">{getStatusBadge(t.status)}</td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(t.created_at).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {t.tecnico_nome ? (
                        <span className="font-medium text-slate-800">{t.tecnico_nome}</span>
                      ) : (
                        <span className="text-slate-400 italic">Aguardando atribuição</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => navigate(`/collaborator/tickets/${t.id}`)}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-semibold text-xs transition inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <span>Visualizar</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
