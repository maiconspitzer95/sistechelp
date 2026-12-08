-- Migration incremental: Classificação de OS de Manutenção (Área de manutenção)
-- Segura, incremental e idempotente. Preserva chamados antigos com area_manutencao = NULL ("Não informado").

ALTER TABLE chamados ADD COLUMN IF NOT EXISTS area_manutencao TEXT;

CREATE INDEX IF NOT EXISTS idx_chamados_area_manutencao
  ON chamados(area_manutencao)
  WHERE area_manutencao IS NOT NULL;

DO $$
DECLARE
  v_form_id UUID;
  v_campo_id UUID;
  v_area TEXT;
  v_ordem INT := 1;
  v_areas TEXT[] := ARRAY[
    'ELÉTRICA',
    'HIDRÁULICA',
    'MARCENARIA',
    'SERVIÇOS GERAIS',
    'REFRIGERAÇÃO',
    'CIVIL',
    'CHAVEIRO',
    'MECÂNICA'
  ];
BEGIN
  SELECT f.id INTO v_form_id
  FROM formularios f
  JOIN categorias c ON c.id = f.categoria_id
  WHERE c.slug = 'manutencao'
  LIMIT 1;

  IF v_form_id IS NOT NULL THEN
    SELECT id INTO v_campo_id
    FROM campos_formulario
    WHERE formulario_id = v_form_id
      AND nome_campo = 'area_manutencao'
    LIMIT 1;

    IF v_campo_id IS NULL THEN
      INSERT INTO campos_formulario (
        formulario_id, nome_campo, rotulo, tipo_campo, obrigatorio, placeholder, ordem, largura
      ) VALUES (
        v_form_id,
        'area_manutencao',
        'Área de manutenção',
        'select',
        true,
        'Selecione a área de manutenção',
        0,
        'full'
      )
      RETURNING id INTO v_campo_id;
    END IF;

    FOREACH v_area IN ARRAY v_areas LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM opcoes_campo_formulario
        WHERE campo_id = v_campo_id
          AND LOWER(TRIM(nome)) = LOWER(TRIM(v_area))
      ) THEN
        INSERT INTO opcoes_campo_formulario (campo_id, nome, ordem, ativo)
        VALUES (v_campo_id, v_area, v_ordem, true);
      END IF;
      v_ordem := v_ordem + 1;
    END LOOP;
  END IF;
END $$;
