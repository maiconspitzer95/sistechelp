const fs = require('fs');
const path = require('path');

const csvPath = path.resolve(__dirname, '..', 'USUARIOSJME.csv');
const buf = fs.readFileSync(csvPath);
const latin1Str = buf.toString('latin1');
const lines = latin1Str.split(/\r?\n/).filter((l) => l.trim().length > 0);

console.log('--- DIAGNÓSTICO COMPLETO DA PLANILHA USUARIOSJME.csv ---');
console.log('1. Codificação: Windows-1252 / ISO-8859-1 (Latin1)');
console.log('2. Separador: ";" (ponto e vírgula)');
console.log('3. Colunas encontradas:', lines[0]);
console.log('4. Total de linhas (incluindo cabeçalho):', lines.length);
console.log('5. Total de registros de colaboradores:', lines.length - 1);

const rows = [];
const logins = new Map();
const names = new Map();
let desativados = 0;
let loginsComEspaco = 0;
let loginsComAcento = 0;
let loginsEspeciais = [];

for (let i = 1; i < lines.length; i++) {
  const parts = lines[i].split(';');
  const nome = (parts[0] || '').trim();
  const login = (parts[1] || '').trim();

  if (!nome || !login) {
    console.log(`ALERTA: Linha ${i + 1} possui campo vazio: nome="${nome}", login="${login}"`);
  }

  const loginLower = login.toLowerCase();
  logins.set(loginLower, (logins.get(loginLower) || 0) + 1);
  names.set(nome.toLowerCase(), (names.get(nome.toLowerCase()) || 0) + 1);

  if (/desativado/i.test(login)) {
    desativados++;
    loginsEspeciais.push({ linha: i + 1, nome, login, motivo: 'Contém DESATIVADO' });
  }
  if (/\s/.test(login)) {
    loginsComEspaco++;
    loginsEspeciais.push({ linha: i + 1, nome, login, motivo: 'Contém espaços' });
  }
  if (/[^\x00-\x7F]/.test(login)) {
    loginsComAcento++;
    loginsEspeciais.push({ linha: i + 1, nome, login, motivo: 'Contém acentuação/cedilha' });
  }

  rows.push({ linha: i + 1, nome, login });
}

console.log('6. Logins únicos:', logins.size);
console.log('7. Logins duplicados:', rows.length - logins.size);
console.log('8. Logins com "desativado":', desativados);
console.log('9. Logins com espaço:', loginsComEspaco);
console.log('10. Logins com acento/cedilha:', loginsComAcento);
if (loginsEspeciais.length > 0) {
  console.log('Casos especiais encontrados nos logins:');
  loginsEspeciais.forEach((c) => console.log(`  - Linha ${c.linha}: Nome='${c.nome}', Login='${c.login}' (${c.motivo})`));
}
