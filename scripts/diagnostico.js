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

async function run() {
  const c = await pool.connect();
  try {
    console.log('=== DIAGNÓSTICO DO BANCO DE DADOS ===');

    // 1. Setores de atendimento e relevantes
    const st = await c.query(`
      SELECT id, sigla, nome, eh_setor_atendimento, ativo 
      FROM setores 
      WHERE eh_setor_atendimento = true 
         OR nome ILIKE '%comunic%' 
         OR nome ILIKE '%manut%' 
         OR nome ILIKE '%tecnologia%'
      ORDER BY nome
    `);
    console.log('\n--- SETORES RELEVANTES ---');
    console.table(st.rows);

    // 2. Grupos/Equipes de atendimento existentes
    const eq = await c.query(`
      SELECT ea.id, ea.nome, ea.descricao, ea.ativo, s.nome as setor_nome
      FROM equipes_atendimento ea
      LEFT JOIN setores s ON s.id = ea.setor_id
    `);
    console.log('\n--- EQUIPES DE ATENDIMENTO EXISTENTES ---');
    console.table(eq.rows);

    // 3. Usuários em equipes
    const ue = await c.query(`
      SELECT ue.id, u.nome as usuario_nome, u.login, ea.nome as equipe_nome
      FROM usuarios_equipes ue
      JOIN usuarios u ON u.id = ue.usuario_id
      JOIN equipes_atendimento ea ON ea.id = ue.equipe_id
    `);
    console.log('\n--- USUÁRIOS VINCULADOS A EQUIPES ---');
    console.table(ue.rows);

    // 4. Categorias
    const cat = await c.query(`
      SELECT c.id, c.nome, c.slug, c.ordem, c.sla_horas, c.ativo, s.nome as setor_responsavel
      FROM categorias c
      LEFT JOIN setores s ON s.id = c.setor_responsavel_id
      ORDER BY c.ordem
    `);
    console.log('\n--- CATEGORIAS ATUAIS ---');
    console.table(cat.rows);

    // 5. Chamados
    const ch = await c.query(`
      SELECT COUNT(*) as total_chamados FROM chamados
    `);
    console.log('\n--- CHAMADOS ATUAIS ---');
    console.table(ch.rows);

    // 6. Colunas da tabela chamados
    const cols = await c.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'chamados'
      ORDER BY ordinal_position
    `);
    console.log('\n--- COLUNAS DA TABELA CHAMADOS ---');
    console.table(cols.rows);

  } finally {
    c.release();
    await pool.end();
  }
}

run().catch(console.error);
