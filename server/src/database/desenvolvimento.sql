-- =============================================================================
-- SIC — Módulo Gestão de Desenvolvimento (migration incremental e idempotente)
-- Pode ser executada várias vezes: somente cria o que ainda não existe.
-- Não altera nem remove dados de chamados, usuários, setores ou estoque.
-- Aplicar por meio de: npm run dev:migrate (gera backup antes).
-- =============================================================================

CREATE TABLE IF NOT EXISTS sic_migracoes (
  nome text PRIMARY KEY,
  aplicada_em timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE IF NOT EXISTS seq_dev_protocolo START 1;

-- Opções configuráveis (tipos, origens, complexidades, tipos de atividade)
CREATE TABLE IF NOT EXISTS dev_opcoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grupo text NOT NULL CHECK (grupo IN ('tipo_projeto','origem','complexidade','tipo_atividade')),
  codigo text NOT NULL CHECK (codigo ~ '^[a-z0-9_]{2,40}$'),
  nome text NOT NULL CHECK (length(trim(nome)) BETWEEN 1 AND 120),
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (grupo, codigo)
);

-- Permissões por usuário, perfil, setor ou grupo de atendimento
CREATE TABLE IF NOT EXISTS dev_permissoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permissao text NOT NULL CHECK (permissao IN ('visualizar','cadastrar','assumir','gerenciar','participar','ver_equipe','atribuir','aprovar','priorizar','catalogo','indicadores','exportar','configurar')),
  usuario_id uuid REFERENCES usuarios(id) ON DELETE CASCADE,
  perfil_id uuid REFERENCES perfis(id) ON DELETE CASCADE,
  setor_id uuid REFERENCES setores(id) ON DELETE CASCADE,
  grupo_id uuid REFERENCES equipes_atendimento(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(usuario_id, perfil_id, setor_id, grupo_id) = 1)
);
CREATE UNIQUE INDEX IF NOT EXISTS dev_perm_usuario ON dev_permissoes(usuario_id, permissao) WHERE usuario_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS dev_perm_perfil ON dev_permissoes(perfil_id, permissao) WHERE perfil_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS dev_perm_setor ON dev_permissoes(setor_id, permissao) WHERE setor_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS dev_perm_grupo ON dev_permissoes(grupo_id, permissao) WHERE grupo_id IS NOT NULL;

