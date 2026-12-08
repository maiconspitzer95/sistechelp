import React from 'react';
import { Ticket } from '../types';
import logoSantaCasa from '../assets/login/logo-santa-casa.png';

const STATUS_LABELS: Record<string, string> = {
  aberto: 'Aberto',
  em_triagem: 'Em Triagem',
  em_atendimento: 'Em Atendimento',
  aguardando_usuario: 'Aguardando Usuário',
  aguardando_terceiro: 'Aguardando Terceiro',
  resolvido: 'Resolvido',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

const PRIORITY_LABELS: Record<string, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
};

function fmtDateTime(value?: string) {
  if (!value) return '—';
  const d = new Date(value);
  return isNaN(d.getTime()) ? '—' : d.toLocaleString('pt-BR');
}

function fmtDate(value?: string) {
  if (!value) return '____/____/________';
  const d = new Date(value);
  return isNaN(d.getTime()) ? '____/____/________' : d.toLocaleDateString('pt-BR');
}

export const MaintenanceOrderPrint: React.FC<{ ticket: Ticket }> = ({ ticket }) => {
  const isDone = ['concluido', 'resolvido'].includes(ticket.status);
  const doneDate = ticket.data_conclusao || ticket.data_resolucao;
  const endHour =
    isDone && doneDate
      ? new Date(doneDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : '____:____';

  const isMaint = ticket.categoria_slug === 'manutencao';
  const groupName = String(
    ticket.grupo_atendimento_nome || ticket.categoria_nome || 'ATENDIMENTO'
  ).toUpperCase();

  return (
    <div className="os-print-sheet hidden print:block bg-white text-slate-900 p-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between border-b-2 border-[#17365d] pb-4 mb-4">
        <div className="flex items-center gap-4">
          <img src={logoSantaCasa} alt="Santa Casa de Pelotas" className="h-14 w-auto object-contain" />
          <div>
            <h1 className="text-xl font-black text-[#17365d] tracking-wide">ORDEM DE SERVIÇO</h1>
            <p className="text-xs font-bold text-slate-800">SIC — Sistema Integrado de Chamados</p>
            <p className="text-[11px] text-slate-600">
              Santa Casa de Misericórdia de Pelotas • Grupo: {groupName}
            </p>
          </div>
        </div>
        <div className="border-2 border-[#17365d] rounded-lg px-4 py-2 text-center bg-slate-50">
          <div className="text-[10px] font-bold uppercase text-slate-500">Protocolo</div>
          <div className="text-sm font-black text-blue-700 font-mono">{ticket.protocolo}</div>
        </div>
      </div>

      {/* Identificação da OS */}
      <div className="mb-4">
        <div className="bg-[#17365d] text-white text-xs font-bold uppercase px-3 py-1.5 mb-2">
          Identificação da OS
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs border border-slate-300 p-3 rounded">
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Data e Horário de Abertura</span>
            <span className="font-semibold text-slate-900">{fmtDateTime(ticket.created_at)}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Situação Atual</span>
            <span className="font-semibold text-slate-900">{STATUS_LABELS[ticket.status] || ticket.status}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Solicitante</span>
            <span className="font-semibold text-slate-900">{ticket.solicitante_nome}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Setor / Unidade Solicitante</span>
            <span className="font-semibold text-slate-900">{ticket.setor_solicitante_nome || '—'}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Categoria</span>
            <span className="font-semibold text-slate-900">{ticket.categoria_nome}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Prioridade</span>
            <span className="font-semibold text-slate-900">{PRIORITY_LABELS[ticket.prioridade] || ticket.prioridade}</span>
          </div>
          {isMaint ? (
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Área de Manutenção</span>
              <span className="font-semibold text-slate-900">{ticket.area_manutencao || 'Não informado'}</span>
            </div>
          ) : ticket.vnc_ou_ip ? (
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">VNC / IP / Equipamento</span>
              <span className="font-semibold text-slate-900">{ticket.vnc_ou_ip}</span>
            </div>
          ) : (
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Grupo de Atendimento</span>
              <span className="font-semibold text-slate-900">{ticket.grupo_atendimento_nome || '—'}</span>
            </div>
          )}
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Profissional Responsável</span>
            <span className="font-semibold text-slate-900">{ticket.tecnico_nome || 'Não atribuído'}</span>
          </div>
        </div>
      </div>

      {/* Dados da Solicitação */}
      <div className="mb-4">
        <div className="bg-[#17365d] text-white text-xs font-bold uppercase px-3 py-1.5 mb-2">
          Dados da Solicitação
        </div>
        <div className="border border-slate-300 p-3 rounded space-y-2 text-xs">
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Título do Chamado</span>
            <p className="font-bold text-sm text-slate-900">{ticket.titulo}</p>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">Descrição Completa da Solicitação</span>
            <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">{ticket.descricao}</p>
          </div>
        </div>
      </div>

      {/* Dados da Execução */}
      <div className="mb-6">
        <div className="bg-[#17365d] text-white text-xs font-bold uppercase px-3 py-1.5 mb-2">
          Dados da Execução
        </div>
        <div className="border border-slate-300 p-3 rounded space-y-3 text-xs">
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Serviço Executado</span>
            {ticket.solucao && ticket.solucao.trim() ? (
              <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">{ticket.solucao}</p>
            ) : (
              <div className="space-y-5 pt-2">
                <div className="border-b border-slate-400" />
                <div className="border-b border-slate-400" />
                <div className="border-b border-slate-400" />
              </div>
            )}
          </div>

          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Materiais Utilizados</span>
            <div className="space-y-5 pt-2">
              <div className="border-b border-slate-400" />
              <div className="border-b border-slate-400" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2">
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Data de Execução</span>
              <span className="font-semibold text-slate-900">{isDone ? fmtDate(doneDate) : '____/____/________'}</span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Horário Inicial</span>
              <span className="font-semibold text-slate-900">____:____</span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Horário Final</span>
              <span className="font-semibold text-slate-900">{endHour}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Assinaturas */}
      <div className="grid grid-cols-2 gap-10 pt-10 pb-6 text-xs text-center">
        <div>
          <div className="border-t border-slate-800 pt-1.5 font-medium text-slate-700">
            Assinatura do responsável pela execução
          </div>
        </div>
        <div>
          <div className="border-t border-slate-800 pt-1.5 font-medium text-slate-700">
            Assinatura do responsável pelo setor solicitante
          </div>
        </div>
      </div>

      {/* Rodapé */}
      <div className="border-t border-slate-300 pt-2 text-[10px] text-slate-500 flex justify-between">
        <span>Emitido em {fmtDateTime(new Date().toISOString())} • SIC — Santa Casa de Pelotas</span>
        <span>Documento de uso interno</span>
      </div>
    </div>
  );
};
