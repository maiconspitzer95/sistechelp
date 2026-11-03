const path = require('path');
const fs = require('fs');

const serverNodeModules = path.resolve(__dirname, '..', 'server', 'node_modules');
if (fs.existsSync(serverNodeModules) && !module.paths.includes(serverNodeModules)) {
  module.paths.push(serverNodeModules);
}

const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sistech_desk',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function checkMaster() {
  const r = await pool.query("SELECT id, nome, login, re, senha_hash FROM usuarios WHERE login = 'master.admin'");
  const master = r.rows[0];
  console.log('Master cadastrado:', { id: master.id, nome: master.nome, login: master.login, re: master.re });

  const testSistech123 = await bcrypt.compare('sistech123', master.senha_hash);
  const test123456 = await bcrypt.compare('123456', master.senha_hash);
  const testAdminMaster = await bcrypt.compare('Sistech@2026Master', master.senha_hash);

  console.log('Senha é "sistech123":', testSistech123);
  console.log('Senha é "123456":', test123456);
  console.log('Senha é "Sistech@2026Master":', testAdminMaster);

  await pool.end();
}

checkMaster();
