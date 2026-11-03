const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const backupsDir = path.resolve(__dirname, '..', 'backups');
if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

const pgDumpPath = 'C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe';
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFile = path.join(backupsDir, `backup_sistech_pre_limpeza_setores_${timestamp}.sql`);

const host = process.env.DB_HOST || 'localhost';
const port = String(process.env.DB_PORT || '5432');
const database = process.env.DB_NAME || 'sistech_desk';
const user = process.env.DB_USER || 'postgres';
const password = process.env.DB_PASSWORD || '';

console.log(`Iniciando backup completo do banco ${database} em ${host}:${port}...`);

const env = { ...process.env, PGPASSWORD: password };
const args = [
  '-h', host,
  '-p', port,
  '-U', user,
  '-d', database,
  '-F', 'p',
  '-f', backupFile,
];

execFile(pgDumpPath, args, { env }, (err, stdout, stderr) => {
  if (err) {
    console.error('❌ Erro ao gerar backup:', err);
    process.exit(1);
  }
  const stat = fs.statSync(backupFile);
  console.log(`✅ Backup gerado com sucesso!`);
  console.log(`• Arquivo: ${backupFile}`);
  console.log(`• Tamanho: ${stat.size} bytes`);

  // Validar se o arquivo possui conteúdo e fechamento válido do PostgreSQL
  const content = fs.readFileSync(backupFile, 'utf8');
  if (content.includes('PostgreSQL database dump complete') && stat.size > 50000) {
    console.log(`✅ Validação de integridade: Dump íntegro e concluído com sucesso.`);
  } else {
    console.warn(`⚠️ Aviso: Verificação de fechamento do dump requer atenção.`);
  }
});