-- Equipe de desenvolvimento (profissionais exibidos em Projetos da Equipe)
CREATE TABLE IF NOT EXISTS dev_equipe (
  usuario_id uuid PRIMARY KEY REFERENCES usuarios(id) ON DELETE RESTRICT,
  funcao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Catálogo de sistemas
CREATE TABLE IF NOT EXISTS dev_sistemas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL CHECK (length(trim(nome)) BETWEEN 1 AND 150),
  sigla text,
  descricao text,
  finalidade text,
  responsavel_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  endereco_acesso text,
  repositorio_git text,
  tecnologias text,
  versao_atual text,
  data_implantacao date,
  documentacao text,
  icone_anexo_id uuid,
  situacao text NOT NULL DEFAULT 'em_planejamento' CHECK (situacao IN ('em_planejamento','em_desenvolvimento','em_homologacao','em_producao','em_manutencao','descontinuado')),
  versao integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Credenciais não são aceitas no endereço do repositório (ex.: https://usuario:senha@host)
  CHECK (repositorio_git IS NULL OR repositorio_git !~ '://[^/@]+@')
);
CREATE UNIQUE INDEX IF NOT EXISTS dev_sistemas_nome ON dev_sistemas(lower(trim(nome)));
CREATE TABLE IF NOT EXISTS dev_sistema_setores (
  sistema_id uuid NOT NULL REFERENCES dev_sistemas(id) ON DELETE CASCADE,
  setor_id uuid NOT NULL REFERENCES setores(id) ON DELETE RESTRICT,
  PRIMARY KEY (sistema_id, setor_id)
);
CREATE TABLE IF NOT EXISTS dev_sistema_participantes (
  sistema_id uuid NOT NULL REFERENCES dev_sistemas(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  PRIMARY KEY (sistema_id, usuario_id)
);
CREATE TABLE IF NOT EXISTS dev_sistema_versoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sistema_id uuid NOT NULL REFERENCES dev_sistemas(id) ON DELETE RESTRICT,
  versao text NOT NULL,
  data date NOT NULL,
  descricao text,
  projeto_id uuid,
  entrega_id uuid,
  usuario_id uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_sistema_versoes_sis ON dev_sistema_versoes(sistema_id);

-- Projetos
CREATE TABLE IF NOT EXISTS dev_projetos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text NOT NULL UNIQUE CHECK (protocolo ~ '^DEV-[0-9]{6,}$'),
  titulo text NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 255),
  descricao text,
  objetivo text,
  beneficios text,
  processo_atual text,
  problemas text,
  funcionalidades text,
  origem text NOT NULL,
  tipo text NOT NULL,
  complexidade text,
  setor_solicitante_id uuid REFERENCES setores(id) ON DELETE RESTRICT,
  solicitante_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  sistema_id uuid REFERENCES dev_sistemas(id) ON DELETE RESTRICT,
  responsavel_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  etapa text NOT NULL DEFAULT 'solicitacao_recebida' CHECK (etapa IN ('solicitacao_recebida','analise_inicial','levantamento_requisitos','analise_viabilidade','aguardando_aprovacao','backlog','em_desenvolvimento','testes_homologacao','implantacao','entregue')),
  situacao text NOT NULL DEFAULT 'ativo' CHECK (situacao IN ('ativo','aguardando_informacoes','suspenso','reprovado','cancelado')),
  prioridade text NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa','media','alta','critica')),
  prioridade_pontuacao numeric(5,2),
  prioridade_manual boolean NOT NULL DEFAULT false,
  data_inicio_real date,
  previsao_entrega date,
  data_conclusao_real date,
  inicio_desenvolvimento_em timestamptz,
  aprovado_em timestamptz,
  aprovado_por uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  observacoes_internas text,
  estimativa_horas numeric(8,2) CHECK (estimativa_horas IS NULL OR estimativa_horas >= 0),
  backlog_ordem integer,
  progresso numeric(5,2) NOT NULL DEFAULT 0,
  canal text NOT NULL DEFAULT 'interno' CHECK (canal IN ('portal','interno','migracao')),
  cadastro_historico boolean NOT NULL DEFAULT false,
  revisao_pendente boolean NOT NULL DEFAULT false,
  revisao_motivo text,
  chamado_id uuid UNIQUE REFERENCES chamados(id) ON DELETE RESTRICT,
  chamado_status_original text,
  versao integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (data_conclusao_real IS NULL OR data_inicio_real IS NULL OR data_conclusao_real >= data_inicio_real)
);
CREATE INDEX IF NOT EXISTS dev_projetos_etapa ON dev_projetos(etapa, situacao);
CREATE INDEX IF NOT EXISTS dev_projetos_resp ON dev_projetos(responsavel_id);
CREATE INDEX IF NOT EXISTS dev_projetos_setor ON dev_projetos(setor_solicitante_id);
CREATE INDEX IF NOT EXISTS dev_projetos_sistema ON dev_projetos(sistema_id);
CREATE INDEX IF NOT EXISTS dev_projetos_solic ON dev_projetos(solicitante_id);
CREATE INDEX IF NOT EXISTS dev_projetos_created ON dev_projetos(created_at);

CREATE TABLE IF NOT EXISTS dev_projeto_setores (
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  setor_id uuid NOT NULL REFERENCES setores(id) ON DELETE RESTRICT,
  PRIMARY KEY (projeto_id, setor_id)
);

