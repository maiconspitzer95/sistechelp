export interface FormFieldOption {
  id: string;
  campo_id: string;
  nome: string;
  ordem: number;
  ativo: boolean;
  created_at: string;
  updated_at: string;
  campo_nome?: string;
  campo_rotulo?: string;
  categoria_slug?: string;
  categoria_nome?: string;
  total_chamados_vinculados?: number;
}

export interface User {
  id: string;
  nome: string;
  re: string;
  login: string;
  email: string | null;
  cargo?: string;
  perfil_codigo: 'master' | 'gestor' | 'tecnico' | 'desenvolvedor' | 'colaborador';
  perfil_nome: string;
  permissoes: string[];
  setor_id: string | null;
  setor_nome: string | null;
  setor_sigla: string | null;
  pode_atender: boolean;
  ativo?: boolean;
  trocar_senha?: boolean;
}

export interface Sector {
  id: string;
  nome: string;
  sigla: string;
  eh_setor_atendimento: boolean;
  ativo: boolean;
}

export interface FormField {
  id: string;
  nome_campo: string;
  rotulo: string;
  tipo_campo: 'text' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'file';
  obrigatorio: boolean;
  placeholder?: string;
  opcoes?: string[];
  ordem: number;
  largura?: string;
}

export interface Category {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  icone: string;
  sla_horas: number;
  ordem: number;
  ativo: boolean;
  setor_nome?: string;
  grupo_atendimento_id?: string;
  grupo_atendimento_nome?: string;
  formulario?: {
    id: string;
    nome: string;
    campos: FormField[];
  };
}

export type TicketStatus =
  | 'aberto'
  | 'em_triagem'
  | 'em_atendimento'
  | 'aguardando_usuario'
  | 'aguardando_terceiro'
  | 'resolvido'
  | 'concluido'
  | 'cancelado';

export type TicketPriority = 'baixa' | 'media' | 'alta' | 'urgente';

export interface Ticket {
  id: string;
  protocolo: string;
  categoria_id: string;
  categoria_nome: string;
  categoria_slug: string;
  categoria_icone: string;
  setor_solicitante_id?: string;
  setor_solicitante_nome?: string;
  setor_solicitante_sigla?: string;
  solicitante_id: string;
  solicitante_nome: string;
  solicitante_re: string;
  solicitante_email?: string;
  solicitante_cargo?: string;
  tecnico_id?: string | null;
  tecnico_nome?: string | null;
  grupo_atendimento_id?: string;
  grupo_atendimento_nome?: string;
  grupo_atendimento_slug?: string;
  prioridade: TicketPriority;
  status: TicketStatus;
  titulo: string;
  descricao: string;
  vnc_ou_ip?: string;
  area_manutencao?: string | null;
  solucao?: string;
  data_resolucao?: string;
  data_conclusao?: string;
  prazo_limite?: string;
  created_at: string;
  updated_at: string;
  total_mensagens?: number;
  mensagens_nao_lidas?: number;
  ultima_mensagem_em?: string;
  tipo_participacao?: string;
  destaque_tecnico?: boolean;
  reaberturas_count?: number;
  ultima_reabertura_em?: string;
  ultimo_reaberto_por_nome?: string;
  concluido_por_nome?: string;
  data_primeira_atribuicao?: string;
  sla?: {
    tempo_fila_seg: number;
    tempo_tecnico_seg: number;
    tempo_aguardando_solicitante_seg: number;
    tempo_total_ativo_seg: number;
    tempo_ate_primeira_atribuicao_seg: number | null;
    reaberturas_count: number;
    historico_sla_incompleto: boolean;
    intervalo_ativo: {
      tipo: 'fila' | 'tecnico' | 'aguardando_solicitante';
      inicio: string;
      tecnico_id: string | null;
      ciclo: number;
    } | null;
    server_now: string;
  };
  reaberturas?: Array<{
    id: string;
    ciclo: number;
    usuario_id: string;
    usuario_nome: string;
    justificativa: string;
    tecnico_anterior_nome?: string | null;
    tecnico_atribuido_nome?: string | null;
    status_anterior: string;
    status_novo: string;
    created_at: string;
  }>;
  tecnico_atual_nome?: string;
  motivo_transferencia?: string;
  transferido_em?: string;
  formulario_dados?: Record<string, any>;
  colaboradores_acesso?: Array<{
    nome: string;
    re: string;
    setor: string;
    cargo?: string;
  }>;
  historico?: TicketHistoryEvent[];
  anexos?: TicketAttachment[];
  // Suporte a reuniões (integração com o Sistema de Agendamento de Salas)
  reuniao_suporte_previsto_para?: string | null;
  reuniao_inicio?: string | null;
  reuniao_fim?: string | null;
  reuniao_sala?: string | null;
  reuniao_setor?: string | null;
  reuniao_responsavel?: string | null;
  reuniao_pauta?: string | null;
  reuniao_suporte_descricao?: string | null;
  reuniao_status_reserva?: string | null;
  reuniao_chave_origem?: string | null;
  reuniao_antecedencia_minutos?: number | null;
  reuniao_suporte_solicitado?: boolean | null;
  avaliacao?: {
    nota: number;
    comentario?: string;
  };
}

