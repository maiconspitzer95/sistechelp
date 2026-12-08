-- Migration SLA v1: Reformulação de SLA, conclusão definitiva e reabertura de chamados
-- Idempotente e segura para execução em produção

ALTER TABLE chamados
  ADD COLUMN IF NOT EXISTS data_primeira_atribuicao TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS tempo_ate_primeira_atribuicao_seg INTEGER,
  ADD COLUMN IF NOT EXISTS tempo_fila_seg INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tempo_tecnico_seg INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tempo_aguardando_solicitante_seg INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tempo_total_ativo_seg INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS concluido_por_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reaberturas_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ultima_reabertura_em TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS ultimo_reaberto_por_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS historico_sla_incompleto BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS destaque_tecnico BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ultima_resposta_solicitante_em TIMESTAMP WITH TIME ZONE;

ALTER TABLE historico_chamados
  ADD COLUMN IF NOT EXISTS justificativa TEXT;

CREATE TABLE IF NOT EXISTS chamados_intervalos_tempo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chamado_id UUID NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
  tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('fila', 'tecnico', 'aguardando_solicitante')),
  tecnico_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  ciclo INTEGER NOT NULL DEFAULT 1,
  inicio TIMESTAMP WITH TIME ZONE NOT NULL,
  fim TIMESTAMP WITH TIME ZONE,
  duracao_seg INTEGER,
  motivo_encerramento VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_intervalo_fim_valido CHECK (fim IS NULL OR fim >= inicio),
  CONSTRAINT chk_intervalo_duracao_valida CHECK (duracao_seg IS NULL OR duracao_seg >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_chamados_intervalo_ativo
  ON chamados_intervalos_tempo(chamado_id)
  WHERE fim IS NULL;

CREATE INDEX IF NOT EXISTS idx_intervalos_chamado
  ON chamados_intervalos_tempo(chamado_id);

CREATE INDEX IF NOT EXISTS idx_intervalos_tipo
  ON chamados_intervalos_tempo(tipo);

CREATE INDEX IF NOT EXISTS idx_intervalos_tecnico
  ON chamados_intervalos_tempo(tecnico_id);

CREATE TABLE IF NOT EXISTS chamados_reaberturas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chamado_id UUID NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
  ciclo INTEGER NOT NULL,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  justificativa TEXT NOT NULL,
  tecnico_anterior_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  tecnico_atribuido_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  status_anterior VARCHAR(30) NOT NULL,
  status_novo VARCHAR(30) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reaberturas_chamado
  ON chamados_reaberturas(chamado_id);
