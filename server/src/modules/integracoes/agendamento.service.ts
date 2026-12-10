/**
 * Integração Agendamento de Salas → SIC.
 *
 * O Agendamento envia sempre o estado completo e atual da reserva (com um número de revisão
 * crescente). O SIC reconcilia esse estado com a OS vinculada:
 *  - abre a OS na fila da T.I. quando o suporte é solicitado e ainda não existe OS ativa;
 *  - atualiza a OS (descrição, horário previsto, histórico, notificação) quando a reserva muda;
 *  - cancela a OS em aberto quando a reserva é cancelada/reprovada ou o suporte é retirado;
 *  - nunca cancela nem altera retroativamente uma OS concluída: apenas registra no histórico.
 *
 * Idempotência: chave única = sistema de origem + ID da reserva, bloqueio transacional por chave
 * (pg_advisory_xact_lock) e índice único parcial "uma OS ativa por reserva". Reenvios da mesma
 * revisão (ou de revisões antigas) não geram alterações nem chamados duplicados.
 *
 * Esta API só consulta e altera chamados ligados à tabela chamados_agendamento: chamados abertos
 * por outros meios nunca são alcançados por ela.
 */
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { getClient, query } from '../../config/database.js';
import { env } from '../../config/env.js';
import { generateProtocol } from '../../utils/protocol.js';
import { emitQueueUpdated, getSocketIO } from '../../config/socket.js';

export const ORIGEM_AGENDAMENTO = 'agendamento_salas';
export const ORIGEM_DESCRICAO = 'Sistema de Agendamento de Salas';
export const CATEGORIA_SLUG = 'suporte-reunioes';
export const USUARIO_INTEGRACAO_LOGIN = 'integracao.agendamento';
export const TITULO_OS = 'Suporte de T.I. para reunião agendada';

const STATUS_CONCLUIDOS = ['resolvido', 'concluido'];
const STATUS_RESERVA_ATIVOS = ['PENDENTE', 'APROVADA'];

export const STATUS_OS_DESCRICAO: Record<string, string> = {
  aberto: 'Aguardando atendimento',
  em_triagem: 'Em triagem',
  em_atendimento: 'Em atendimento',
  aguardando_usuario: 'Aguardando usuário',
  aguardando_terceiro: 'Aguardando terceiro',
  resolvido: 'Resolvido',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

const STATUS_RESERVA_DESCRICAO: Record<string, string> = {
  PENDENTE: 'Pendente de aprovação',
  APROVADA: 'Aprovada',
  REJEITADA: 'Reprovada',
  CANCELADA: 'Cancelada',
};

export class IntegracaoError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// --------------------------------------------------------------------------------------------
// Validação
// --------------------------------------------------------------------------------------------
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário deve estar no formato HH:MM');
const texto = (max: number) => z.string().trim().min(1).max(max);

export const reservaIdSchema = z.string().regex(/^\d{1,18}$/, 'Identificador da reserva inválido');

export const reservaSchema = z
  .object({
    revisao: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    suporte_solicitado: z.boolean(),
    suporte_descricao: z.string().trim().max(2000).nullable().optional(),
    responsavel: texto(200),
    setor: texto(200),
    sala: texto(200),
    data: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato AAAA-MM-DD')
      .refine((d) => {
        const dt = new Date(`${d}T12:00:00Z`);
        return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === d;
      }, 'Data inexistente'),
    hora_inicio: hhmm,
    hora_fim: hhmm,
    pauta: texto(5000),
    status_reserva: z.enum(['PENDENTE', 'APROVADA', 'REJEITADA', 'CANCELADA']),
    motivo: z.string().trim().max(1000).nullable().optional(),
    antecedencia_minutos: z.number().int().min(0).max(1440).optional(),
  })
  .refine((d) => d.hora_fim > d.hora_inicio, { message: 'O horário de término deve ser posterior ao início', path: ['hora_fim'] })
  .refine((d) => !d.suporte_solicitado || Boolean(d.suporte_descricao && d.suporte_descricao.trim()), {
    message: 'Descreva o suporte solicitado',
    path: ['suporte_descricao'],
  });

export type ReservaPayload = z.infer<typeof reservaSchema>;

// --------------------------------------------------------------------------------------------
// Formatação
// --------------------------------------------------------------------------------------------
function dataBR(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** 14:00 → "14h"; 14:30 → "14h30" */
function horaCurta(hhmmValue: string): string {
  const [h, m] = hhmmValue.split(':');
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

function horaDe(ts: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: env.INTEGRACAO_TIMEZONE, hour: '2-digit', minute: '2-digit' }).format(ts);
}

function dataDe(ts: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: env.INTEGRACAO_TIMEZONE, day: '2-digit', month: '2-digit', year: 'numeric' }).format(ts);
}

