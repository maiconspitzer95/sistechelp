-- =============================================================================
-- SIC — Integração com o Sistema de Agendamento de Salas (migration incremental)
-- Idempotente: pode ser executada várias vezes; só cria o que ainda não existe.
-- Não altera nem remove chamados, usuários, setores, categorias ou permissões existentes.
-- Aplicar por meio de: npm run agendamento:migrate (gera backup antes).
-- =============================================================================

CREATE TABLE IF NOT EXISTS sic_migracoes (
  nome text PRIMARY KEY,
  aplicada_em timestamptz NOT NULL DEFAULT now()
);

-- Categorias de uso interno: atendidas normalmente pela fila, mas sem botão de abertura
-- para colaboradores e recusadas na abertura manual de chamados.
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS uso_interno boolean NOT NULL DEFAULT false;

-- Categoria "Suporte a reuniões", vinculada à equipe de T.I. (slug 'ti').
INSERT INTO categorias (nome, slug, descricao, icone, setor_responsavel_id, grupo_atendimento_id, sla_horas, ativo, ordem, uso_interno)
SELECT 'Suporte a reuniões', 'suporte-reunioes',
       'Preparação de equipamentos para reuniões agendadas no Sistema de Agendamento de Salas (aberta automaticamente pela integração).',
       'CalendarClock', e.setor_id, e.id, 24, true, 99, true
FROM equipes_atendimento e
WHERE e.slug = 'ti'
ON CONFLICT (slug) DO NOTHING;

-- Usuário técnico que figura como solicitante das OS abertas pela integração.
-- Fica inativo e com senha inutilizável: não consegue autenticar no SIC.
INSERT INTO usuarios (nome, re, login, email, senha_hash, perfil_id, setor_id, ativo, pode_atender, trocar_senha, cargo)
SELECT 'Agendamento de Salas (integração)', 'INT-AGENDAMENTO', 'integracao.agendamento', NULL,
       '!integracao-sem-login!', p.id, e.setor_id, false, false, false, 'Integração automática'
FROM perfis p
LEFT JOIN equipes_atendimento e ON e.slug = 'ti'
WHERE p.codigo = 'colaborador'
ON CONFLICT (login) DO NOTHING;

-- Vínculo entre a reserva do Agendamento de Salas e a OS do SIC.
-- Guarda os dados do agendamento e o horário limite previsto para o suporte
-- (independente do prazo de SLA do chamado, que continua em chamados.prazo_limite).
CREATE TABLE IF NOT EXISTS chamados_agendamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chamado_id uuid NOT NULL UNIQUE REFERENCES chamados(id) ON DELETE RESTRICT,
  origem_sistema varchar(50) NOT NULL DEFAULT 'agendamento_salas',
  reserva_id varchar(50) NOT NULL,
  chave_origem varchar(120) NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  responsavel varchar(200) NOT NULL,
  setor varchar(200) NOT NULL,
  sala varchar(200) NOT NULL,
  data_reuniao date NOT NULL,
  hora_inicio varchar(5) NOT NULL,
  hora_fim varchar(5) NOT NULL,
  reuniao_inicio timestamptz NOT NULL,
  reuniao_fim timestamptz NOT NULL,
  pauta text NOT NULL,
  suporte_descricao text NOT NULL,
  suporte_solicitado boolean NOT NULL DEFAULT true,
  status_reserva varchar(20) NOT NULL,
  antecedencia_minutos integer NOT NULL DEFAULT 15,
  suporte_previsto_para timestamptz NOT NULL,
  revisao_origem bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- No máximo uma OS ativa por reserva (chave = sistema de origem + ID da reserva).
CREATE UNIQUE INDEX IF NOT EXISTS ux_chamados_agendamento_chave_ativa ON chamados_agendamento (chave_origem) WHERE ativo;
CREATE INDEX IF NOT EXISTS ix_chamados_agendamento_chave ON chamados_agendamento (chave_origem);
CREATE INDEX IF NOT EXISTS ix_chamados_agendamento_previsto ON chamados_agendamento (suporte_previsto_para);

-- Registro das chamadas recebidas pela API de integração (auditoria técnica).
CREATE TABLE IF NOT EXISTS integracao_agendamento_logs (
  id bigserial PRIMARY KEY,
  chave_origem varchar(120),
  revisao_origem bigint,
  acao varchar(50) NOT NULL,
  chamado_id uuid,
  sucesso boolean NOT NULL,
  mensagem text,
  ip varchar(100),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_integracao_agendamento_logs_chave ON integracao_agendamento_logs (chave_origem, created_at DESC);

INSERT INTO sic_migracoes (nome) VALUES ('integracao_agendamento_v1') ON CONFLICT DO NOTHING;
