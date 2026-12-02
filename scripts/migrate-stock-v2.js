const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {pool} = require('../server/dist/config/database.js');
const {env} = require('../server/dist/config/env.js');
(async()=>{
 const client=await pool.connect();
 try {
  await client.query("SELECT pg_advisory_lock(hashtext('sic_stock_v2'))");
  if((await client.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='estoque_materiais' AND column_name='unidade') AS existing")).rows[0].existing) { console.log('Estoque v2 já instalado.'); return; }
  const bin=process.env.PG_BIN || 'C:/Program Files/PostgreSQL/17/bin';
  const backup=path.resolve(__dirname,'../backups/estoque_'+Date.now()+'.dump');
  execFileSync(path.join(bin,'pg_dump.exe'),['-h',env.DB.host,'-p',String(env.DB.port),'-U',env.DB.user,'-d',env.DB.database,'-Fc','-f',backup],{env:{...process.env,PGPASSWORD:env.DB.password}});
  execFileSync(path.join(bin,'pg_restore.exe'),['--list',backup]);
  if(fs.statSync(backup).size<100)throw Error('Backup inválido');
  console.log('Backup validado:',backup);
  await client.query('BEGIN');
  if(!(await client.query("SELECT id FROM equipes_atendimento WHERE slug='ti' AND ativo")).rowCount)throw Error('Grupo TI ativo não encontrado');
  await client.query(fs.readFileSync(path.resolve(__dirname,'../server/src/database/estoque-v2.sql'),'utf8'));
  await client.query('COMMIT');
  console.log('Migration estoque_v2 aplicada. Nenhum material fictício inserido.');
 }catch(e){await client.query('ROLLBACK');console.error(e.message);process.exitCode=1;}
 finally{await client.query("SELECT pg_advisory_unlock(hashtext('sic_stock_v2'))");client.release();await pool.end();}
})();