export function chaveOrigem(reservaId: string): string {
  return `${ORIGEM_AGENDAMENTO}:${reservaId}`;
}

interface Tempos {
  inicio: Date;
  fim: Date;
  previsto: Date;
  antecedencia: number;
}

function montarDescricao(reservaId: string, d: ReservaPayload, t: Tempos): string {
  const linhas: string[] = [];
  if (d.status_reserva === 'PENDENTE') {
    linhas.push('ATENÇÃO: a reunião ainda aguarda aprovação no Sistema de Agendamento de Salas.', '');
  }
  linhas.push(
    'Solicitação automática de suporte da T.I. para reunião agendada.',
    `Responsável: ${d.responsavel}`,
    `Setor: ${d.setor}`,
    `Sala: ${d.sala}`,
    `Data: ${dataBR(d.data)}`,
    `Horário de início: ${d.hora_inicio}`,
    `Horário de término: ${d.hora_fim}`,
    `Pauta: ${d.pauta}`,
    `Suporte solicitado: ${d.suporte_descricao || '—'}`,
    'A equipe de T.I. deverá realizar a preparação dos equipamentos antes do início da reunião.',
    '',
    'Dados da integração',
    `Identificador da reserva: ${chaveOrigem(reservaId)}`,
    `Status da reserva: ${STATUS_RESERVA_DESCRICAO[d.status_reserva]}`,
    `Origem: ${ORIGEM_DESCRICAO}`,
    `Horário previsto para realização do suporte: até ${horaDe(t.previsto)} de ${dataDe(t.previsto)} (${t.antecedencia} min antes do início)`
  );
  return linhas.join('\n');
}

// --------------------------------------------------------------------------------------------
// Apoio
// --------------------------------------------------------------------------------------------
interface Config {
  categoria_id: string;
  sla_horas: number;
  setor_responsavel_id: string | null;
  grupo_id: string;
  usuario_id: string;
}

async function carregarConfig(client: PoolClient): Promise<Config> {
  const cat = (
    await client.query(
      `SELECT c.id, c.sla_horas, c.setor_responsavel_id, c.grupo_atendimento_id
       FROM categorias c WHERE c.slug = $1 AND c.ativo = true`,
      [CATEGORIA_SLUG]
    )
  ).rows[0];
  if (!cat || !cat.grupo_atendimento_id) {
    throw new IntegracaoError(503, 'Categoria "Suporte a reuniões" não configurada no SIC (execute a migration da integração)');
  }
  const usr = (await client.query('SELECT id FROM usuarios WHERE login = $1', [USUARIO_INTEGRACAO_LOGIN])).rows[0];
  if (!usr) throw new IntegracaoError(503, 'Usuário de integração não configurado no SIC (execute a migration da integração)');
  return {
    categoria_id: cat.id,
    sla_horas: cat.sla_horas || 24,
    setor_responsavel_id: cat.setor_responsavel_id,
    grupo_id: cat.grupo_atendimento_id,
    usuario_id: usr.id,
  };
}

async function calcularTempos(client: PoolClient, d: ReservaPayload): Promise<Tempos> {
  const antecedencia = d.antecedencia_minutos ?? env.TI_SUPPORT_ADVANCE_MINUTES;
  const r = (
    await client.query(
      `SELECT ($1::date + $2::time) AT TIME ZONE $4 AS inicio,
              ($1::date + $3::time) AT TIME ZONE $4 AS fim,
              (($1::date + $2::time) AT TIME ZONE $4) - make_interval(mins => $5::int) AS previsto`,
      [d.data, d.hora_inicio, d.hora_fim, env.INTEGRACAO_TIMEZONE, antecedencia]
    )
  ).rows[0];
  return { inicio: new Date(r.inicio), fim: new Date(r.fim), previsto: new Date(r.previsto), antecedencia };
}

