const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { pool } = require('../server/dist/config/database.js');
const { env } = require('../server/dist/config/env.js');

(async () => {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(hashtext('sic_stock_v3'))");
    const exists = (await client.query(
      "SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='estoque_materiais' AND column_name='aceita_pedido') AS existing"
    )).rows[0].existing;
    if (exists) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          id TEXT PRIMARY KEY,
          executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        INSERT INTO schema_migrations (id) VALUES ('stock_v3') ON CONFLICT (id) DO NOTHING;
      `);
      console.log('Estoque v3 já instalado.');
      return;
    }
    const bin = process.env.PG_BIN || 'C:/Program Files/PostgreSQL/17/bin';
    const backup = path.resolve(__dirname, '../backups/estoque_' + Date.now() + '.dump');
    execFileSync(
      path.join(bin, 'pg_dump.exe'),
      ['-h', env.DB.host, '-p', String(env.DB.port), '-U', env.DB.user, '-d', env.DB.database, '-Fc', '-f', backup],
      { env: { ...process.env, PGPASSWORD: env.DB.password } }
    );
    execFileSync(path.join(bin, 'pg_restore.exe'), ['--list', backup]);
    if (fs.statSync(backup).size < 100) throw Error('Backup inválido');
    console.log('Backup validado:', backup);

    await client.query('BEGIN');
    await client.query(fs.readFileSync(path.resolve(__dirname, '../server/src/database/estoque-v3.sql'), 'utf8'));
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      INSERT INTO schema_migrations (id) VALUES ('core_schema'), ('stock_v1'), ('stock_v2'), ('stock_v3') ON CONFLICT (id) DO NOTHING;
    `);
    await client.query('COMMIT');
    console.log('Migration estoque_v3 aplicada. Nenhum material fictício inserido.');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    await client.query("SELECT pg_advisory_unlock(hashtext('sic_stock_v3'))").catch(() => {});
    client.release();
    await pool.end();
  }
})();