-- Equipe do projeto (histórico preservado: remoções apenas inativam)
CREATE TABLE IF NOT EXISTS dev_projeto_equipe (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  papel text NOT NULL CHECK (papel IN ('desenvolvedor','homologacao','representante')),
  ativo boolean NOT NULL DEFAULT true,
  adicionado_por uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  removido_por uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  removido_em timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS dev_equipe_ativa ON dev_projeto_equipe(projeto_id, usuario_id, papel) WHERE ativo;
CREATE INDEX IF NOT EXISTS dev_projeto_equipe_usuario ON dev_projeto_equipe(usuario_id) WHERE ativo;

-- Timeline / auditoria do projeto
CREATE TABLE IF NOT EXISTS dev_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  usuario_id uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  tipo text NOT NULL,
  descricao text NOT NULL,
  etapa_anterior text,
  etapa_nova text,
  situacao_anterior text,
  situacao_nova text,
  justificativa text,
  dados jsonb,
  origem_chamado_historico_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_historico_proj ON dev_historico(projeto_id, created_at);

-- Intervalos de tempo (permitem reconstruir e auditar os indicadores)
CREATE TABLE IF NOT EXISTS dev_intervalos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  tipo text NOT NULL CHECK (tipo IN ('etapa','situacao','sem_responsavel')),
  fase text NOT NULL,
  inicio timestamptz NOT NULL,
  fim timestamptz,
  CHECK (fim IS NULL OR fim >= inicio)
);
CREATE UNIQUE INDEX IF NOT EXISTS dev_intervalo_aberto ON dev_intervalos(projeto_id, tipo) WHERE fim IS NULL;
CREATE INDEX IF NOT EXISTS dev_intervalos_proj ON dev_intervalos(projeto_id);

-- Requisitos
CREATE TABLE IF NOT EXISTS dev_requisitos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  codigo text NOT NULL,
  titulo text NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 255),
  descricao text,
  prioridade text NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa','media','alta','critica')),
  responsavel_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'em_levantamento' CHECK (status IN ('em_levantamento','em_analise','validado','em_desenvolvimento','implementado','reprovado')),
  criterios_aceitacao text,
  observacoes text,
  created_by uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (projeto_id, codigo)
);

-- Tarefas, checklists e dependências
CREATE TABLE IF NOT EXISTS dev_tarefas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  titulo text NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 255),
  descricao text,
  responsavel_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  prioridade text NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa','media','alta','critica')),
  data_inicio date,
  prazo date,
  peso integer NOT NULL DEFAULT 1 CHECK (peso BETWEEN 1 AND 100),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','em_andamento','bloqueada','em_revisao','concluida')),
  observacoes text,
  concluida_em timestamptz,
  ativo boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (prazo IS NULL OR data_inicio IS NULL OR prazo >= data_inicio)
);
CREATE INDEX IF NOT EXISTS dev_tarefas_proj ON dev_tarefas(projeto_id);
CREATE INDEX IF NOT EXISTS dev_tarefas_resp ON dev_tarefas(responsavel_id);
CREATE TABLE IF NOT EXISTS dev_tarefa_dependencias (
  tarefa_id uuid NOT NULL REFERENCES dev_tarefas(id) ON DELETE CASCADE,
  depende_de_id uuid NOT NULL REFERENCES dev_tarefas(id) ON DELETE CASCADE,
  PRIMARY KEY (tarefa_id, depende_de_id),
  CHECK (tarefa_id <> depende_de_id)
);
CREATE TABLE IF NOT EXISTS dev_tarefa_checklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tarefa_id uuid NOT NULL REFERENCES dev_tarefas(id) ON DELETE CASCADE,
  texto text NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 500),
  concluido boolean NOT NULL DEFAULT false,
  ordem integer NOT NULL DEFAULT 0
);

-- Reuniões
CREATE TABLE IF NOT EXISTS dev_reunioes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  titulo text NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 255),
  data date NOT NULL,
  hora time,
  local text,
  pauta text,
  ata text,
  decisoes text,
  situacao text NOT NULL DEFAULT 'agendada' CHECK (situacao IN ('agendada','realizada','cancelada')),
  proxima_reuniao timestamptz,
  motivo_cancelamento text,
  created_by uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_reunioes_data ON dev_reunioes(data);
