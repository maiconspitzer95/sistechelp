/**
 * ==============================================================================
 * Sistech Desk — Central de Chamados Internos da Santa Casa de Pelotas
 * Script Reutilizável de Importação de Colaboradores (USUARIOSJME.csv)
 *
 * Uso:
 *   node scripts/importar-usuarios.js --simular   (Modo Simulação / Dry-Run)
 *   node scripts/importar-usuarios.js --executar  (Execução Real no PostgreSQL)
 * ==============================================================================
 */

const fs = require('fs');
const path = require('path');

// Resolver dependências instaladas no server/node_modules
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
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function main() {
  const args = process.argv.slice(2);
  const isRealExecution = args.includes('--executar');
  const isDryRun = !isRealExecution || args.includes('--simular');

  console.log('==============================================================================');
  console.log('Sistech Desk — Importação de Colaboradores — Santa Casa de Pelotas');
  console.log(`Modo de Operação: ${isDryRun ? '🔍 SIMULAÇÃO (DRY-RUN - NENHUM DADO SERÁ GRAVADO)' : '🚀 EXECUÇÃO REAL (GRAVAÇÃO NO BANCO)'}`);
  console.log('==============================================================================\n');

  const csvPath = path.resolve(__dirname, '..', 'USUARIOSJME.csv');
  if (!fs.existsSync(csvPath)) {
    console.error(`❌ Erro: Arquivo de importação não encontrado em: ${csvPath}`);
    process.exit(1);
  }

  // 1. Ler arquivo com codificação Latin1 (Windows-1252 / ISO-8859-1)
  const buffer = fs.readFileSync(csvPath);
  const content = buffer.toString('latin1');
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    console.error('❌ Erro: Arquivo CSV vazio ou sem dados após o cabeçalho.');
    process.exit(1);
  }

  const header = lines[0].trim();
  const separator = header.includes(';') ? ';' : ',';
  console.log(`📄 Arquivo: USUARIOSJME.csv (${lines.length - 1} registros encontrados)`);
  console.log(`🔤 Codificação: Windows-1252 / Latin1`);
  console.log(`📐 Separador: "${separator}" | Cabeçalho: "${header}"\n`);

  const client = await pool.connect();

  try {
    // 2. Buscar perfil padrão 'colaborador'
    const perfilRes = await client.query("SELECT id, codigo, nome FROM perfis WHERE codigo = 'colaborador'");
    if (perfilRes.rows.length === 0) {
      throw new Error("Perfil padrão 'colaborador' não encontrado na tabela 'perfis'.");
    }
    const perfilColaboradorId = perfilRes.rows[0].id;

    // 3. Buscar perfil 'master' para proteção
    const masterRes = await client.query("SELECT id, codigo FROM perfis WHERE codigo = 'master'");
    const perfilMasterId = masterRes.rows[0]?.id;

    // 4. Carregar usuários já existentes no PostgreSQL
    const existingUsersRes = await client.query(`
      SELECT u.id, u.nome, u.re, u.login, u.perfil_id, u.pode_atender, u.ativo, p.codigo as perfil_codigo
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
    `);

    const dbUsersByLogin = new Map();
    const dbUsersByRe = new Map();
    for (const u of existingUsersRes.rows) {
      dbUsersByLogin.set(u.login.toLowerCase().trim(), u);
      dbUsersByRe.set(u.re.toLowerCase().trim(), u);
    }

    console.log(`👥 Usuários existentes no banco antes da importação: ${existingUsersRes.rows.length}`);

    // 5. Hash padrão para novos usuários (senha temporária: 123456)
    const salt = await bcrypt.genSalt(10);
    const senhaInicialHash = await bcrypt.hash('123456', salt);

    // Contadores para o diagnóstico
    let totalLidos = 0;
    let totalValidos = 0;
    let totalInvalidos = 0;
    let totalJaExistentes = 0;
    let totalNovos = 0;
    let totalConflitos = 0;
    let totalDesativados = 0;

    const invalidos = [];
    const conflitos = [];
    const jaCadastrados = [];
    const novosParaInserir = [];
    const loginsNoCsv = new Set();

    // 6. Validar cada registro do CSV
    for (let i = 1; i < lines.length; i++) {
      totalLidos++;
      const lineNum = i + 1;
      const parts = lines[i].split(separator);
      const nome = (parts[0] || '').trim();
      const login = (parts[1] || '').trim();

      if (!nome || !login) {
        totalInvalidos++;
        invalidos.push({ linha: lineNum, motivo: 'Nome ou login vazio', conteudo: lines[i] });
        continue;
      }

      const loginLower = login.toLowerCase();

      // Verificar duplicidade dentro do próprio arquivo CSV
      if (loginsNoCsv.has(loginLower)) {
        totalInvalidos++;
        invalidos.push({ linha: lineNum, motivo: `Login duplicado no CSV: ${login}`, nome });
        continue;
      }
      loginsNoCsv.add(loginLower);

      totalValidos++;

      // Verificar existência no banco
      const existingUser = dbUsersByLogin.get(loginLower);

      if (existingUser) {
        // Verificar se é correspondência segura de nome
        const existingNameNormalized = existingUser.nome.toLowerCase().replace(/\s+/g, ' ').trim();
        const csvNameNormalized = nome.toLowerCase().replace(/\s+/g, ' ').trim();

        const isExactMatch = existingNameNormalized === csvNameNormalized;
        const isMaster = existingUser.perfil_codigo === 'master' || existingUser.id === perfilMasterId;

        if (isMaster) {
          jaCadastrados.push({
            linha: lineNum,
            nome,
            login,
            motivo: 'Usuário Master preservado (inalterado)',
          });
          totalJaExistentes++;
        } else if (isExactMatch) {
          jaCadastrados.push({
            linha: lineNum,
            nome,
            login,
            motivo: 'Usuário já cadastrado com os mesmos dados (preservado)',
          });
          totalJaExistentes++;
        } else {
          // CONFLITO: mesmo login, mas nomes diferentes!
          // Exemplo: Linha 1190 RAFAEL DE ALMEIDA com login 'rafael' vs Rafael Pereira (Técnico)
          totalConflitos++;
          conflitos.push({
            linha: lineNum,
            nomeCsv: nome,
            loginCsv: login,
            dbNome: existingUser.nome,
            dbPerfil: existingUser.perfil_codigo,
            motivo: `Conflito de Login: o login "${login}" já pertence a "${existingUser.nome}" (${existingUser.perfil_codigo}) no banco`,
          });
        }
        continue;
      }

      // Novo usuário para cadastrar
      const ehDesativado = /desativado/i.test(login);
      if (ehDesativado) totalDesativados++;

      novosParaInserir.push({
        linha: lineNum,
        nome,
        login,
        re: loginLower, // R.E. definido com o login em virtude da ausência da coluna R.E. no CSV
        ativo: !ehDesativado,
      });
      totalNovos++;
    }

    // 7. Apresentar Diagnóstico Detalhado
    console.log('------------------------------------------------------------------------------');
    console.log('📊 RELATÓRIO DE DIAGNÓSTICO DA IMPORTAÇÃO:');
    console.log('------------------------------------------------------------------------------');
    console.log(`• Total de registros lidos no CSV:        ${totalLidos}`);
    console.log(`• Registros válidos:                      ${totalValidos}`);
    console.log(`• Registros inválidos / campos vazios:    ${totalInvalidos}`);
    console.log(`• Usuários já cadastrados no banco:       ${totalJaExistentes}`);
    console.log(`• Conflitos identificados de login/nome:  ${totalConflitos}`);
    console.log(`• Novos colaboradores a importar:         ${totalNovos} (sendo ${totalDesativados} com status inativo)`);
    console.log('------------------------------------------------------------------------------');

    if (conflitos.length > 0) {
      console.log('\n⚠️  CONFLITOS IDENTIFICADOS (NÃO ASSOCIADOS AUTOMATICAMENTE POR SEGURANÇA):');
      conflitos.forEach((c) => {
        console.log(`   - Linha ${c.linha}: CSV "${c.nomeCsv}" (login: ${c.loginCsv}) <-> BD "${c.dbNome}" [${c.dbPerfil}]`);
        console.log(`     Motivo: ${c.motivo}`);
      });
    }

    if (invalidos.length > 0) {
      console.log('\n⚠️  REGISTROS INVÁLIDOS:');
      invalidos.forEach((inv) => console.log(`   - Linha ${inv.linha}: ${inv.motivo}`));
    }

    // 8. Se for simulação, terminar aqui sem alterar o banco
    if (isDryRun) {
      console.log('\n==============================================================================');
      console.log('ℹ️  SIMULAÇÃO CONCLUÍDA COM SUCESSO!');
      console.log('Nenhum dado foi alterado no banco de dados.');
      console.log('Para executar a importação definitiva após autorização, execute:');
      console.log('   node scripts/importar-usuarios.js --executar');
      console.log('==============================================================================\n');
      return;
    }

    // 9. Execução Real com Transação
    console.log('\n🚀 Iniciando transação no PostgreSQL para inserção dos novos colaboradores...');
    await client.query('BEGIN');

    let inseridosComSucesso = 0;
    const insertSql = `
      INSERT INTO usuarios (
        nome, re, login, senha_hash, perfil_id, setor_id, ativo, pode_atender, trocar_senha
      ) VALUES ($1, $2, $3, $4, $5, NULL, $6, false, true)
      ON CONFLICT (login) DO NOTHING
    `;

    for (const novo of novosParaInserir) {
      const res = await client.query(insertSql, [
        novo.nome,
        novo.re,
        novo.login.toLowerCase(),
        senhaInicialHash,
        perfilColaboradorId,
        novo.ativo,
      ]);
      if (res.rowCount && res.rowCount > 0) {
        inseridosComSucesso++;
      }
    }

    await client.query('COMMIT');
    console.log(`✅ TRANSAÇÃO CONCLUÍDA: ${inseridosComSucesso} novos colaboradores inseridos com sucesso!`);
    console.log('• Todos os novos usuários receberam perfil "Colaborador", senha temporária provisória (hash bcrypt)');
    console.log('• Exigência de troca de senha no primeiro acesso configurada (trocar_senha = true)');
    console.log('• Permissões técnicas e usuário Master foram 100% preservados.');
  } catch (error) {
    if (!isDryRun) {
      await client.query('ROLLBACK');
      console.error('❌ Erro durante a importação. Transação cancelada (ROLLBACK realizado):', error);
    } else {
      console.error('❌ Erro na simulação:', error);
    }
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Falha na execução:', err.message);
  process.exit(1);
});