export interface TicketAttachment {
  id: string;
  chamado_id: string;
  mensagem_id?: string | null;
  nome_original: string;
  nome_arquivo: string;
  caminho?: string;
  mime_type: string;
  tamanho_bytes: number;
  enviado_por_id?: string;
  enviado_por_nome?: string;
  created_at: string;
}

export interface TicketHistoryEvent {
  id: string;
  usuario_nome?: string;
  acao: string;
  descricao: string;
  status_anterior?: string;
  status_novo?: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  chamado_id: string;
  autor_id: string;
  autor_nome: string;
  autor_cargo?: string;
  autor_perfil_codigo: string;
  autor_perfil_nome: string;
  conteudo: string;
  tipo: 'texto' | 'sistema' | 'status_mudanca' | 'solicitacao_info';
  eh_nota_interna: boolean;
  lida: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  chamado_id?: string;
  titulo: string;
  mensagem: string;
  tipo: string;
  lida: boolean;
  link?: string;
  created_at: string;
}

export interface KnowledgeArticle {
  id: string;
  titulo: string;
  conteudo: string;
  resumo?: string;
  tags?: string[];
  visualizacoes: number;
  util_sim: number;
  util_nao: number;
  created_at: string;
  categoria_nome?: string;
}

export interface GroupMember {
  relacao_id: string;
  papel: 'atendente' | 'gestor';
  ativo: boolean;
  vinculado_em: string;
  usuario_id: string;
  nome: string;
  login: string;
  re: string;
  email: string | null;
  cargo?: string;
  pode_atender: boolean;
  perfil_codigo: string;
  perfil_nome: string;
  chamados_em_andamento?: number;
}

export interface Group {
  id: string;
  nome: string;
  slug: string;
  descricao?: string;
  ativo: boolean;
  created_at: string;
  setor_id?: string;
  setor_nome?: string;
  setor_sigla?: string;
  gestor_id?: string;
  gestor_nome?: string;
  gestor_login?: string;
  total_integrantes?: number;
  total_chamados?: number;
  chamados_abertos?: number;
  categorias?: Category[];
  integrantes?: GroupMember[];
  estatisticas?: {
    total: number;
    abertos: number;
    em_triagem: number;
    em_atendimento: number;
    aguardando_usuario: number;
    resolvidos: number;
    concluidos: number;
  };
}

export interface RamalItem {
  id: string;
  setor: string;
  descricao?: string | null;
  ramal: string;
  observacoes?: string | null;
  pagina_origem: number;
  ativo: boolean;
  created_at: string;
  updated_at: string;
}

export interface RamaisStats {
  total_geral: number;
  total_ativos: number;
  total_inativos: number;
  ultima_atualizacao: string | null;
}

export interface RamaisDiffPreview {
  filename: string;
  filesize: number;
  total_pdf: number;
  total_banco_atual: number;
  resumo: {
    novos: number;
    alterados: number;
    removidos: number;
    inalterados: number;
  };
  diff: {
    novos: Array<{ setor: string; ramal: string; pagina: number }>;
    alterados: Array<{ id: string; setor: string; ramal_anterior: string; ramal_novo: string; pagina: number }>;
    removidos: Array<{ id: string; setor: string; ramal: string; ativo: boolean }>;
    inalterados: Array<{ id: string; setor: string; ramal: string }>;
  };
  extracted: Array<{ setor: string; ramal: string; pagina: number }>;
}