CREATE INDEX IF NOT EXISTS dev_reunioes_proj ON dev_reunioes(projeto_id);
CREATE TABLE IF NOT EXISTS dev_reuniao_participantes (
  reuniao_id uuid NOT NULL REFERENCES dev_reunioes(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  PRIMARY KEY (reuniao_id, usuario_id)
);
CREATE TABLE IF NOT EXISTS dev_reuniao_pendencias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reuniao_id uuid NOT NULL REFERENCES dev_reunioes(id) ON DELETE CASCADE,
  descricao text NOT NULL CHECK (length(trim(descricao)) BETWEEN 1 AND 1000),
  responsavel_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  prazo date,
  tarefa_id uuid UNIQUE REFERENCES dev_tarefas(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Comunicação (pública com o solicitante ou interna da equipe)
CREATE TABLE IF NOT EXISTS dev_mensagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  autor_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  conteudo text NOT NULL CHECK (length(trim(conteudo)) BETWEEN 1 AND 10000),
  interna boolean NOT NULL DEFAULT false,
  origem_mensagem_chamado_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_mensagens_proj ON dev_mensagens(projeto_id, created_at);

-- Entregas / versões
CREATE TABLE IF NOT EXISTS dev_entregas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  versao text NOT NULL CHECK (length(trim(versao)) BETWEEN 1 AND 50),
  data date NOT NULL,
  tipo text NOT NULL DEFAULT 'parcial' CHECK (tipo IN ('parcial','final')),
  descricao text NOT NULL,
  funcionalidades text,
  responsavel_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
  observacoes text,
  documentacao text,
  resultado_homologacao text NOT NULL DEFAULT 'pendente' CHECK (resultado_homologacao IN ('pendente','aprovada','aprovada_ressalvas','reprovada','nao_aplicavel')),
  created_by uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (projeto_id, versao)
);

-- Anexos (arquivos em uploads/dev, acesso somente pela API)
CREATE TABLE IF NOT EXISTS dev_anexos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  sistema_id uuid REFERENCES dev_sistemas(id) ON DELETE RESTRICT,
  entidade text NOT NULL DEFAULT 'projeto' CHECK (entidade IN ('projeto','requisito','reuniao','entrega','sistema','solicitacao','chamado')),
  entidade_id uuid,
  categoria text NOT NULL DEFAULT 'outros',
  descricao text,
  nome_original text NOT NULL,
  caminho text NOT NULL,
  mime_type text,
  tamanho_bytes bigint,
  interno boolean NOT NULL DEFAULT true,
  origem_anexo_chamado_id uuid UNIQUE,
  enviado_por_id uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(projeto_id, sistema_id) >= 1)
);
CREATE INDEX IF NOT EXISTS dev_anexos_proj ON dev_anexos(projeto_id);
CREATE INDEX IF NOT EXISTS dev_anexos_sis ON dev_anexos(sistema_id);

