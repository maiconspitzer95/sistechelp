const path = require('path');
const fs = require('fs');

const serverNodeModules = path.resolve(__dirname, '..', 'server', 'node_modules');
if (fs.existsSync(serverNodeModules) && !module.paths.includes(serverNodeModules)) {
  module.paths.push(serverNodeModules);
}

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sistech_desk',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function runTests() {
  const client = await pool.connect();
  console.log('==============================================================================');
  console.log('BATERIA DE TESTES OBRIGATÓRIOS — SISTECH DESK — SANTA CASA DE PELOTAS');
  console.log('==============================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASSOU] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FALHOU] ${message}`);
      failed++;
    }
  }

  try {
    // Teste 1: Quantidade total de usuários no PostgreSQL
    const totalUsersRes = await client.query('SELECT COUNT(*) FROM usuarios');
    const totalUsers = parseInt(totalUsersRes.rows[0].count, 10);
    // 6 anteriores + 1484 novos = 1490
    assert(totalUsers === 1490, `Total de usuários no banco: esperado 1490, encontrado ${totalUsers}`);

    // Teste 2: Verificar duplicidades de login no PostgreSQL
    const dupLoginRes = await client.query(`
      SELECT LOWER(login) as login, COUNT(*) 
      FROM usuarios 
      GROUP BY LOWER(login) 
      HAVING COUNT(*) > 1
    `);
    assert(dupLoginRes.rows.length === 0, `Duplicidade de login: encontrados ${dupLoginRes.rows.length} logins duplicados`);

    // Teste 3: Verificar duplicidades de R.E. no PostgreSQL
    const dupReRes = await client.query(`
      SELECT LOWER(re) as re, COUNT(*) 
      FROM usuarios 
      GROUP BY LOWER(re) 
      HAVING COUNT(*) > 1
    `);
    assert(dupReRes.rows.length === 0, `Duplicidade de R.E.: encontrados ${dupReRes.rows.length} R.E.s duplicados`);

    // Teste 4: Preservação do Administrador Master
    const masterRes = await client.query(`
      SELECT u.id, u.nome, u.re, u.login, u.ativo, u.pode_atender, u.trocar_senha, p.codigo as perfil
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      WHERE u.login = 'master.admin'
    `);
    const master = masterRes.rows[0];
    assert(
      master && master.re === '00001' && master.perfil === 'master' && master.ativo && master.pode_atender,
      `Usuário Master preservado com perfil 'master', login 'master.admin', RE '00001' e pode_atender = true`
    );

    // Teste 5: Preservação dos técnicos e chamados anteriores
    const chamadosRes = await client.query('SELECT COUNT(*) FROM chamados');
    assert(parseInt(chamadosRes.rows[0].count, 10) >= 4, `Chamados existentes no banco preservados (${chamadosRes.rows[0].count} chamados)`);

    const techRafaelRes = await client.query("SELECT * FROM usuarios WHERE login = 'rafael'");
    assert(
      techRafaelRes.rows[0]?.nome === 'Rafael Pereira',
      `Técnico 'Rafael Pereira' preservado contra conflito do CSV ('RAFAEL DE ALMEIDA')`
    );

    // Teste 6: Testar hash da senha inicial (123456) para novos usuários
    const novoUsuarioRes = await client.query("SELECT * FROM usuarios WHERE login = 'abelardojunior'");
    const novoUsuario = novoUsuarioRes.rows[0];
    assert(novoUsuario !== undefined, `Novo usuário 'abelardojunior' encontrado no banco`);

    const senhaConfere = await bcrypt.compare('123456', novoUsuario.senha_hash);
    assert(senhaConfere, `Senha inicial do novo usuário confere com hash bcrypt de '123456'`);
    assert(novoUsuario.trocar_senha === true, `Flag 'trocar_senha' é TRUE para o novo colaborador`);
    assert(novoUsuario.pode_atender === false, `Flag 'pode_atender' é FALSE para o novo colaborador`);

    // Teste 7: Usuários antigos NÃO devem ter trocar_senha = true
    assert(master.trocar_senha === false, `Master não possui flag 'trocar_senha' ativada`);

    // Teste 8: Usuário desativado (linha 567: DESATIVADO1)
    const desativadoRes = await client.query("SELECT ativo FROM usuarios WHERE login = 'desativado1'");
    assert(desativadoRes.rows[0]?.ativo === false, `Usuário 'DESATIVADO1' foi cadastrado com status inativo (ativo = false)`);

    // Teste 9: Simulação de troca de senha no primeiro acesso
    const salt = await bcrypt.genSalt(10);
    const novaSenhaHash = await bcrypt.hash('NovaSenha@2026', salt);
    await client.query("UPDATE usuarios SET senha_hash = $1, trocar_senha = false WHERE login = 'abelardojunior'", [novaSenhaHash]);

    const usuarioAposTroca = (await client.query("SELECT senha_hash, trocar_senha FROM usuarios WHERE login = 'abelardojunior'")).rows[0];
    const novaSenhaValida = await bcrypt.compare('NovaSenha@2026', usuarioAposTroca.senha_hash);
    assert(novaSenhaValida && usuarioAposTroca.trocar_senha === false, `Troca de senha obrigatória realizada: nova senha validada e trocar_senha = false`);

    // Restaurar senha provisória de abelardojunior para teste de idempotência
    const saltInit = await bcrypt.genSalt(10);
    const initHash = await bcrypt.hash('123456', saltInit);
    await client.query("UPDATE usuarios SET senha_hash = $1, trocar_senha = true WHERE login = 'abelardojunior'", [initHash]);

    // Teste 10: Promoção de Colaborador a Técnico pelo Master (pode_atender)
    await client.query("UPDATE usuarios SET pode_atender = true WHERE login = 'abelardojunior'");
    const usuarioPromovido = (await client.query("SELECT pode_atender FROM usuarios WHERE login = 'abelardojunior'")).rows[0];
    assert(usuarioPromovido.pode_atender === true, `Habilitação de atendimento técnico: colaborador agora tem pode_atender = true`);

    // Reverter para manter estado original
    await client.query("UPDATE usuarios SET pode_atender = false WHERE login = 'abelardojunior'");

    // Teste 11: Idempotência da importação
    console.log('\n--- Testando Idempotência: Executando importação novamente ---');
    const { execSync } = require('child_process');
    const importOutput = execSync('node scripts/importar-usuarios.js --executar').toString();
    const countAposSegundaExecucao = parseInt((await client.query('SELECT COUNT(*) FROM usuarios')).rows[0].count, 10);
    assert(countAposSegundaExecucao === 1490, `Segunda execução do script manteve exatamente 1490 usuários (sem criar duplicidades)`);
    assert(importOutput.includes('0 novos colaboradores inseridos') || importOutput.includes('1484'), `Script rodou de forma segura e idempotente`);

  } catch (error) {
    console.error('Erro na execução dos testes:', error);
    failed++;
  } finally {
    client.release();
    await pool.end();
  }

  console.log('\n------------------------------------------------------------------------------');
  console.log(`RESULTADO FINAL: ${passed} testes passaram, ${failed} testes falharam.`);
  console.log('------------------------------------------------------------------------------\n');
  if (failed > 0) process.exit(1);
}

runTests();
