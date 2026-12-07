/**
 * SIC — Migration do módulo Gestão de Desenvolvimento
 *
 * 1. Gera backup completo (pg_dump -Fc) e valida o arquivo com pg_restore --list.
 * 2. Aplica server/src/database/desenvolvimento.sql em transação (idempotente).
 * 3. Integra os chamados "Novo Software" existentes (idempotente, sem alterar os chamados).
 *
 * Uso: npm run dev:migrate   (requer "npm run server:build" antes)
 * Variáveis opcionais: PG_BIN (pasta do pg_dump.exe), BACKUP_DIR.
 * Nenhum dado é excluído. Pode ser executado novamente sem duplicar registros.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const dist = path.resolve(__dirname, '../server/dist');
if (!fs.existsSync(path.join(dist, 'modules/dev/dev.import.js'))) {
  console.error('Backend não compilado. Execute antes: npm run server:build');
  process.exit(1);
}
const { pool } = require('../server/dist/config/database.js');
const { env } = require('../server/dist/config/env.js');
const { importNovoSoftwareTickets } = require('../server/dist/modules/dev/dev.import.js');

function findBin(name) {
  const candidates = [process.env.PG_BIN, 'C:/Program Files/PostgreSQL/17/bin', 'C:/Program Files/PostgreSQL/16/bin', 'C:/Program Files/PostgreSQL/15/bin']
    .filter(Boolean).map((d) => path.join(d, process.platform === 'win32' ? name + '.exe' : name));
  return candidates.find((c) => fs.existsSync(c)) || name;
}

function backup() {
  const dir = path.resolve(process.env.BACKUP_DIR || path.join(__dirname, '../backups'));
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `backup_sic_pre_desenvolvimento_${stamp}.dump`);
  const pgEnv = { ...process.env, PGPASSWORD: env.DB.password };
  execFileSync(findBin('pg_dump'), ['-h', env.DB.host, '-p', String(env.DB.port), '-U', env.DB.user, '-d', env.DB.database, '-Fc', '-f', file], { env: pgEnv, stdio: ['ignore', 'ignore', 'inherit'] });
  const list = execFileSync(findBin('pg_restore'), ['--list', file], { encoding: 'utf8' });
  if (fs.statSync(file).size < 1000 || !/TABLE DATA public chamados/.test(list)) throw new Error('Backup inválido: arquivo vazio ou sem a tabela chamados');
  return file;
}

(async () => {
  const client = await pool.connect();
  let locked = false;
  try {
    await client.query("SELECT pg_advisory_lock(hashtext('sic_dev_migration'))");
    locked = true;
    const before = (await client.query(`SELECT (SELECT count(*) FROM chamados)::int AS chamados, (SELECT count(*) FROM usuarios)::int AS usuarios,
      (SELECT count(*) FROM setores)::int AS setores, (SELECT count(*) FROM mensagens_chamados)::int AS mensagens,
      (SELECT count(*) FROM anexos)::int AS anexos, (SELECT count(*) FROM historico_chamados)::int AS historicos`)).rows[0];
    console.log('Registros antes:', before);

    const file = backup();
    console.log('Backup validado:', file);

    await client.query('BEGIN');
    await client.query(fs.readFileSync(path.resolve(__dirname, '../server/src/database/desenvolvimento.sql'), 'utf8'));
    await client.query('COMMIT');
    console.log('Estrutura do módulo de Desenvolvimento aplicada/verificada.');

    const result = await importNovoSoftwareTickets(null);
    console.log(`Integração de chamados "Novo Software": ${result.integrados} novo(s), ${result.total_vinculados} vinculado(s) no total.`);
    for (const c of result.criados) console.log(`  ${c.chamado} -> ${c.protocolo}${c.revisao ? ' (sinalizado para revisão)' : ''}`);

    const after = (await client.query(`SELECT (SELECT count(*) FROM chamados)::int AS chamados, (SELECT count(*) FROM usuarios)::int AS usuarios,
      (SELECT count(*) FROM setores)::int AS setores, (SELECT count(*) FROM mensagens_chamados)::int AS mensagens,
      (SELECT count(*) FROM anexos)::int AS anexos, (SELECT count(*) FROM historico_chamados)::int AS historicos`)).rows[0];
    const changed = Object.keys(before).filter((k) => before[k] !== after[k]);
    if (changed.length) console.warn('ATENÇÃO: contagens alteradas durante a execução (pode haver uso simultâneo do sistema):', changed);
    else console.log('Dados existentes preservados (contagens idênticas):', after);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => undefined);
    console.error('Falha na migration do módulo de Desenvolvimento:', e.message);
    process.exitCode = 1;
  } finally {
    if (locked) await client.query("SELECT pg_advisory_unlock(hashtext('sic_dev_migration'))").catch(() => undefined);
    client.release();
    await pool.end();
  }
})();