-- Avaliação de prioridade (histórico)
CREATE TABLE IF NOT EXISTS dev_avaliacoes_prioridade (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  notas jsonb NOT NULL,
  criterios jsonb NOT NULL,
  pontuacao numeric(5,2) NOT NULL CHECK (pontuacao BETWEEN 0 AND 100),
  classificacao text NOT NULL,
  usuario_id uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_aval_proj ON dev_avaliacoes_prioridade(projeto_id, created_at);

-- Horas efetivamente trabalhadas (independentes do tempo em etapa)
CREATE TABLE IF NOT EXISTS dev_horas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  projeto_id uuid NOT NULL REFERENCES dev_projetos(id) ON DELETE RESTRICT,
  tarefa_id uuid REFERENCES dev_tarefas(id) ON DELETE SET NULL,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  data date NOT NULL,
  minutos integer NOT NULL CHECK (minutos BETWEEN 1 AND 1440),
  tipo_atividade text NOT NULL,
  descricao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_horas_proj ON dev_horas(projeto_id);
CREATE INDEX IF NOT EXISTS dev_horas_usuario ON dev_horas(usuario_id, data);

-- Controle de notificações automáticas de prazo (evita duplicidade)
CREATE TABLE IF NOT EXISTS dev_notificacoes_enviadas (
  chave text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Função de autorização (usada pelo backend e pelas consultas de elegíveis)
-- Master: tudo. Gestor de T.I.: tudo exceto configurar. Demais: concessões.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION dev_tem_permissao(p_usuario uuid, p_permissao text) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM usuarios u JOIN perfis pf ON pf.id = u.perfil_id
    WHERE u.id = p_usuario AND u.ativo AND (
      pf.codigo = 'master'
      OR (p_permissao <> 'configurar' AND pf.codigo = 'gestor' AND EXISTS (
            SELECT 1 FROM equipes_atendimento e
            WHERE e.slug = 'ti' AND e.ativo AND (
              e.gestor_id = u.id OR e.setor_id = u.setor_id OR EXISTS (
                SELECT 1 FROM usuarios_equipes ue WHERE ue.equipe_id = e.id AND ue.usuario_id = u.id AND ue.ativo))))
      OR EXISTS (
        SELECT 1 FROM dev_permissoes dp
        WHERE dp.permissao = p_permissao AND (
          dp.usuario_id = u.id OR dp.perfil_id = u.perfil_id OR (dp.setor_id IS NOT NULL AND dp.setor_id = u.setor_id)
          OR EXISTS (SELECT 1 FROM equipes_atendimento e WHERE e.id = dp.grupo_id AND e.ativo AND (
                e.gestor_id = u.id OR EXISTS (SELECT 1 FROM usuarios_equipes ue WHERE ue.equipe_id = e.id AND ue.usuario_id = u.id AND ue.ativo)))))
    )
  );
$$;

-- -----------------------------------------------------------------------------
-- Dados de configuração iniciais (não são dados fictícios de produção)
-- -----------------------------------------------------------------------------
INSERT INTO dev_opcoes (grupo, codigo, nome, ordem) VALUES
  ('tipo_projeto','novo_software','Novo software',1),
  ('tipo_projeto','melhoria_software','Melhoria de software',2),
  ('tipo_projeto','automacao_processos','Automação de processos',3),
  ('tipo_projeto','integracao_sistemas','Integração de sistemas',4),
  ('tipo_projeto','manutencao_evolutiva','Manutenção evolutiva',5),
  ('origem','iniciativa_ti','Iniciativa interna da T.I.',1),
  ('origem','solicitacao_colaborador','Solicitação de colaborador',2),
  ('origem','solicitacao_direcao','Solicitação da Direção',3),
  ('origem','demanda_reuniao','Demanda recebida em reunião',4),
  ('origem','projeto_existente','Projeto já existente',5),
  ('origem','outros','Outros',6),
  ('complexidade','baixa','Baixa',1),
  ('complexidade','media','Média',2),
  ('complexidade','alta','Alta',3),
  ('complexidade','muito_alta','Muito alta',4),
  ('tipo_atividade','analise','Análise',1),
  ('tipo_atividade','levantamento_requisitos','Levantamento de requisitos',2),
  ('tipo_atividade','reuniao','Reunião',3),
  ('tipo_atividade','desenvolvimento','Desenvolvimento',4),
  ('tipo_atividade','testes','Testes',5),
  ('tipo_atividade','homologacao','Homologação',6),
  ('tipo_atividade','implantacao','Implantação',7),
  ('tipo_atividade','documentacao','Documentação',8),
  ('tipo_atividade','outros','Outros',9)
ON CONFLICT (grupo, codigo) DO NOTHING;

INSERT INTO configuracoes (chave, valor, descricao) VALUES
  ('dev_prioridade_matriz', '{"criterios":[
     {"codigo":"seguranca_paciente","nome":"Segurança do paciente","peso":25,"ativo":true},
     {"codigo":"exigencia_legal","nome":"Exigência legal","peso":20,"ativo":true},
     {"codigo":"impacto_financeiro","nome":"Impacto financeiro","peso":20,"ativo":true},
     {"codigo":"produtividade","nome":"Produtividade","peso":15,"ativo":true},
     {"codigo":"abrangencia","nome":"Abrangência institucional","peso":10,"ativo":true},
     {"codigo":"urgencia_operacional","nome":"Urgência operacional","peso":10,"ativo":true}],
   "faixas":{"media":40,"alta":60,"critica":80}}'::jsonb, 'Matriz de priorização do módulo de Desenvolvimento'),
  ('dev_notificacoes', '{"nova_solicitacao":true,"atribuicao":true,"transferencia":true,"nova_tarefa":true,"etapa":true,"aprovacao":true,"reuniao":true,"mensagem":true,"prazo":true,"entrega":true,"dias_prazo_proximo":3}'::jsonb, 'Notificações do módulo de Desenvolvimento')
ON CONFLICT (chave) DO NOTHING;

-- Permissões iniciais do grupo de atendimento da T.I. (ajustáveis pelo Master)
INSERT INTO dev_permissoes (grupo_id, permissao)
SELECT e.id, p FROM equipes_atendimento e
CROSS JOIN unnest(ARRAY['visualizar','cadastrar','assumir','gerenciar','participar']) p
WHERE e.slug = 'ti' AND NOT EXISTS (SELECT 1 FROM sic_migracoes WHERE nome = 'desenvolvimento_v1')
ON CONFLICT DO NOTHING;

