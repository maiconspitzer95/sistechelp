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

async function main() {
  try {
    const res = await pool.query("DELETE FROM chamados WHERE titulo LIKE 'TESTE CENÁRIO%' RETURNING id");
    console.log(`Chamados de teste excluídos: ${res.rowCount}`);
  } catch (err) {
    console.error('Erro ao limpar:', err);
  } finally {
    await pool.end();
  }
}

main();
