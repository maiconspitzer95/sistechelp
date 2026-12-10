/**
 * SIC — Migration da integração com o Sistema de Agendamento de Salas
 *
 * 1. Gera backup completo (pg_dump -Fc) e valida o arquivo com pg_restore --list.
 * 2. Aplica server/src/database/integracao-agendamento.sql em transação (idempotente).
 * 3. Confere que os registros existentes foram preservados (contagens antes/depois).
 *
 * Uso: npm run agendamento:migrate   (requer "npm run server:build" antes)
 * Variáveis opcionais: PG_BIN (pasta do pg_dump.exe), BACKUP_DIR.
 * Nenhum dado é excluído. Pode ser executado novamente sem duplicar registros.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const dist = path.resolve(__dirname, '../server/dist');
if (!fs.existsSync(path.join(dist, 'modules/integracoes/agendamento.service.js'))) {
  console.error('Backend não compilado com a integração. Execute antes: npm run server:build');
  process.exit(1);
}
const { pool } = require('../server/dist/config/database.js');
const { env } = require('../server/dist/config/env.js');

function findBin(name) {
  const candidates = [process.env.PG_BIN, 'C:/Program Files/PostgreSQL/17/bin', 'C:/Program Files/PostgreSQL/16/bin', 'C:/Program Files/PostgreSQL/15/bin']
    .filter(Boolean).map((d) => path.join(d, process.platform === 'win32' ? name + '.exe' : name));
  return candidates.find((c) => fs.existsSync(c)) || name;
}

function backup() {
  const dir = path.resolve(process.env.BACKUP_DIR || path.join(__dirname, '../backups'));
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `backup_sic_pre_integracao_agendamento_${stamp}.dump`);
  const pgEnv = { ...process.env, PGPASSWORD: env.DB.password };
  execFileSync(findBin('pg_dump'), ['-h', env.DB.host, '-p', String(env.DB.port), '-U', env.DB.user, '-d', env.DB.database, '-Fc', '-f', file], { env: pgEnv, stdio: ['ignore', 'ignore', 'inherit'] });
  const list = execFileSync(findBin('pg_restore'), ['--list', file], { encoding: 'utf8' });
  if (fs.statSync(file).size < 1000 || !/TABLE DATA public chamados/.test(list)) throw new Error('Backup inválido: arquivo vazio ou sem a tabela chamados');
  return file;
}

const COUNTS = `SELECT (SELECT count(*) FROM chamados)::int AS chamados, (SELECT count(*) FROM usuarios WHERE login <> 'integracao.agendamento')::int AS usuarios,
  (SELECT count(*) FROM setores)::int AS setores, (SELECT count(*) FROM categorias WHERE slug <> 'suporte-reunioes')::int AS categorias,
  (SELECT count(*) FROM perfis)::int AS perfis, (SELECT count(*) FROM usuarios_equipes)::int AS usuarios_equipes,
  (SELECT count(*) FROM mensagens_chamados)::int AS mensagens, (SELECT count(*) FROM historico_chamados)::int AS historicos`;

(async () => {
  const client = await pool.connect();
  let locked = false;
  try {
    await client.query("SELECT pg_advisory_lock(hashtext('sic_agendamento_migration'))");
    locked = true;
    const before = (await client.query(COUNTS)).rows[0];
    console.log('Registros antes:', before);

    const file = backup();
    console.log('Backup validado:', file);

    await client.query('BEGIN');
    await client.query(fs.readFileSync(path.resolve(__dirname, '../server/src/database/integracao-agendamento.sql'), 'utf8'));
    const cat = (await client.query("SELECT c.nome, e.slug AS grupo FROM categorias c LEFT JOIN equipes_atendimento e ON e.id = c.grupo_atendimento_id WHERE c.slug = 'suporte-reunioes'")).rows[0];
    if (!cat || cat.grupo !== 'ti') throw new Error('Categoria "Suporte a reuniões" não pôde ser vinculada à equipe de T.I. (equipe com slug "ti" não encontrada)');
    const usr = (await client.query("SELECT ativo FROM usuarios WHERE login = 'integracao.agendamento'")).rows[0];
    if (!usr) throw new Error('Usuário de integração não pôde ser criado (perfil "colaborador" não encontrado)');
    await client.query('COMMIT');
    console.log(`Estrutura da integração aplicada/verificada. Categoria "${cat.nome}" vinculada à equipe de T.I.; usuário de integração ${usr.ativo ? 'ATIVO (verificar!)' : 'inativo (sem login)'}.`);

    const after = (await client.query(COUNTS)).rows[0];
    const changed = Object.keys(before).filter((k) => before[k] !== after[k]);
    if (changed.length) console.warn('ATENÇÃO: contagens alteradas durante a execução (pode haver uso simultâneo do sistema):', changed);
    else console.log('Dados existentes preservados (contagens idênticas):', after);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => undefined);
    console.error('Falha na migration da integração com o Agendamento de Salas:', e.message);
    process.exitCode = 1;
  } finally {
    if (locked) await client.query("SELECT pg_advisory_unlock(hashtext('sic_agendamento_migration'))").catch(() => undefined);
    client.release();
    await pool.end();
  }
})();
