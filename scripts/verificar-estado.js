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
  const teams = await pool.query("SELECT id, nome, slug, ativo FROM equipes_atendimento ORDER BY nome");
  console.log("EQUIPES:", teams.rows);
  const cats = await pool.query("SELECT c.id, c.nome, c.slug, e.nome as equipe FROM categorias c JOIN equipes_atendimento e ON c.grupo_atendimento_id = e.id ORDER BY c.ordem");
  console.log("CATEGORIAS:", cats.rows);
  await pool.end();
}

main();
