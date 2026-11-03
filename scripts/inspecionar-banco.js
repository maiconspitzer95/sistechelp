const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sistech_desk',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function inspectDb() {
  const client = await pool.connect();
  try {
    console.log('--- INSPEÇÃO DO BANCO POSTGRESQL ATUAL ---');
    const versionRes = await client.query('SELECT version()');
    console.log('PostgreSQL version:', versionRes.rows[0].version);

    // Listar tabelas
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    console.log('\nTabelas existentes:', tablesRes.rows.map((r) => r.table_name).join(', '));

    // Listar perfis
    const perfisRes = await client.query('SELECT id, codigo, nome FROM perfis ORDER BY nome');
    console.log('\nPerfis cadastrados:');
    perfisRes.rows.forEach((p) => console.log(`  - ${p.codigo}: ${p.nome} (ID: ${p.id})`));

    // Listar setores
    const setoresRes = await client.query('SELECT id, sigla, nome, eh_setor_atendimento FROM setores ORDER BY nome');
    console.log(`\nSetores cadastrados (${setoresRes.rows.length}):`);
    setoresRes.rows.forEach((s) => console.log(`  - [${s.sigla}] ${s.nome} (Atendimento: ${s.eh_setor_atendimento})`));

    // Listar usuários existentes
    const usersRes = await client.query(`
      SELECT u.id, u.nome, u.re, u.login, u.email, u.ativo, u.pode_atender, p.codigo as perfil
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      ORDER BY u.nome;
    `);
    console.log(`\nUsuários existentes (${usersRes.rows.length}):`);
    usersRes.rows.forEach((u) => {
      console.log(`  - [${u.perfil}] ${u.nome} | Login: "${u.login}" | RE: "${u.re}" | Ativo: ${u.ativo} | Pode Atender: ${u.pode_atender}`);
    });

    // Verificar chamados existentes
    const chamadosRes = await client.query('SELECT COUNT(*) FROM chamados');
    console.log('\nTotal de chamados existentes no banco:', chamadosRes.rows[0].count);

    // Verificar colunas da tabela usuarios
    const colsRes = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'usuarios'
      ORDER BY ordinal_position;
    `);
    console.log('\nColunas da tabela usuarios:');
    colsRes.rows.forEach((c) => console.log(`  - ${c.column_name} (${c.data_type}, nullable: ${c.is_nullable}, default: ${c.column_default})`));

  } catch (err) {
    console.error('Erro ao inspecionar banco:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

inspectDb();
