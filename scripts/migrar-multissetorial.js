const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function migrateMultisector() {
  const client = await pool.connect();
  try {
    console.log('--- INICIANDO MIGRAÇÃO MULTISSETORIAL NO POSTGRESQL ---');
    await client.query('BEGIN');

    // 1. Atualizar tabela equipes_atendimento
    await client.query(`
      ALTER TABLE equipes_atendimento 
      ADD COLUMN IF NOT EXISTS slug VARCHAR(50),
      ADD COLUMN IF NOT EXISTS gestor_id UUID REFERENCES usuarios(id) ON DELETE SET NULL;
    `);

    // 2. Atualizar tabela usuarios_equipes
    await client.query(`
      ALTER TABLE usuarios_equipes
      ADD COLUMN IF NOT EXISTS papel VARCHAR(30) DEFAULT 'atendente',
      ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT true;
    `);

    // 3. Obter IDs dos setores de atendimento
    const setoresRes = await client.query(`
      SELECT id, sigla, nome FROM setores 
      WHERE sigla IN ('TI_TECNOLOGIA_DA_INFORMACAO', 'COMUNICACOES', 'MANUTENCAO')
         OR nome ILIKE '%TECNOLOGIA DA INFORMACAO%'
         OR nome ILIKE '%COMUNICACOES E MARKETING%'
         OR nome = 'MANUTENCAO'
    `);
    
    let tiSetorId = null;
    let mktSetorId = null;
    let manSetorId = null;

    for (const s of setoresRes.rows) {
      if (s.sigla === 'TI_TECNOLOGIA_DA_INFORMACAO' || s.nome.includes('TECNOLOGIA DA INFORMACAO')) {
        tiSetorId = s.id;
      } else if (s.sigla === 'COMUNICACOES' || s.nome.includes('COMUNICACOES E MARKETING')) {
        mktSetorId = s.id;
      } else if (s.sigla === 'MANUTENCAO' || s.nome === 'MANUTENCAO') {
        manSetorId = s.id;
      }
    }

    console.log('Setores identificados:', { tiSetorId, mktSetorId, manSetorId });

    // 4. Inserir ou atualizar os 3 grupos em equipes_atendimento
    // 4.1 TI
    const existingTi = await client.query("SELECT id FROM equipes_atendimento WHERE slug = 'ti' OR nome ILIKE '%suporte%' OR nome ILIKE '%tecnologia%' LIMIT 1");
    let tiGroupId;
    if (existingTi.rows.length > 0) {
      tiGroupId = existingTi.rows[0].id;
      await client.query(`
        UPDATE equipes_atendimento 
        SET nome = 'Tecnologia da Informação', slug = 'ti', setor_id = $1, 
            descricao = 'Equipe responsável pelo suporte a sistemas, redes, hardware e acessos', ativo = true
        WHERE id = $2
      `, [tiSetorId, tiGroupId]);
    } else {
      const res = await client.query(`
        INSERT INTO equipes_atendimento (nome, slug, setor_id, descricao, ativo)
        VALUES ('Tecnologia da Informação', 'ti', $1, 'Equipe responsável pelo suporte a sistemas, redes, hardware e acessos', true)
        RETURNING id
      `, [tiSetorId]);
      tiGroupId = res.rows[0].id;
    }

    // 4.2 Comunicação e Marketing
    const existingMkt = await client.query("SELECT id FROM equipes_atendimento WHERE slug = 'marketing' OR nome ILIKE '%comunica%' LIMIT 1");
    let mktGroupId;
    if (existingMkt.rows.length > 0) {
      mktGroupId = existingMkt.rows[0].id;
      await client.query(`
        UPDATE equipes_atendimento 
        SET nome = 'Comunicação e Marketing', slug = 'marketing', setor_id = $1, 
            descricao = 'Equipe responsável por divulgação institucional, materiais gráficos e campanhas', ativo = true
        WHERE id = $2
      `, [mktSetorId, mktGroupId]);
    } else {
      const res = await client.query(`
        INSERT INTO equipes_atendimento (nome, slug, setor_id, descricao, ativo)
        VALUES ('Comunicação e Marketing', 'marketing', $1, 'Equipe responsável por divulgação institucional, materiais gráficos e campanhas', true)
        RETURNING id
      `, [mktSetorId]);
      mktGroupId = res.rows[0].id;
    }

    // 4.3 Manutenção
    const existingMan = await client.query("SELECT id FROM equipes_atendimento WHERE slug = 'manutencao' OR nome ILIKE '%manuten%' LIMIT 1");
    let manGroupId;
    if (existingMan.rows.length > 0) {
      manGroupId = existingMan.rows[0].id;
      await client.query(`
        UPDATE equipes_atendimento 
        SET nome = 'Manutenção', slug = 'manutencao', setor_id = $1, 
            descricao = 'Equipe responsável por reparos prediais, instalações elétricas, hidráulicas e mobiliário', ativo = true
        WHERE id = $2
      `, [manSetorId, manGroupId]);
    } else {
      const res = await client.query(`
        INSERT INTO equipes_atendimento (nome, slug, setor_id, descricao, ativo)
        VALUES ('Manutenção', 'manutencao', $1, 'Equipe responsável por reparos prediais, instalações elétricas, hidráulicas e mobiliário', true)
        RETURNING id
      `, [manSetorId]);
      manGroupId = res.rows[0].id;
    }

    // Adicionar constraint unique em slug se ainda não existir
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'equipes_atendimento_slug_key'
        ) THEN
          ALTER TABLE equipes_atendimento ADD CONSTRAINT equipes_atendimento_slug_key UNIQUE (slug);
        END IF;
      END $$;
    `);

    console.log('Grupos configurados com sucesso:', { tiGroupId, mktGroupId, manGroupId });

    // 5. Atualizar tabela categorias
    await client.query(`
      ALTER TABLE categorias
      ADD COLUMN IF NOT EXISTS grupo_atendimento_id UUID REFERENCES equipes_atendimento(id) ON DELETE RESTRICT;
    `);

    // Vincular 5 categorias originais ao grupo TI
    await client.query(`
      UPDATE categorias
      SET grupo_atendimento_id = $1, setor_responsavel_id = $2
      WHERE slug IN ('software', 'hardware-rede', 'solicitar-login', 'relatorio', 'novo-programa');
    `, [tiGroupId, tiSetorId]);

    // Inserir as duas novas categorias
    // 5.1 Comunicação e Marketing
    const catMktRes = await client.query(`
      INSERT INTO categorias (nome, slug, descricao, icone, setor_responsavel_id, grupo_atendimento_id, sla_horas, ordem, ativo)
      VALUES (
        'Comunicação e Marketing',
        'marketing',
        'Solicitações de divulgação, materiais gráficos, campanhas e comunicação institucional.',
        'Megaphone',
        $1,
        $2,
        24,
        6,
        true
      )
      ON CONFLICT (slug) DO UPDATE
      SET nome = EXCLUDED.nome, descricao = EXCLUDED.descricao, icone = EXCLUDED.icone,
          setor_responsavel_id = EXCLUDED.setor_responsavel_id, grupo_atendimento_id = EXCLUDED.grupo_atendimento_id,
          sla_horas = EXCLUDED.sla_horas, ordem = EXCLUDED.ordem, ativo = true
      RETURNING id;
    `, [mktSetorId, mktGroupId]);
    const catMktId = catMktRes.rows[0].id;

    // 5.2 Manutenção
    const catManRes = await client.query(`
      INSERT INTO categorias (nome, slug, descricao, icone, setor_responsavel_id, grupo_atendimento_id, sla_horas, ordem, ativo)
      VALUES (
        'Manutenção',
        'manutencao',
        'Solicitações de reparos, instalações e manutenção predial.',
        'Wrench',
        $1,
        $2,
        24,
        7,
        true
      )
      ON CONFLICT (slug) DO UPDATE
      SET nome = EXCLUDED.nome, descricao = EXCLUDED.descricao, icone = EXCLUDED.icone,
          setor_responsavel_id = EXCLUDED.setor_responsavel_id, grupo_atendimento_id = EXCLUDED.grupo_atendimento_id,
          sla_horas = EXCLUDED.sla_horas, ordem = EXCLUDED.ordem, ativo = true
      RETURNING id;
    `, [manSetorId, manGroupId]);
    const catManId = catManRes.rows[0].id;

    // 6. Formulários para as novas categorias
    // Form Comunicação e Marketing
    const formMktCheck = await client.query('SELECT id FROM formularios WHERE categoria_id = $1', [catMktId]);
    let formMktId;
    if (formMktCheck.rows.length > 0) {
      formMktId = formMktCheck.rows[0].id;
    } else {
      const formMkt = await client.query(`
        INSERT INTO formularios (categoria_id, nome, descricao, versao, ativo)
        VALUES ($1, 'Formulário de Comunicação e Marketing', 'Solicitações para a equipe de Comunicação e Marketing', 1, true)
        RETURNING id;
      `, [catMktId]);
      formMktId = formMkt.rows[0].id;
    }

    await client.query('DELETE FROM campos_formulario WHERE formulario_id = $1', [formMktId]);
    await client.query(`
      INSERT INTO campos_formulario (formulario_id, nome_campo, rotulo, tipo_campo, obrigatorio, placeholder, ordem)
      VALUES 
        ($1, 'titulo', 'Título do Chamado', 'text', true, 'Ex: Solicitação de arte para campanha de vacinação', 1),
        ($1, 'descricao', 'Descrição do Chamado', 'textarea', true, 'Descreva o que precisa ser realizado pela equipe de Comunicação e Marketing.', 2);
    `, [formMktId]);

    // Form Manutenção
    const formManCheck = await client.query('SELECT id FROM formularios WHERE categoria_id = $1', [catManId]);
    let formManId;
    if (formManCheck.rows.length > 0) {
      formManId = formManCheck.rows[0].id;
    } else {
      const formMan = await client.query(`
        INSERT INTO formularios (categoria_id, nome, descricao, versao, ativo)
        VALUES ($1, 'Formulário de Manutenção', 'Solicitações de reparos e manutenção predial', 1, true)
        RETURNING id;
      `, [catManId]);
      formManId = formMan.rows[0].id;
    }

    await client.query('DELETE FROM campos_formulario WHERE formulario_id = $1', [formManId]);
    await client.query(`
      INSERT INTO campos_formulario (formulario_id, nome_campo, rotulo, tipo_campo, obrigatorio, placeholder, ordem)
      VALUES 
        ($1, 'titulo', 'Título do Chamado', 'text', true, 'Ex: Ar-condicionado não está funcionando', 1),
        ($1, 'descricao', 'Descrição do Chamado', 'textarea', true, 'Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.', 2);
    `, [formManId]);

    // 7. Atualizar tabela chamados com grupo_atendimento_id
    await client.query(`
      ALTER TABLE chamados
      ADD COLUMN IF NOT EXISTS grupo_atendimento_id UUID REFERENCES equipes_atendimento(id) ON DELETE RESTRICT;
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_chamados_grupo ON chamados(grupo_atendimento_id);
    `);

    // Atualizar chamados já existentes (se houver) vinculando pelo grupo da categoria correspondente
    await client.query(`
      UPDATE chamados c
      SET grupo_atendimento_id = cat.grupo_atendimento_id
      FROM categorias cat
      WHERE c.categoria_id = cat.id AND c.grupo_atendimento_id IS NULL;
    `);

    // 8. Vincular técnicos atuais da TI ao grupo TI com papel 'atendente'
    await client.query(`
      UPDATE usuarios_equipes
      SET equipe_id = $1, papel = 'atendente', ativo = true
      WHERE equipe_id = $1 OR equipe_id = (SELECT id FROM equipes_atendimento WHERE slug = 'ti');
    `, [tiGroupId]);

    await client.query('COMMIT');
    console.log('✅ Migração multissetorial concluída com sucesso!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Erro na migração multissetorial:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrateMultisector().catch(console.error);
