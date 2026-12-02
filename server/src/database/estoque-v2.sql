ALTER TABLE estoque_materiais ADD COLUMN unidade text NOT NULL DEFAULT 'UN' CHECK(unidade IN ('UN','M','CX'));
ALTER TABLE estoque_materiais ALTER COLUMN saldo TYPE numeric(15,3), ALTER COLUMN minimo TYPE numeric(15,3);
ALTER TABLE estoque_pedido_itens ALTER COLUMN solicitado TYPE numeric(15,3), ALTER COLUMN entregue TYPE numeric(15,3);
ALTER TABLE estoque_movimentacoes ALTER COLUMN quantidade TYPE numeric(15,3), ALTER COLUMN saldo_anterior TYPE numeric(15,3), ALTER COLUMN saldo_posterior TYPE numeric(15,3);
ALTER TABLE estoque_movimentacoes ADD COLUMN unidade text NOT NULL DEFAULT 'UN' CHECK(unidade IN ('UN','M','CX')), ADD COLUMN nota_fiscal text, ADD COLUMN operacao_id uuid;
ALTER TABLE estoque_movimentacoes DROP CONSTRAINT estoque_movimentacoes_tipo_check;
ALTER TABLE estoque_movimentacoes ADD CONSTRAINT estoque_movimentacoes_tipo_check CHECK(tipo IN ('saldo_inicial','entrada','dispensacao','dispensa_direta','ajuste','estorno','devolucao'));
ALTER TABLE estoque_movimentacoes ADD CONSTRAINT estoque_dispensa_setor CHECK(tipo <> 'dispensa_direta' OR (quantidade < 0 AND setor_id IS NOT NULL AND chamado_id IS NULL AND operacao_id IS NOT NULL));
ALTER TABLE estoque_permissoes DROP CONSTRAINT estoque_permissoes_permissao_check;
ALTER TABLE estoque_permissoes ADD CONSTRAINT estoque_permissoes_permissao_check CHECK(permissao IN ('visualizar','materiais','entradas','ajustes','movimentacoes','relatorios','dispensar'));
INSERT INTO estoque_permissoes(grupo_id,permissao) SELECT id,'dispensar' FROM equipes_atendimento WHERE slug='ti' ON CONFLICT DO NOTHING;
CREATE TABLE estoque_operacoes(id uuid PRIMARY KEY,usuario_id uuid NOT NULL REFERENCES usuarios(id),dados jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE estoque_movimentacoes ADD FOREIGN KEY(operacao_id) REFERENCES estoque_operacoes(id);
CREATE TABLE estoque_conversoes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),material_id uuid NOT NULL REFERENCES estoque_materiais(id),unidade_anterior text NOT NULL,unidade_nova text NOT NULL,justificativa text NOT NULL,usuario_id uuid NOT NULL REFERENCES usuarios(id),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX estoque_nf_idx ON estoque_movimentacoes(nota_fiscal);
CREATE OR REPLACE FUNCTION estoque_auditar_movimento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO auditoria(usuario_id,acao,entidade,entidade_id,dados_novos)
 VALUES(NEW.usuario_id,'estoque_'||NEW.tipo,'estoque_movimentacoes',NEW.id,to_jsonb(NEW));
 RETURN NEW;
END;
$$;
CREATE TRIGGER estoque_movimento_auditoria AFTER INSERT ON estoque_movimentacoes FOR EACH ROW EXECUTE FUNCTION estoque_auditar_movimento();
