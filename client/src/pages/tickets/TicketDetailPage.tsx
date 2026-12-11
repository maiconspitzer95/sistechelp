import { OrderDelivery } from '../stock/OrderForm';
import { DevTicketLink } from '../dev/DevTicketLink';
import { MeetingSupportCard } from '../../components/common/MeetingSupport';
import { MaintenanceOrderPrint } from '../../components/MaintenanceOrderPrint';
import { CategoryReclassifyModal } from '../../components/CategoryReclassifyModal';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { getSocket, joinTicketRoom, leaveTicketRoom } from '../../services/socket';
import { Ticket, ChatMessage, TicketHistoryEvent, TicketAttachment } from '../../types';
import {
  ArrowLeft,
  Send,
  Lock,
  UserCheck,
  CheckCircle,
  Clock,
  HelpCircle,
  AlertTriangle,
  Star,
  History,
  Info,
  ShieldAlert,
  Sparkles,
  Image as ImageIcon,
  Download,
  Eye,
  X,
  Printer,
  FileDown,
  ArrowRightLeft,
  RotateCcw,
  PauseCircle,
  PlayCircle,
  Timer,
} from 'lucide-react';

function formatSlaDuration(totalSec?: number | null): string {
  if (totalSec === null || totalSec === undefined || Number.isNaN(totalSec)) return '—';
  const s = Math.max(0, Math.floor(totalSec));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

const fieldLabels: Record<string, string> = {
  titulo_relatorio: 'Título do Relatório',
  sistema_origem: 'Sistema / Módulo de Origem',
  necessidades_relatorio: 'O que é necessário para o relatório',
  filtros_necessarios: 'Filtros Necessários',
  descreva_software: 'Descrição do Novo Software',
  processo_atual: 'Como o processo funciona atualmente',
  beneficios_esperados: 'Benefícios esperados para a Santa Casa',
  sistema_problema: 'Sistema com Problema',
  mensagem_erro: 'Mensagem de Erro',
  tipo_equipamento: 'Tipo de Equipamento ou Serviço',
  area_manutencao: 'Área de Manutenção',
  localizacao_exata: 'Localização Exata na Unidade',
  nome_relatorio: 'Nome do Relatório',
  objetivo: 'Objetivo da Análise',
  formato_desejado: 'Formato Desejado',
  nome_sugerido: 'Nome Sugerido',
  problema_resolver: 'Problema a Resolver',
  setores_envolvidos: 'Setores Envolvidos',
};

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Modais de Ações
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [solucaoText, setSolucaoText] = useState('');
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopenLoading, setReopenLoading] = useState(false);
  const [liveTickMs, setLiveTickMs] = useState<number>(Date.now());
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<TicketAttachment | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showReclassifyModal, setShowReclassifyModal] = useState(false);

  const handleDownloadPdf = async () => {
    if (!ticket) return;
    try {
      setDownloadingPdf(true);
      const token = localStorage.getItem('sistech_token');
      const res = await fetch(`/api/tickets/${ticket.id}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro ao gerar PDF da OS');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `OS-${ticket.protocolo}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      alert(err.message || 'Erro ao baixar PDF da OS');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isStaff = user?.pode_atender || ['master', 'gestor', 'tecnico', 'desenvolvedor'].includes(user?.perfil_codigo || '');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!id) return;
    loadTicketAndMessages();

    // Conectar ao Socket.IO na sala do chamado
    joinTicketRoom(id, isStaff);
    const socket = getSocket();

    const handleNewMessage = (msg: ChatMessage) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      // Atualizar status do chamado na tela caso tenha mudado
      loadTicketAndMessages(false);
    };

    const handleInternalNote = (note: ChatMessage) => {
      if (isStaff) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === note.id)) return prev;
          return [...prev, note];
        });
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('new_internal_note', handleInternalNote);

    return () => {
      leaveTicketRoom(id);
      socket.off('new_message', handleNewMessage);
      socket.off('new_internal_note', handleInternalNote);
    };
  }, [id, isStaff]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadTicketAndMessages = async (showLoading = true) => {
    if (!id) return;
    try {
      if (showLoading) setLoading(true);
      const [ticketData, msgsData] = await Promise.all([
        api.getTicket(id),
        api.getMessages(id),
      ]);
      const loadedTicket = ticketData.ticket;
      if (loadedTicket?.sla?.server_now) {
        const srv = new Date(loadedTicket.sla.server_now).getTime();
        setServerOffsetMs(srv - Date.now());
      }
      setLiveTickMs(Date.now());
      setTicket(loadedTicket);
      setMessages(msgsData.messages || []);
    } catch (err: any) {
      console.error('Erro ao carregar chamado:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    if (!ticket?.sla?.intervalo_ativo) return;
    const timer = setInterval(() => {
      setLiveTickMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [ticket?.sla?.intervalo_ativo?.inicio, ticket?.sla?.intervalo_ativo?.tipo, ticket?.status]);

  const handleSendMessage = async (
    e?: React.FormEvent,
    acaoResposta: 'continuar_atendimento' | 'aguardar_solicitante' = 'continuar_atendimento'
  ) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !id) return;

    try {
      const text = inputText.trim();
      setInputText('');
      await api.sendMessage(id, {
        conteudo: text,
        eh_nota_interna: isInternalNote,
        acao_resposta: isInternalNote ? undefined : acaoResposta,
      });

      await loadTicketAndMessages(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao enviar mensagem');
    }
  };

  const handleAssignToMe = async () => {
    if (!id) return;
    try {
      await api.assignTicket(id, {});
      await loadTicketAndMessages(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao assumir chamado');
    }
  };

  const handleReturnToQueue = async () => {
    if (!id) return;
    const motivo = window.prompt('Informe o motivo da devolução para a fila geral (opcional):') ?? undefined;
    try {
      await api.returnTicketToQueue(id, { motivo });
      await loadTicketAndMessages(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao devolver chamado para a fila');
    }
  };

  const handleResolve = async () => {
    if (!id || !solucaoText.trim()) return;
    try {
      await api.completeTicket(id, { solucao: solucaoText.trim() });
      setShowResolveModal(false);
      setSolucaoText('');
      await loadTicketAndMessages(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao concluir chamado');
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    try {
      await api.rateTicket(id, { nota: rating, comentario: ratingComment.trim() });
      setShowCompleteModal(false);
      await loadTicketAndMessages(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao registrar avaliação');
    }
  };

  const handleReopen = async () => {
    if (!id || !reopenReason.trim()) return;
    try {
      setReopenLoading(true);
      await api.reopenTicket(id, { justificativa: reopenReason.trim() });
      setShowReopenModal(false);
      setReopenReason('');
      await loadTicketAndMessages(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao reabrir chamado');
    } finally {
      setReopenLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'aberto':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">Aberto</span>;
      case 'em_triagem':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">Em Triagem</span>;
      case 'em_atendimento':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-800">Em Atendimento</span>;
      case 'aguardando_usuario':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 animate-pulse">Aguardando Usuário</span>;
      case 'aguardando_terceiro':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-800">Aguardando Terceiro</span>;
      case 'resolvido':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Resolvido</span>;
      case 'concluido':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">Concluído</span>;
      default:
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  if (loading || !ticket) {
    return <div className="p-8 text-center text-xs text-slate-400">Carregando conversa do chamado...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {ticket.categoria_slug === 'novo-programa' && <DevTicketLink ticketId={id!} />}
      <MaintenanceOrderPrint ticket={ticket} />
      {ticket.categoria_slug === 'pedidos' && <OrderDelivery key={ticket.status + (ticket.tecnico_id||'')} ticketId={id!} onComplete={()=>loadTicketAndMessages(false)} />}
      {/* Topo do Chamado */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => navigate('/collaborator')}
              className="inline-flex items-center space-x-1 p-1 px-2.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded-lg text-xs font-semibold text-slate-600 transition cursor-pointer"
              title="Voltar ao Portal Principal"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Portal</span>
            </button>
            <span className="font-mono text-sm font-extrabold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
              {ticket.protocolo}
            </span>
            {getStatusBadge(ticket.status)}
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-600 uppercase">
              {ticket.categoria_nome}
            </span>
          </div>

          <h1 className="text-lg font-bold text-slate-800">{ticket.titulo}</h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>
              Solicitante: <strong className="text-slate-700">{ticket.solicitante_nome}</strong> (
              {ticket.setor_solicitante_nome || 'Santa Casa'})
            </span>
            {ticket.vnc_ou_ip && (
              <span>
                VNC / IP: <strong className="text-blue-700 font-mono">{ticket.vnc_ou_ip}</strong>
              </span>
            )}
            {ticket.categoria_slug === 'manutencao' && (
              <span>
                Área de manutenção:{' '}
                <strong className="text-amber-700">
                  {ticket.area_manutencao || 'Não informado'}
                </strong>
              </span>
            )}
            <span>
              Técnico:{' '}
              {ticket.tecnico_nome ? (
                <strong className="text-slate-800">{ticket.tecnico_nome}</strong>
              ) : (
                <span className="text-amber-600 italic">Não atribuído</span>
              )}
            </span>
          </div>
        </div>

        {/* Botões de Ação do Técnico / Solicitante */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Alterar categoria (apenas equipe técnica, gestores autorizados e Master) */}
          {isStaff && !['concluido', 'cancelado'].includes(ticket.status) && (
            <button
              type="button"
              onClick={() => setShowReclassifyModal(true)}
              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center space-x-1.5 cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Alterar categoria</span>
            </button>
          )}

          {/* Salvar PDF e Imprimir OS (todos os usuários com acesso ao chamado, todas as categorias) */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow transition flex items-center space-x-1.5 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>{downloadingPdf ? 'Gerando PDF...' : 'Salvar PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold shadow-2xs transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir OS</span>
          </button>

          {/* Técnico assume atendimento */}
          {isStaff && !ticket.tecnico_id && !['concluido', 'cancelado'].includes(ticket.status) && (
            <button
              onClick={handleAssignToMe}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center space-x-1.5"
            >
              <UserCheck className="w-4 h-4" />
              <span>Assumir Chamado</span>
            </button>
          )}

          {/* Técnico devolve para a fila geral */}
          {isStaff && ticket.tecnico_id && !['concluido', 'cancelado'].includes(ticket.status) && (
            <button
              onClick={handleReturnToQueue}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5"
              title="Devolver chamado para a fila geral sem técnico responsável"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Devolver à Fila</span>
            </button>
          )}

          {/* Técnico conclui chamado definitivamente (exceto pedidos, que usam OrderDelivery) */}
          {isStaff && !['concluido', 'cancelado'].includes(ticket.status) && ticket.categoria_slug !== 'pedidos' && (
            <button
              onClick={() => setShowResolveModal(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center space-x-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Concluir chamado</span>
            </button>
          )}

          {/* Solicitante avalia atendimento (opcional e independente da conclusão) */}
          {ticket.status === 'concluido' && !ticket.avaliacao && (ticket.solicitante_id === user?.id || user?.perfil_codigo === 'master') && (
            <button
              onClick={() => setShowCompleteModal(true)}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow transition flex items-center space-x-1.5"
            >
              <Star className="w-4 h-4" />
              <span>Avaliar atendimento</span>
            </button>
          )}

          {/* Reabrir chamado concluído */}
          {ticket.status === 'concluido' && (ticket.solicitante_id === user?.id || isStaff) && (
            <button
              onClick={() => { setReopenReason(''); setShowReopenModal(true); }}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center space-x-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reabrir chamado</span>
            </button>
          )}

          {/* Botão de Histórico */}
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition"
            title="Ver Histórico de Eventos"
          >
            <History className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid Principal: Chat de Conversa e Painel Lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Coluna do Chat (3 Colunas) */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200/80 shadow-sm flex flex-col h-[600px] overflow-hidden">
          {/* Cabeçalho do Chat */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-700">
                Conversa em Tempo Real (Socket.IO)
              </span>
            </div>

            {/* Alternador de Nota Interna (Apenas para equipe autorizada) */}
            {isStaff && (
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsInternalNote(false)}
                  className={`px-3 py-1 text-xs rounded-lg font-semibold transition ${
                    !isInternalNote
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Mensagem Pública
                </button>
                <button
                  type="button"
                  onClick={() => setIsInternalNote(true)}
                  className={`px-3 py-1 text-xs rounded-lg font-semibold flex items-center space-x-1 transition ${
                    isInternalNote
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                  title="Notas internas são visíveis apenas para a equipe técnica de TI"
                >
                  <Lock className="w-3 h-3" />
                  <span>Nota Interna (TI)</span>
                </button>
              </div>
            )}
          </div>

          {/* Banner de Aviso de Nota Interna */}
          {isInternalNote && isStaff && (
            <div className="px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-800 text-[11px] font-semibold flex items-center space-x-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Modo Nota Interna: Esta anotação NUNCA será visível para o solicitante.</span>
            </div>
          )}

          {/* Área de Mensagens */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40">
            {messages.map((m) => {
              const isMe = m.autor_id === user?.id;
              const isTech = ['tecnico', 'desenvolvedor', 'gestor', 'master'].includes(m.autor_perfil_codigo);

              // Mensagem de sistema / status
              if (m.tipo === 'sistema' || m.tipo === 'status_mudanca') {
                return (
                  <div key={m.id} className="flex justify-center my-2">
                    <div className="bg-slate-200/70 text-slate-600 text-[11px] px-3.5 py-1.5 rounded-full font-medium max-w-md text-center shadow-2xs">
                      {m.conteudo}
                    </div>
                  </div>
                );
              }

              // Mensagem de Nota Interna
              if (m.eh_nota_interna) {
                return (
                  <div key={m.id} className="flex justify-center my-2">
                    <div className="bg-amber-50 border border-amber-300/80 text-amber-950 p-3 rounded-2xl max-w-lg w-full text-xs shadow-sm">
                      <div className="flex items-center justify-between font-bold text-amber-800 text-[10px] uppercase mb-1">
                        <span className="flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Nota Interna da Equipe • {m.autor_nome}
                        </span>
                        <span>
                          {new Date(m.created_at).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="whitespace-pre-line text-slate-800">{m.conteudo}</div>
                    </div>
                  </div>
                );
              }

              // Mensagem Normal de Chat
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center space-x-1.5 mb-1 px-1">
                    <span className="text-[11px] font-bold text-slate-700">{m.autor_nome}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                        isTech ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isTech ? 'TI Santa Casa' : 'Colaborador'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(m.created_at).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs shadow-xs leading-relaxed ${
                      isMe
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                    }`}
                  >
                    <div className="whitespace-pre-line">{m.conteudo}</div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Campo de Envio de Mensagem */}
          <form
            onSubmit={(e) => handleSendMessage(e, 'continuar_atendimento')}
            className="p-3 bg-white border-t border-slate-200 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={ticket.status === 'concluido' && !isInternalNote}
              placeholder={
                ticket.status === 'concluido' && !isInternalNote
                  ? 'Chamado concluído. Clique em "Reabrir chamado" para retomar o atendimento.'
                  : isInternalNote
                    ? 'Digite uma nota interna para a equipe técnica...'
                    : 'Digite sua mensagem ou resposta...'
              }
              className={`flex-1 min-w-[200px] border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 transition disabled:opacity-60 ${
                isInternalNote
                  ? 'bg-amber-50/50 border-amber-300 focus:ring-amber-500'
                  : 'bg-slate-50 border-slate-200 focus:ring-blue-600 focus:bg-white'
              }`}
            />

            {isStaff && !isInternalNote && !['concluido', 'cancelado'].includes(ticket.status) ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!inputText.trim()}
                  onClick={() => handleSendMessage(undefined, 'aguardar_solicitante')}
                  className="px-3 py-2 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5"
                  title="Envia a resposta, pausa o tempo técnico e altera o status para Aguardando Solicitante"
                >
                  <PauseCircle className="w-3.5 h-3.5" />
                  <span>Responder e aguardar solicitante</span>
                </button>
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow whitespace-nowrap transition flex items-center gap-1.5"
                  title="Envia a resposta e mantém o chamado em atendimento contabilizando o tempo técnico"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Responder e continuar atendimento</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={!inputText.trim() || (ticket.status === 'concluido' && !isInternalNote)}
                className={`p-2.5 text-white rounded-xl shadow transition disabled:opacity-50 ${
                  isInternalNote ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'
                }`}
                title="Enviar mensagem"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>

        {/* Coluna Lateral: Tempos, Detalhes, Respostas do Formulário e Histórico (1 Coluna) */}
        <div className="space-y-4">
          {/* Dados do agendamento (OS de Suporte a reuniões aberta pelo Agendamento de Salas) */}
          <MeetingSupportCard ticket={ticket} />

          {/* Card Tempos do atendimento (SLA) */}
          {ticket.sla && (() => {
            const sla = ticket.sla;
            const activeType = sla.intervalo_ativo?.tipo || null;
            let liveExtraSec = 0;
            if (sla.intervalo_ativo && !['concluido', 'cancelado'].includes(ticket.status)) {
              const serverNowApprox = liveTickMs + serverOffsetMs;
              const startMs = new Date(sla.intervalo_ativo.inicio).getTime();
              const baseServerNow = new Date(sla.server_now).getTime();
              liveExtraSec = Math.max(0, Math.round((serverNowApprox - baseServerNow) / 1000));
              if (Number.isNaN(startMs)) liveExtraSec = 0;
            }
            const filaSec = sla.tempo_fila_seg + (activeType === 'fila' ? liveExtraSec : 0);
            const tecSec = sla.tempo_tecnico_seg + (activeType === 'tecnico' ? liveExtraSec : 0);
            const aguardSec = sla.tempo_aguardando_solicitante_seg + (activeType === 'aguardando_solicitante' ? liveExtraSec : 0);
            const totalSec = filaSec + tecSec + aguardSec;

            let statusMsg = 'Chamado concluído — contagem encerrada';
            let statusColor = 'bg-slate-100 text-slate-700 border-slate-200';
            if (ticket.status === 'cancelado') {
              statusMsg = 'Chamado cancelado — contagem encerrada';
            } else if (activeType === 'fila') {
              statusMsg = 'Contabilizando tempo de espera na fila';
              statusColor = 'bg-blue-50 text-blue-700 border-blue-200';
            } else if (activeType === 'tecnico') {
              statusMsg = 'Contabilizando tempo técnico';
              statusColor = 'bg-cyan-50 text-cyan-800 border-cyan-200';
            } else if (activeType === 'aguardando_solicitante') {
              statusMsg = 'SLA técnico pausado — aguardando solicitante';
              statusColor = 'bg-amber-50 text-amber-800 border-amber-200';
            }

            return (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Timer className="w-4 h-4 text-blue-600" />
                  <span>Tempos do atendimento</span>
                </h3>

                <div className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-2 ${statusColor}`}>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${activeType ? 'bg-current animate-pulse' : 'bg-slate-400'}`} />
                  <span>{statusMsg}</span>
                </div>

                {sla.historico_sla_incompleto && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-800">
                    Histórico anterior incompleto: alguns intervalos não puderam ser reconstruídos.
                  </div>
                )}

                <div className="space-y-2 text-xs">
                  <div className={`flex items-center justify-between p-2 rounded-xl border ${activeType === 'fila' ? 'bg-blue-50/70 border-blue-200' : 'bg-slate-50/60 border-slate-100'}`}>
                    <span className="text-slate-600 font-medium">Espera na fila</span>
                    <span className="font-mono font-bold text-slate-800">{formatSlaDuration(filaSec)}</span>
                  </div>
                  <div className={`flex items-center justify-between p-2 rounded-xl border ${activeType === 'tecnico' ? 'bg-cyan-50/70 border-cyan-200' : 'bg-slate-50/60 border-slate-100'}`}>
                    <span className="text-slate-600 font-medium">Tempo técnico efetivo</span>
                    <span className="font-mono font-bold text-slate-800">{formatSlaDuration(tecSec)}</span>
                  </div>
                  <div className={`flex items-center justify-between p-2 rounded-xl border ${activeType === 'aguardando_solicitante' ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50/60 border-slate-100'}`}>
                    <span className="text-slate-600 font-medium">Aguardando solicitante</span>
                    <span className="font-mono font-bold text-slate-800">{formatSlaDuration(aguardSec)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 px-1">
                    <span className="text-slate-700 font-bold">Tempo total ativo</span>
                    <span className="font-mono font-black text-slate-900">{formatSlaDuration(totalSec)}</span>
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-slate-500">Reaberturas</span>
                    <span className="font-bold text-slate-800">{sla.reaberturas_count}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Card de Informações do Chamado */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Detalhes do Chamado</span>
            </h3>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Aberto em:</span>
                <span className="font-semibold text-slate-700">
                  {new Date(ticket.created_at).toLocaleString('pt-BR')}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">Prazo de Resolução (SLA):</span>
                <span className="font-semibold text-slate-700">
                  {ticket.prazo_limite
                    ? new Date(ticket.prazo_limite).toLocaleString('pt-BR')
                    : '24 horas úteis'}
                </span>
              </div>

              {ticket.solucao && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-emerald-700 font-bold block text-[10px] uppercase">
                    Solução Registrada:
                  </span>
                  <p className="text-slate-600 mt-0.5 whitespace-pre-line bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                    {ticket.solucao}
                  </p>
                </div>
              )}

              {ticket.avaliacao && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-amber-600 font-bold block text-[10px] uppercase">
                    Avaliação do Usuário:
                  </span>
                  <div className="flex items-center space-x-1 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= ticket.avaliacao!.nota
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                    <span className="text-xs font-bold text-slate-700 ml-1">
                      {ticket.avaliacao.nota}/5
                    </span>
                  </div>
                  {ticket.avaliacao.comentario && (
                    <p className="text-slate-500 italic text-[11px] mt-1">
                      "{ticket.avaliacao.comentario}"
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Card de Exemplos e Imagens de Referência */}
          {ticket.anexos && ticket.anexos.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-blue-600" />
                  <span>Exemplos e Anexos ({ticket.anexos.length})</span>
                </h3>
              </div>
              <p className="text-[11px] text-slate-500">
                Imagens de referência anexadas pelo solicitante:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {ticket.anexos.map((anexo) => (
                  <div
                    key={anexo.id}
                    className="group border border-slate-200 rounded-2xl p-2 bg-slate-50/50 hover:bg-white hover:border-blue-300 transition shadow-2xs flex flex-col justify-between"
                  >
                    <div
                      onClick={() => setSelectedPreviewImage(anexo)}
                      className="cursor-pointer overflow-hidden rounded-xl bg-slate-100 h-24 flex items-center justify-center relative"
                    >
                      <img
                        src={api.getAttachmentUrl(ticket.id, anexo.id, false)}
                        alt={anexo.nome_original}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                        <Eye className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="mt-1.5 px-0.5">
                      <p
                        className="text-[11px] font-semibold text-slate-800 truncate"
                        title={anexo.nome_original}
                      >
                        {anexo.nome_original}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatFileSize(anexo.tamanho_bytes)}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center gap-1 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setSelectedPreviewImage(anexo)}
                        className="flex-1 py-1 px-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center gap-1 transition"
                        title="Visualizar em tamanho ampliado"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Ver</span>
                      </button>
                      <a
                        href={api.getAttachmentUrl(ticket.id, anexo.id, true)}
                        download={anexo.nome_original}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                        title="Baixar arquivo"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dados do Formulário Dinâmico */}
          {ticket.formulario_dados && Object.keys(ticket.formulario_dados).length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Especificações do Chamado
              </h3>
              <div className="space-y-3 text-xs">
                {Object.entries(ticket.formulario_dados).map(([key, val]) => (
                  <div key={key} className="border-b border-slate-100 pb-2 last:border-0">
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">
                      {fieldLabels[key] || key.replace(/_/g, ' ')}
                    </span>
                    <span className="font-medium text-slate-800 whitespace-pre-line block mt-0.5 bg-slate-50/60 p-2 rounded-lg border border-slate-100/80">
                      {String(val || '—')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lista de Colaboradores Solicitados (Categoria Solicitar Login) */}
          {ticket.colaboradores_acesso && ticket.colaboradores_acesso.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                Colaboradores para Acesso ({ticket.colaboradores_acesso.length})
              </h3>
              <div className="space-y-2">
                {ticket.colaboradores_acesso.map((c, i) => (
                  <div key={i} className="p-2 bg-emerald-50/50 rounded-xl border border-emerald-100 text-xs">
                    <div className="font-bold text-slate-800">{c.nome}</div>
                    <div className="text-[11px] text-slate-500">
                      R.E.: {c.re} • Setor: {c.setor}{c.cargo ? ' • Cargo: ' + c.cargo : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal / Lightbox de Visualização de Anexo */}
      {selectedPreviewImage && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in"
          onClick={() => setSelectedPreviewImage(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full p-5 shadow-2xl space-y-4 overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-blue-600" />
                  <span className="truncate max-w-md">{selectedPreviewImage.nome_original}</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  {formatFileSize(selectedPreviewImage.tamanho_bytes)} • Enviado por {selectedPreviewImage.enviado_por_nome || 'Solicitante'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <a
                  href={api.getAttachmentUrl(ticket.id, selectedPreviewImage.id, true)}
                  download={selectedPreviewImage.nome_original}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedPreviewImage(null)}
                  className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-xl transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-900/5 rounded-2xl flex items-center justify-center p-2 min-h-[250px]">
              <img
                src={api.getAttachmentUrl(ticket.id, selectedPreviewImage.id, false)}
                alt={selectedPreviewImage.nome_original}
                className="max-h-[60vh] max-w-full object-contain rounded-xl shadow-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal de Conclusão Definitiva pelo Técnico */}
      {showResolveModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-800">Concluir chamado</h3>
            <p className="text-xs text-slate-500">
              Descreva a solução aplicada. Ao confirmar, o chamado será concluído imediatamente e a contagem de SLA será encerrada.
            </p>
            <textarea
              rows={4}
              value={solucaoText}
              onChange={(e) => setSolucaoText(e.target.value)}
              placeholder="Ex: Realizada substituição do rolete de tração da impressora e calibração do sensor..."
              className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-emerald-500"
            />
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShowResolveModal(false)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleResolve}
                disabled={solucaoText.trim().length < 5}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow"
              >
                Concluir chamado
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Avaliação de Satisfação Independente */}
      {showCompleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mx-auto text-amber-500">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Avaliar Atendimento</h3>
            <p className="text-xs text-slate-500">
              Como foi a qualidade do atendimento recebido? (Avaliação opcional)
            </p>

            {/* Estrelas 1 a 5 */}
            <div className="flex justify-center space-x-2 py-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className="p-1 hover:scale-110 transition"
                >
                  <Star
                    className={`w-7 h-7 ${
                      s <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Deixe um comentário ou elogio opcional..."
              className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600 text-left"
            />

            <div className="flex justify-center space-x-2 pt-2">
              <button
                onClick={() => setShowCompleteModal(false)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleComplete}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow"
              >
                Enviar Avaliação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reabertura de Chamado */}
      {showReopenModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-800">Reabrir chamado</h3>
            <p className="text-xs text-slate-600">
              Informe o motivo pelo qual este chamado precisa ser reaberto.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Motivo da reabertura <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                placeholder="Descreva o motivo da reabertura..."
                className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReopenModal(false)}
                disabled={reopenLoading}
                className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleReopen}
                disabled={reopenLoading || reopenReason.trim().length < 3}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow"
              >
                {reopenLoading ? 'Reabrindo...' : 'Confirmar reabertura'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reclassificação de Categoria */}
      {showReclassifyModal && ticket && (
        <CategoryReclassifyModal
          ticket={ticket}
          onClose={() => setShowReclassifyModal(false)}
          onSuccess={async ({ changedDepartment }) => {
            setShowReclassifyModal(false);
            if (changedDepartment && user?.perfil_codigo !== 'master' && ticket.solicitante_id !== user?.id) {
              navigate('/technician/queue');
              return;
            }
            try {
              await loadTicketAndMessages(false);
            } catch {
              navigate('/technician/queue');
            }
          }}
        />
      )}
    </div>
  );
};
