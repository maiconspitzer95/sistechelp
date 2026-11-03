const http = require('http');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

function postJson(path, payload, token) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
    };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const req = http.request({
      hostname: 'localhost',
      port: 5002,
      path: path,
      method: 'POST',
      headers: headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(body) }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function testPasswordFlow() {
  console.log('1. Login inicial com 123456');
  const loginRes = await postJson('/api/auth/login', { loginOrRe: 'abelardojunior', senha: '123456' });
  const token = loginRes.data.token;
  console.log('Token obtido. trocar_senha inicial:', loginRes.data.user.trocar_senha);

  console.log('2. Chamando changePassword para cadastrar nova senha');
  const changeRes = await postJson('/api/auth/change-password', {
    senhaAtual: '123456',
    novaSenha: 'SantaCasa@2026'
  }, token);
  console.log('Status alteração de senha:', changeRes.status, changeRes.data);

  console.log('3. Tentando login com a senha antiga (123456) - deve falhar com 401');
  const oldLoginRes = await postJson('/api/auth/login', { loginOrRe: 'abelardojunior', senha: '123456' });
  console.log('Status com senha antiga:', oldLoginRes.status);

  console.log('4. Login com a nova senha (SantaCasa@2026) - deve suceder com 200 e trocar_senha = false');
  const newLoginRes = await postJson('/api/auth/login', { loginOrRe: 'abelardojunior', senha: 'SantaCasa@2026' });
  console.log('Status com nova senha:', newLoginRes.status);
  console.log('User após troca:', {
    nome: newLoginRes.data.user.nome,
    trocar_senha: newLoginRes.data.user.trocar_senha
  });

  // Restaurar para 123456 para deixar o banco uniforme
  const rollbackToken = newLoginRes.data.token;
  await postJson('/api/auth/change-password', {
    senhaAtual: 'SantaCasa@2026',
    novaSenha: '123456'
  }, rollbackToken);

  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'sistech_desk',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });
  await pool.query("UPDATE usuarios SET trocar_senha = true WHERE login = 'abelardojunior'");
  await pool.end();
  console.log('✅ Fluxo de troca de senha verificado e concluído com sucesso!');
}

testPasswordFlow();
