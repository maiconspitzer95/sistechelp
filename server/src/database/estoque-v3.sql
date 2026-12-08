-- Migration incremental v3: controle de "Aceita pedido" em estoque_materiais.
-- Idempotente: materiais existentes recebem true inicialmente; novos materiais recebem false por padrão.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'estoque_materiais'
      AND column_name = 'aceita_pedido'
  ) THEN
    ALTER TABLE estoque_materiais ADD COLUMN aceita_pedido boolean NOT NULL DEFAULT true;
    ALTER TABLE estoque_materiais ALTER COLUMN aceita_pedido SET DEFAULT false;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS estoque_materiais_catalogo_idx
  ON estoque_materiais (ativo, aceita_pedido, nome);