function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Associa o setor informado no Agendamento (texto livre) a um setor ativo do SIC, quando houver correspondência exata. */
async function localizarSetor(client: PoolClient, setor: string): Promise<string | null> {
  const alvo = normalizar(setor);
  if (!alvo) return null;
  const rows = (await client.query('SELECT id, nome, sigla FROM setores WHERE ativo = true')).rows;
  for (const s of rows) {
    const nome = normalizar(String(s.nome || ''));
    const semPrefixo = nome.replace(/^[a-z0-9]{1,6} /, '');
    if (nome === alvo || normalizar(String(s.sigla || '')) === alvo || (String(s.nome || '').includes(' - ') && semPrefixo === alvo)) {
      return s.id;
    }
  }
  return null;
}

async function notificar(
  client: PoolClient,
  p: { chamadoId: string; grupoId: string; tecnicoId?: string | null; equipe: boolean; titulo: string; mensagem: string; tipo: string }
) {
  await client.query(
    `INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
     SELECT DISTINCT u.id, $1::uuid, $2, $3, $4, '/technician/tickets/' || $1::text
     FROM usuarios u
     WHERE u.ativo = true
       AND (u.id = $5::uuid
            OR ($6::boolean AND u.id IN (SELECT ue.usuario_id FROM usuarios_equipes ue WHERE ue.equipe_id = $7 AND ue.ativo = true)))`,
    [p.chamadoId, p.titulo.slice(0, 150), p.mensagem, p.tipo, p.tecnicoId || null, p.equipe, p.grupoId]
  );
}

