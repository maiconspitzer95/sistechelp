-- Aplicar em transacao somente depois de backup validado.
CREATE TABLE estoque_materiais (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 codigo text NOT NULL CHECK (length(trim(codigo)) > 0),
 nome text NOT NULL CHECK (length(trim(nome)) > 0),
 categoria text,
 saldo integer NOT NULL DEFAULT 0 CHECK (saldo >= 0),
 minimo integer NOT NULL DEFAULT 0 CHECK (minimo >= 0),
 ativo boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX estoque_codigo_unico ON estoque_materiais (lower(trim(codigo)));
CREATE TABLE estoque_permissoes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 grupo_id uuid REFERENCES equipes_atendimento(id) ON DELETE CASCADE,
 setor_id uuid REFERENCES setores(id) ON DELETE CASCADE,
 permissao text NOT NULL CHECK (permissao IN ('visualizar','materiais','entradas','ajustes','movimentacoes','relatorios')),
 CHECK (num_nonnulls(grupo_id,setor_id)=1)
);
CREATE UNIQUE INDEX estoque_permissao_grupo ON estoque_permissoes(grupo_id,permissao);
CREATE UNIQUE INDEX estoque_permissao_setor ON estoque_permissoes(setor_id,permissao);
CREATE TABLE estoque_pedidos (
 chamado_id uuid PRIMARY KEY REFERENCES chamados(id) ON DELETE RESTRICT,
 dispensado_em timestamptz,
 justificativa_parcial text,
 tecnico_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT
);
CREATE TABLE estoque_pedido_itens (
 chamado_id uuid NOT NULL REFERENCES estoque_pedidos(chamado_id) ON DELETE RESTRICT,
 material_id uuid NOT NULL REFERENCES estoque_materiais(id) ON DELETE RESTRICT,
 solicitado integer NOT NULL CHECK (solicitado > 0),
 entregue integer NOT NULL DEFAULT 0 CHECK (entregue >= 0 AND entregue <= solicitado),
 PRIMARY KEY(chamado_id,material_id)
);
CREATE TABLE estoque_movimentacoes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 material_id uuid NOT NULL REFERENCES estoque_materiais(id) ON DELETE RESTRICT,
 tipo text NOT NULL CHECK (tipo IN ('saldo_inicial','entrada','dispensacao','ajuste','estorno','devolucao')),
 quantidade integer NOT NULL CHECK (quantidade <> 0),
 saldo_anterior integer NOT NULL CHECK(saldo_anterior >= 0),
 saldo_posterior integer NOT NULL CHECK(saldo_posterior >= 0),
 usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
 setor_id uuid REFERENCES setores(id) ON DELETE RESTRICT,
 solicitante_id uuid REFERENCES usuarios(id) ON DELETE RESTRICT,
 chamado_id uuid REFERENCES chamados(id) ON DELETE RESTRICT,
 original_id uuid REFERENCES estoque_movimentacoes(id) ON DELETE RESTRICT,
 observacao text,
 data_movimento date NOT NULL DEFAULT CURRENT_DATE,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(saldo_posterior = saldo_anterior + quantidade),
 CHECK(tipo <> 'dispensacao' OR (quantidade < 0 AND chamado_id IS NOT NULL)),
 CHECK(tipo NOT IN ('entrada','saldo_inicial','devolucao') OR quantidade > 0),
 CHECK(tipo NOT IN ('estorno','devolucao') OR original_id IS NOT NULL)
);
CREATE UNIQUE INDEX estoque_baixa_unica ON estoque_movimentacoes(chamado_id,material_id) WHERE tipo='dispensacao';
CREATE INDEX estoque_movimentos_data ON estoque_movimentacoes(created_at);
INSERT INTO estoque_permissoes(grupo_id,permissao)
SELECT e.id,p FROM equipes_atendimento e CROSS JOIN unnest(ARRAY['visualizar','materiais','entradas','ajustes','movimentacoes','relatorios']) p WHERE e.slug='ti';

CREATE INDEX estoque_movimentos_original ON estoque_movimentacoes(original_id);
INSERT INTO categorias(nome,slug,descricao,icone,setor_responsavel_id,grupo_atendimento_id,ordem,sla_horas)
SELECT 'Pedidos','pedidos','Solicitação de materiais e equipamentos de informática','Package',setor_id,id,8,24 FROM equipes_atendimento WHERE slug='ti' AND ativo
ON CONFLICT(slug) DO NOTHING;
INSERT INTO base_conhecimento(titulo,conteudo,resumo,tags,palavras_chave)
VALUES ('Como solicitar materiais de informática','Acesse Portal Principal > Pedidos. Selecione o setor solicitante, procure o material pelo código ou nome e informe a quantidade. Use Adicionar Material para incluir vários itens na mesma OS. Informe a justificativa e registre o chamado. Acompanhe a entrega e converse com a T.I. pelo chat da OS.','Pedidos de mouse, toner e outros materiais.',ARRAY['pedidos','materiais'],ARRAY['mouse','toner','pedido','materiais']);
