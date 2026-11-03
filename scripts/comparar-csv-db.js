const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sistech_desk',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function compare() {
  const buf = fs.readFileSync(path.resolve(__dirname, '..', 'USUARIOSJME.csv'));
  const lines = buf.toString('latin1').split(/\r?\n/).filter(l => l.trim().length > 0);
  
  const client = await pool.connect();
  const dbUsers = (await client.query('SELECT id, nome, login, re, perfil_id FROM usuarios')).rows;
  client.release();
  await pool.end();

  const dbLogins = new Map(dbUsers.map(u => [u.login.toLowerCase(), u]));
  const dbRes = new Map(dbUsers.map(u => [u.re.toLowerCase(), u]));
  const dbNames = new Map(dbUsers.map(u => [u.nome.toLowerCase(), u]));

  console.log('--- CRUZAMENTO USUARIOSJME.csv COM USUARIOS DO BANCO ---');
  let matchLogin = 0;
  let matchName = 0;
  const matches = [];

  for (let i = 1; i < lines.length; i++) {
    const [nome, login] = lines[i].split(';').map(s => (s || '').trim());
    const lLower = login.toLowerCase();
    const nLower = nome.toLowerCase();

    const uByLogin = dbLogins.get(lLower);
    const uByName = dbNames.get(nLower);

    if (uByLogin || uByName) {
      matches.push({
        csvLinha: i + 1,
        csvNome: nome,
        csvLogin: login,
        matchPor: uByLogin ? 'Login' : 'Nome',
        dbUser: uByLogin || uByName
      });
      if (uByLogin) matchLogin++;
      if (uByName) matchName++;
    }
  }

  console.log('Correspondências encontradas no CSV com o banco:');
  matches.forEach(m => {
    console.log(`  - Linha ${m.csvLinha}: CSV [${m.csvNome} | ${m.csvLogin}] <-> DB [${m.dbUser.nome} | Login: ${m.dbUser.login} | RE: ${m.dbUser.re}] (por ${m.matchPor})`);
  });
  console.log(`Total por Login: ${matchLogin}, Total por Nome: ${matchName}`);
}

compare();