INSERT INTO sic_migracoes (nome) VALUES ('desenvolvimento_v1') ON CONFLICT DO NOTHING;

-- =============================================================================
-- v2 — Agenda de reuniões e confirmação de presença dos participantes
-- Incremental e idempotente: somente acrescenta colunas, tabela e permissão.
-- Participantes já convidados ficam "Aguardando confirmação" (nenhuma resposta é inventada).
-- =============================================================================
ALTER TABLE dev_reunioes ADD COLUMN IF NOT EXISTS hora_fim time;
ALTER TABLE dev_reunioes ADD COLUMN IF NOT EXISTS observacoes_participantes text;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dev_reunioes_hora_fim_check') THEN
    ALTER TABLE dev_reunioes ADD CONSTRAINT dev_reunioes_hora_fim_check CHECK (hora_fim IS NULL OR hora IS NULL OR hora_fim > hora);
  END IF;
END $$;

ALTER TABLE dev_reuniao_participantes ADD COLUMN IF NOT EXISTS resposta text NOT NULL DEFAULT 'aguardando';
ALTER TABLE dev_reuniao_participantes ADD COLUMN IF NOT EXISTS respondido_em timestamptz;
ALTER TABLE dev_reuniao_participantes ADD COLUMN IF NOT EXISTS justificativa text;
ALTER TABLE dev_reuniao_participantes ADD COLUMN IF NOT EXISTS convidado_em timestamptz; -- nulo para convites anteriores a esta versão
ALTER TABLE dev_reuniao_participantes ALTER COLUMN convidado_em SET DEFAULT now();
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dev_reuniao_participantes_resposta_check') THEN
    ALTER TABLE dev_reuniao_participantes ADD CONSTRAINT dev_reuniao_participantes_resposta_check
      CHECK (resposta IN ('aguardando','confirmado','recusado') AND (resposta <> 'recusado' OR length(trim(coalesce(justificativa,''))) > 0));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS dev_reuniao_part_usuario ON dev_reuniao_participantes(usuario_id);