async function historico(client: PoolClient, chamadoId: string, usuarioId: string, acao: string, descricao: string, anterior?: string | null, novo?: string | null) {
  await client.query(
    `INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [chamadoId, usuarioId, acao, descricao, anterior ?? null, novo ?? null]
  );
}

interface LinkAtual {
  link_id: string;
  chamado_id: string;
  protocolo: string;
  chamado_status: string;
  tecnico_id: string | null;
  grupo_atendimento_id: string;
  revisao_origem: string;
  suporte_solicitado: boolean;
  responsavel: string;
  setor: string;
  sala: string;
  data_reuniao: string;
  hora_inicio: string;
  hora_fim: string;
  pauta: string;
  suporte_descricao: string;
  status_reserva: string;
}

async function linkAtivo(client: PoolClient | null, chave: string, travar: boolean): Promise<LinkAtual | undefined> {
  const sql = `
    SELECT ca.id AS link_id, ca.chamado_id, c.protocolo, c.status AS chamado_status, c.tecnico_id, c.grupo_atendimento_id,
           ca.revisao_origem, ca.suporte_solicitado, ca.responsavel, ca.setor, ca.sala,
           to_char(ca.data_reuniao, 'YYYY-MM-DD') AS data_reuniao, ca.hora_inicio, ca.hora_fim, ca.pauta,
           ca.suporte_descricao, ca.status_reserva
    FROM chamados_agendamento ca
    JOIN chamados c ON c.id = ca.chamado_id
    WHERE ca.chave_origem = $1 AND ca.ativo = true
    ${travar ? 'FOR UPDATE OF ca, c' : ''}`;
  const r = client ? await client.query(sql, [chave]) : await query(sql, [chave]);
  return r.rows[0];
}

const CAMPOS_COMPARADOS: { campo: keyof LinkAtual; label: string; valor: (d: ReservaPayload) => string; fmt?: (v: string) => string }[] = [
  { campo: 'data_reuniao', label: 'Data', valor: (d) => d.data, fmt: dataBR },
  { campo: 'hora_inicio', label: 'Horário de início', valor: (d) => d.hora_inicio },
  { campo: 'hora_fim', label: 'Horário de término', valor: (d) => d.hora_fim },
  { campo: 'sala', label: 'Sala', valor: (d) => d.sala },
  { campo: 'responsavel', label: 'Responsável', valor: (d) => d.responsavel },
  { campo: 'setor', label: 'Setor', valor: (d) => d.setor },
  { campo: 'pauta', label: 'Pauta', valor: (d) => d.pauta },
  { campo: 'suporte_descricao', label: 'Suporte solicitado', valor: (d) => d.suporte_descricao || '' },
  { campo: 'status_reserva', label: 'Status da reserva', valor: (d) => d.status_reserva, fmt: (v) => STATUS_RESERVA_DESCRICAO[v] || v },
];

function diferencas(atual: LinkAtual, d: ReservaPayload): string[] {
  const out: string[] = [];
  for (const c of CAMPOS_COMPARADOS) {
    const antes = String(atual[c.campo] ?? '');
    const depois = c.valor(d);
    if (antes !== depois) {
      const f = c.fmt || ((v: string) => v);
      out.push(`${c.label}: ${f(antes) || '—'} → ${f(depois) || '—'}`);
    }
  }
  return out;
}

async function gravarDadosLink(client: PoolClient, linkId: string, d: ReservaPayload, t: Tempos) {
  await client.query(
    `UPDATE chamados_agendamento
     SET responsavel = $2, setor = $3, sala = $4, data_reuniao = $5, hora_inicio = $6, hora_fim = $7,
         reuniao_inicio = $8, reuniao_fim = $9, pauta = $10, suporte_descricao = $11, suporte_solicitado = $12,
         status_reserva = $13, antecedencia_minutos = $14, suporte_previsto_para = $15, revisao_origem = $16, updated_at = now()
     WHERE id = $1`,
    [linkId, d.responsavel, d.setor, d.sala, d.data, d.hora_inicio, d.hora_fim, t.inicio, t.fim, d.pauta,
     d.suporte_descricao || '', d.suporte_solicitado, d.status_reserva, t.antecedencia, t.previsto, d.revisao]
  );
}

// --------------------------------------------------------------------------------------------
// Operações
// --------------------------------------------------------------------------------------------
async function criarOS(client: PoolClient, cfg: Config, reservaId: string, d: ReservaPayload, t: Tempos) {
  // Mesmas regras da abertura de chamados: protocolo sequencial, SLA da categoria,
  // grupo de atendimento definido pela categoria, status inicial "aberto", sem técnico atribuído.
  const protocolo = await generateProtocol();
  const prazoLimite = new Date();
  prazoLimite.setHours(prazoLimite.getHours() + cfg.sla_horas);
  const setorId = await localizarSetor(client, d.setor);
  const descricao = montarDescricao(reservaId, d, t);

  const chamado = (
    await client.query(
      `INSERT INTO chamados (protocolo, categoria_id, setor_solicitante_id, setor_atendimento_id, solicitante_id,
                             prioridade, status, titulo, descricao, vnc_ou_ip, prazo_limite, grupo_atendimento_id)
       VALUES ($1, $2, $3, $4, $5, 'media', 'aberto', $6, $7, NULL, $8, $9)
       RETURNING id, protocolo, status, tecnico_id, grupo_atendimento_id`,
      [protocolo, cfg.categoria_id, setorId, cfg.setor_responsavel_id, cfg.usuario_id, TITULO_OS, descricao, prazoLimite, cfg.grupo_id]
    )
  ).rows[0];

  await client.query(
    `INSERT INTO chamados_agendamento (chamado_id, origem_sistema, reserva_id, chave_origem, ativo, responsavel, setor, sala,
                                       data_reuniao, hora_inicio, hora_fim, reuniao_inicio, reuniao_fim, pauta, suporte_descricao,
                                       suporte_solicitado, status_reserva, antecedencia_minutos, suporte_previsto_para, revisao_origem)
     VALUES ($1, $2, $3, $4, true, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, true, $15, $16, $17, $18)`,
    [chamado.id, ORIGEM_AGENDAMENTO, reservaId, chaveOrigem(reservaId), d.responsavel, d.setor, d.sala, d.data, d.hora_inicio,
     d.hora_fim, t.inicio, t.fim, d.pauta, d.suporte_descricao || '', d.status_reserva, t.antecedencia, t.previsto, d.revisao]
  );

  await historico(
    client, chamado.id, cfg.usuario_id, 'abertura',
    `Chamado aberto automaticamente pelo ${ORIGEM_DESCRICAO} (reserva ${chaveOrigem(reservaId)}).` +
      (d.status_reserva === 'PENDENTE' ? ' A reunião ainda aguarda aprovação.' : ''),
    null, 'aberto'
  );
  await client.query(
    `INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
     VALUES ($1, $2, $3, 'texto', false, true)`,
    [chamado.id, cfg.usuario_id, descricao]
  );
  await notificar(client, {
    chamadoId: chamado.id,
    grupoId: cfg.grupo_id,
    equipe: true,
    titulo: 'Nova solicitação de suporte a reunião',
    mensagem: `Nova solicitação de suporte a reunião — ${d.setor} — ${dataBR(d.data)} às ${horaCurta(d.hora_inicio)}.` +
      (d.status_reserva === 'PENDENTE' ? ' (reunião aguardando aprovação)' : ''),
    tipo: 'suporte_reuniao',
  });
  return chamado;
}

export interface ResultadoSync {
  acao: string;
  mensagem: string;
  chamadoId: string | null;
  grupoId: string | null;
  tecnicoId: string | null;
}

export async function sincronizarReserva(reservaId: string, d: ReservaPayload, ip: string | null): Promise<ResultadoSync> {
  const chave = chaveOrigem(reservaId);
  const client = await getClient();
  let resultado: ResultadoSync | null = null;
  try {
    await client.query('BEGIN');
    // Serializa requisições simultâneas da mesma reserva (duplo clique, reenvios concorrentes)
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [chave]);
    const cfg = await carregarConfig(client);
    const atual = await linkAtivo(client, chave, true);
    const querSuporte = d.suporte_solicitado && STATUS_RESERVA_ATIVOS.includes(d.status_reserva);

    if (atual && d.revisao <= Number(atual.revisao_origem)) {
      resultado = {
        acao: d.revisao === Number(atual.revisao_origem) ? 'sem_alteracao' : 'ignorado_revisao_antiga',
        mensagem: 'Revisão já processada anteriormente; nenhuma alteração aplicada.',
        chamadoId: atual.chamado_id, grupoId: atual.grupo_atendimento_id, tecnicoId: atual.tecnico_id,
      };
    } else if (!atual || (querSuporte && (atual.chamado_status === 'cancelado' || (STATUS_CONCLUIDOS.includes(atual.chamado_status) && !atual.suporte_solicitado)))) {
      // Sem OS ativa, ou nova solicitação depois de uma OS cancelada / concluída com suporte retirado
      if (!querSuporte) {
        resultado = { acao: 'sem_os', mensagem: 'Suporte da T.I. não solicitado; nenhuma OS aberta.', chamadoId: null, grupoId: null, tecnicoId: null };
      } else {
        const t = await calcularTempos(client, d);
        if (atual) {
          await client.query('UPDATE chamados_agendamento SET ativo = false, updated_at = now() WHERE id = $1', [atual.link_id]);
          await historico(client, atual.chamado_id, cfg.usuario_id, 'registro_agendamento',
            'O suporte da T.I. foi solicitado novamente para esta reserva; uma nova OS foi aberta e esta permanece preservada para auditoria.');
        }
        const ch = await criarOS(client, cfg, reservaId, d, t);
        if (atual) {
          await historico(client, ch.id, cfg.usuario_id, 'registro_agendamento', `Nova solicitação para a mesma reserva. OS anterior: ${atual.protocolo}.`);
        }
        resultado = { acao: atual ? 'recriado' : 'criado', mensagem: `OS ${ch.protocolo} aberta na fila da T.I.`, chamadoId: ch.id, grupoId: ch.grupo_atendimento_id, tecnicoId: null };
      }
    } else {
      const t = await calcularTempos(client, d);
      const difs = diferencas(atual, d);
      const base = { chamadoId: atual.chamado_id, grupoId: atual.grupo_atendimento_id, tecnicoId: atual.tecnico_id };
      const quando = `${dataBR(d.data)} às ${horaCurta(d.hora_inicio)}`;

      if (atual.chamado_status === 'cancelado') {
        // OS já cancelada e o suporte continua não solicitado: apenas mantém os dados atualizados
        await gravarDadosLink(client, atual.link_id, d, t);
        resultado = { acao: 'sem_alteracao', mensagem: 'OS cancelada anteriormente; nenhuma ação necessária.', ...base };
      } else if (STATUS_CONCLUIDOS.includes(atual.chamado_status)) {
        // OS concluída: preserva o atendimento e o histórico; somente registra e avisa a T.I.
        await gravarDadosLink(client, atual.link_id, d, t);
        let texto: string;
        if (!querSuporte) {
          const motivo = d.status_reserva === 'CANCELADA' ? 'Reserva cancelada' : d.status_reserva === 'REJEITADA' ? 'Reserva reprovada' : 'Suporte da T.I. retirado da reserva';
          texto = `${motivo} após a conclusão do atendimento. O atendimento realizado foi preservado.` + (d.motivo ? ` Motivo: ${d.motivo}` : '');
        } else {
          texto = `Reserva alterada após a conclusão do atendimento. Avaliar a necessidade de novo atendimento. Alterações: ${difs.join('; ') || 'nenhuma alteração de dados'}`;
        }
        await historico(client, atual.chamado_id, cfg.usuario_id, 'registro_agendamento', texto);
        await notificar(client, {
          chamadoId: atual.chamado_id, grupoId: atual.grupo_atendimento_id, tecnicoId: atual.tecnico_id, equipe: true,
          titulo: 'Reserva alterada — OS de reunião concluída',
          mensagem: `${atual.protocolo} (${d.setor} — ${quando}): ${texto}`,
          tipo: 'suporte_reuniao',
        });
        resultado = { acao: 'registrado_historico', mensagem: 'OS já concluída: alteração registrada no histórico.', ...base };
      } else if (!querSuporte) {
        // Cancelamento da reserva, reprovação ou retirada do suporte: cancela a OS em aberto
        const motivoBase = d.status_reserva === 'CANCELADA' ? 'Reserva cancelada no Agendamento de Salas'
          : d.status_reserva === 'REJEITADA' ? 'Reserva reprovada no Agendamento de Salas'
          : 'Suporte da T.I. retirado da reserva no Agendamento de Salas';
        const motivo = motivoBase + (d.motivo ? `. Motivo: ${d.motivo}` : '');
        await client.query("UPDATE chamados SET status = 'cancelado', updated_at = NOW() WHERE id = $1", [atual.chamado_id]);
        await gravarDadosLink(client, atual.link_id, d, t);
        await historico(client, atual.chamado_id, cfg.usuario_id, 'mudanca_status', `Solicitação de suporte cancelada automaticamente. ${motivo}.`, atual.chamado_status, 'cancelado');
        await client.query(
          `INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
           VALUES ($1, $2, $3, 'status_mudanca', false, true)`,
          [atual.chamado_id, cfg.usuario_id, `Status do chamado atualizado para: CANCELADO (${motivo})`]
        );
        await notificar(client, {
          chamadoId: atual.chamado_id, grupoId: atual.grupo_atendimento_id, tecnicoId: atual.tecnico_id,
          equipe: !atual.tecnico_id, // sem técnico responsável, avisa a equipe que a OS saiu da fila
          titulo: 'Suporte a reunião cancelado',
          mensagem: `${atual.protocolo} (${d.setor} — ${quando}) foi cancelado. ${motivo}.`,
          tipo: 'suporte_reuniao',
        });
        resultado = { acao: 'cancelado', mensagem: `OS ${atual.protocolo} cancelada.`, ...base };
      } else {
        // Atualização da OS em aberto (sem abrir outra)
        const setorId = await localizarSetor(client, d.setor);
        await client.query(
          `UPDATE chamados SET descricao = $2, setor_solicitante_id = COALESCE($3, setor_solicitante_id), updated_at = NOW() WHERE id = $1`,
          [atual.chamado_id, montarDescricao(reservaId, d, t), setorId]
        );
        await gravarDadosLink(client, atual.link_id, d, t);
        if (difs.length) {
          const aprovada = atual.status_reserva === 'PENDENTE' && d.status_reserva === 'APROVADA';
          const remarcada = difs.some((x) => /^(Data|Horário)/.test(x));
          const texto = (aprovada ? 'Reunião aprovada no Agendamento de Salas. ' : 'Reserva atualizada no Agendamento de Salas. ') +
            `Alterações: ${difs.join('; ')}.` +
            (remarcada ? ` Novo horário previsto para o suporte: até ${horaDe(t.previsto)} de ${dataDe(t.previsto)}.` : '');
          await historico(client, atual.chamado_id, cfg.usuario_id, 'atualizacao_agendamento', texto);
          await notificar(client, {
            chamadoId: atual.chamado_id, grupoId: atual.grupo_atendimento_id, tecnicoId: atual.tecnico_id, equipe: true,
            titulo: aprovada ? 'Reunião aprovada — suporte a reunião' : 'Reserva alterada — suporte a reunião',
            mensagem: `${atual.protocolo} — ${d.setor} — ${quando}: ${difs.join('; ')}.`,
            tipo: 'suporte_reuniao',
          });
          resultado = { acao: 'atualizado', mensagem: `OS ${atual.protocolo} atualizada.`, ...base };
        } else {
          resultado = { acao: 'sem_alteracao', mensagem: 'Nenhuma alteração nos dados da reunião.', ...base };
        }
      }
    }

    await client.query(
      `INSERT INTO integracao_agendamento_logs (chave_origem, revisao_origem, acao, chamado_id, sucesso, mensagem, ip)
       VALUES ($1, $2, $3, $4, true, $5, $6)`,
      [chave, d.revisao, resultado.acao, resultado.chamadoId, resultado.mensagem, ip]
    );
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }

  if (resultado.chamadoId && !['sem_alteracao', 'ignorado_revisao_antiga', 'sem_os'].includes(resultado.acao)) {
    emitQueueUpdated(
      { action: resultado.acao === 'criado' || resultado.acao === 'recriado' ? 'novo_chamado' : 'chamado_atualizado', ticketId: resultado.chamadoId, grupo_id: resultado.grupoId, categoria_slug: CATEGORIA_SLUG },
      { grupoId: resultado.grupoId, userIds: [resultado.tecnicoId] }
    );
    const io = getSocketIO();
    if (io) io.to(`ticket_${resultado.chamadoId}`).emit('new_message', { chamado_id: resultado.chamadoId, tipo: 'status_mudanca', conteudo: resultado.mensagem, created_at: new Date().toISOString() });
  }
  return resultado;
}

export async function registrarFalha(chave: string | null, revisao: number | null, acao: string, mensagem: string, ip: string | null) {
  try {
    await query(
      `INSERT INTO integracao_agendamento_logs (chave_origem, revisao_origem, acao, sucesso, mensagem, ip) VALUES ($1, $2, $3, false, $4, $5)`,
      [chave, revisao, acao, mensagem.slice(0, 2000), ip]
    );
  } catch {
    // tabela pode não existir antes da migration; a falha já foi informada na resposta
  }
}

/** Situação atual da OS vinculada à reserva, para exibição no Agendamento de Salas. */
export async function situacaoReserva(reservaId: string) {
  const chave = chaveOrigem(reservaId);
  const r = (
    await query(
      `SELECT c.id, c.protocolo, c.status, c.updated_at, tec.nome AS tecnico_nome, ca.suporte_previsto_para, ca.suporte_solicitado, ca.revisao_origem
       FROM chamados_agendamento ca
       JOIN chamados c ON c.id = ca.chamado_id
       LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
       WHERE ca.chave_origem = $1 AND ca.ativo = true`,
      [chave]
    )
  ).rows[0];
  return r ? formatarChamado(r) : null;
}

export function formatarChamado(r: any) {
  return {
    id: r.id,
    protocolo: r.protocolo,
    status: r.status,
    status_descricao: STATUS_OS_DESCRICAO[r.status] || r.status,
    tecnico_nome: r.tecnico_nome || null,
    suporte_previsto_para: r.suporte_previsto_para,
    revisao: r.revisao_origem !== undefined ? Number(r.revisao_origem) : undefined,
    link: `/technician/tickets/${r.id}`,
  };
}
