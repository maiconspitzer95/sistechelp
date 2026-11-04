const path = require('path');
const serverModules = path.join(__dirname, '../server/node_modules');
if (!module.paths.includes(serverModules)) {
  module.paths.push(serverModules);
}
const { pool } = require('../server/dist/config/database.js');

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('--- INICIANDO MIGRAÇÃO: OPÇÕES DINÂMICAS DOS FORMULÁRIOS ---');
    await client.query('BEGIN');

    // 1. Criar tabela de opções configuráveis
    await client.query(`
      CREATE TABLE IF NOT EXISTS opcoes_campo_formulario (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campo_id UUID NOT NULL REFERENCES campos_formulario(id) ON DELETE CASCADE,
        nome VARCHAR(150) NOT NULL,
        ordem INTEGER DEFAULT 0,
        ativo BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(campo_id, nome)
      );
      CREATE INDEX IF NOT EXISTS idx_opcoes_campo ON opcoes_campo_formulario(campo_id);
      CREATE INDEX IF NOT EXISTS idx_opcoes_campo_ativo ON opcoes_campo_formulario(campo_id, ativo);
    `);
    console.log('✅ Tabela opcoes_campo_formulario criada ou verificada.');

    // 2. Atualizar descrição da categoria Software
    const updateCat = await client.query(`
      UPDATE categorias 
      SET descricao = 'Falhas de sistemas hospitalares, lentidão, travamentos e erros em tela.'
      WHERE slug = 'software'
      RETURNING id, nome, slug, descricao
    `);
    console.log('✅ Descrição da categoria Software atualizada:', updateCat.rows[0]);

    // 3. Localizar campo sistema_problema do formulário de Software
    const campoSwRes = await client.query(`
      SELECT cf.id, cf.nome_campo 
      FROM campos_formulario cf
      JOIN formularios f ON f.id = cf.formulario_id
      JOIN categorias c ON c.id = f.categoria_id
      WHERE c.slug = 'software' AND cf.nome_campo = 'sistema_problema'
      LIMIT 1
    `);

    if (campoSwRes.rows.length > 0) {
      const campoSwId = campoSwRes.rows[0].id;
      const initialSoftwareOptions = [
        'SISHOS / PEP',
        'PEP Enfermagem',
        'Prontuário Eletrônico',
        'Laboratório / PACS',
        'Financeiro / Faturamento',
        'Outro',
      ];

      for (let i = 0; i < initialSoftwareOptions.length; i++) {
        const nomeOpcao = initialSoftwareOptions[i];
        await client.query(`
          INSERT INTO opcoes_campo_formulario (campo_id, nome, ordem, ativo)
          VALUES ($1, $2, $3, true)
          ON CONFLICT (campo_id, nome) DO UPDATE 
          SET ordem = EXCLUDED.ordem
        `, [campoSwId, nomeOpcao, i + 1]);
      }
      console.log(`✅ Opções iniciais inseridas para Software (campo_id: ${campoSwId})`);
    }

    // 4. Localizar campo tipo_equipamento do formulário de Hardware e Rede
    const campoHwRes = await client.query(`
      SELECT cf.id, cf.nome_campo 
      FROM campos_formulario cf
      JOIN formularios f ON f.id = cf.formulario_id
      JOIN categorias c ON c.id = f.categoria_id
      WHERE c.slug = 'hardware-rede' AND cf.nome_campo = 'tipo_equipamento'
      LIMIT 1
    `);

    if (campoHwRes.rows.length > 0) {
      const campoHwId = campoHwRes.rows[0].id;
      const initialHardwareOptions = [
        'Impressora Laser / Térmica',
        'Computador / Monitor',
        'Ponto de Rede / Sem Internet',
        'Telefone IP / Ramal',
        'Leitor de Código de Barras',
        'No-Break / Estabilizador',
      ];

      for (let i = 0; i < initialHardwareOptions.length; i++) {
        const nomeOpcao = initialHardwareOptions[i];
        await client.query(`
          INSERT INTO opcoes_campo_formulario (campo_id, nome, ordem, ativo)
          VALUES ($1, $2, $3, true)
          ON CONFLICT (campo_id, nome) DO UPDATE 
          SET ordem = EXCLUDED.ordem
        `, [campoHwId, nomeOpcao, i + 1]);
      }
      console.log(`✅ Opções iniciais inseridas para Hardware e Rede (campo_id: ${campoHwId})`);
    }

    await client.query('COMMIT');
    console.log('🎉 Migração concluída com sucesso no PostgreSQL!');
    process.exit(0);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Erro na migração:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

migrate();