-- Histórico de todas as respostas (a resposta vigente fica em dev_reuniao_participantes)
CREATE TABLE IF NOT EXISTS dev_reuniao_respostas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reuniao_id uuid NOT NULL REFERENCES dev_reunioes(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  resposta text NOT NULL CHECK (resposta IN ('confirmado','recusado','reiniciada')),
  justificativa text CHECK (justificativa IS NULL OR length(justificativa) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (resposta <> 'recusado' OR length(trim(coalesce(justificativa,''))) > 0)
);
CREATE INDEX IF NOT EXISTS dev_reuniao_resp_reuniao ON dev_reuniao_respostas(reuniao_id, usuario_id, created_at);

-- Nova permissão: consultar somente as reuniões para as quais o usuário foi convidado
-- (a lista já inclui 'consultar' da v3, para que reexecuções do arquivo completo continuem válidas)
ALTER TABLE dev_permissoes DROP CONSTRAINT IF EXISTS dev_permissoes_permissao_check;
ALTER TABLE dev_permissoes ADD CONSTRAINT dev_permissoes_permissao_check CHECK (permissao IN (
  'visualizar','consultar','cadastrar','assumir','gerenciar','participar','ver_equipe','atribuir','aprovar','priorizar','catalogo',
  'indicadores','exportar','configurar','reunioes_convidado'));

-- Concedida inicialmente a todos os perfis (uma única vez; o Master pode revogar na matriz de permissões)
INSERT INTO dev_permissoes (perfil_id, permissao)
SELECT pf.id, 'reunioes_convidado' FROM perfis pf
WHERE NOT EXISTS (SELECT 1 FROM sic_migracoes WHERE nome = 'desenvolvimento_v2_reunioes')
ON CONFLICT DO NOTHING;

INSERT INTO sic_migracoes (nome) VALUES ('desenvolvimento_v2_reunioes') ON CONFLICT DO NOTHING;

-- =============================================================================
-- v3 — Perfil Desenvolvedor, modo consulta e elegibilidade de participantes
-- Incremental e idempotente. Nenhum usuário, projeto ou histórico é alterado aqui.
-- =============================================================================

-- Novo perfil: mesmas permissões do SIC do Técnico de Suporte (atendimento de chamados);
-- as permissões do Desenvolvimento são concedidas abaixo via dev_permissoes.
INSERT INTO perfis (codigo, nome, descricao, permissoes)
SELECT 'desenvolvedor', 'Desenvolvedor',
       'Técnico de Suporte com permissões operacionais do módulo de Desenvolvimento (sem aprovação de projetos)',
       COALESCE((SELECT permissoes FROM perfis WHERE codigo = 'tecnico'),
                '["tickets:view","tickets:handle","chat:reply","chat:internal_notes"]'::jsonb)
ON CONFLICT (codigo) DO NOTHING;

-- Nova permissão "consultar": acompanhar todos os projetos somente para leitura
ALTER TABLE dev_permissoes DROP CONSTRAINT IF EXISTS dev_permissoes_permissao_check;
ALTER TABLE dev_permissoes ADD CONSTRAINT dev_permissoes_permissao_check CHECK (permissao IN (
  'visualizar','consultar','cadastrar','assumir','gerenciar','participar','ver_equipe','atribuir','aprovar','priorizar','catalogo',
  'indicadores','exportar','configurar','reunioes_convidado'));

-- Elegíveis como responsável / desenvolvedor participante: carregados dinamicamente pelas permissões atuais
-- (Master, Gestor de T.I. autorizado e quem possui permissão operacional — perfil Desenvolvedor ou concessão do Master).
CREATE OR REPLACE FUNCTION dev_elegivel_desenvolvedor(p_usuario uuid) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT dev_tem_permissao(p_usuario, 'visualizar')
     AND (dev_tem_permissao(p_usuario, 'gerenciar') OR dev_tem_permissao(p_usuario, 'participar'));
$$;

-- Ajuste único da matriz (o Master pode alterar depois em Configurações do Desenvolvimento):
--  * Perfil Desenvolvedor: permissões operacionais, sem aprovar/atribuir/priorizar/configurar.
--  * Grupo T.I.: passa a ter somente consulta (Técnico de Suporte = modo visualização).
--    As concessões operacionais anteriores do grupo são registradas na auditoria antes da remoção.
DO $$
DECLARE v_removidas jsonb;
BEGIN
  IF EXISTS (SELECT 1 FROM sic_migracoes WHERE nome = 'desenvolvimento_v3_perfis') THEN RETURN; END IF;

  INSERT INTO dev_permissoes (perfil_id, permissao)
  SELECT pf.id, p FROM perfis pf
  CROSS JOIN unnest(ARRAY['visualizar','cadastrar','assumir','gerenciar','participar','reunioes_convidado']) p
  WHERE pf.codigo = 'desenvolvedor'
  ON CONFLICT DO NOTHING;

  INSERT INTO dev_permissoes (grupo_id, permissao)
  SELECT e.id, p FROM equipes_atendimento e CROSS JOIN unnest(ARRAY['visualizar','consultar']) p
  WHERE e.slug = 'ti'
  ON CONFLICT DO NOTHING;

  SELECT jsonb_agg(jsonb_build_object('grupo', e.slug, 'permissao', dp.permissao)) INTO v_removidas
  FROM dev_permissoes dp JOIN equipes_atendimento e ON e.id = dp.grupo_id
  WHERE e.slug = 'ti' AND dp.permissao IN ('cadastrar','assumir','gerenciar','participar');

  IF v_removidas IS NOT NULL THEN
    INSERT INTO auditoria (usuario_id, acao, entidade, dados_anteriores, dados_novos)
    VALUES (NULL, 'dev_permissoes_migracao_v3', 'dev_permissoes', v_removidas,
            '{"grupo":"ti","permissoes":["visualizar","consultar"],"motivo":"Técnico de Suporte da T.I. com acesso somente de consulta; operações pelo perfil Desenvolvedor"}'::jsonb);
    DELETE FROM dev_permissoes dp USING equipes_atendimento e
    WHERE e.id = dp.grupo_id AND e.slug = 'ti' AND dp.permissao IN ('cadastrar','assumir','gerenciar','participar');
  END IF;

  INSERT INTO sic_migracoes (nome) VALUES ('desenvolvimento_v3_perfis');
END $$;
