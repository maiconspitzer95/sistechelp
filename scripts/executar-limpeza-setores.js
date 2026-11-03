/**
 * ==============================================================================
 * Sistech Desk — Santa Casa de Pelotas
 * Script de Limpeza dos Chamados de Teste e Importação dos Setores Reais
 *
 * Uso:
 *   node scripts/executar-limpeza-setores.js --simular   (Modo Simulação com Rollback)
 *   node scripts/executar-limpeza-setores.js --executar  (Execução Definitiva com Commit)
 * ==============================================================================
 */

const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sistech_desk',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function main() {
  const args = process.argv.slice(2);
  const isRealExecution = args.includes('--executar');
  const isDryRun = !isRealExecution || args.includes('--simular');

  console.log('==============================================================================');
  console.log('Sistech Desk — Reorganização de Setores e Limpeza de Chamados de Teste');
  console.log(`Modo: ${isDryRun ? '🔍 SIMULAÇÃO (DRY-RUN - NENHUM DADO SERÁ GRAVADO)' : '🚀 EXECUÇÃO DEFINITIVA (GRAVAÇÃO NO POSTGRESQL)'}`);
  console.log('==============================================================================\n');

  const client = await pool.connect();

  try {
    // 1. Ler arquivo setores.csv
    const csvPath = path.resolve(__dirname, '..', 'setores.csv');
    if (!fs.existsSync(csvPath)) {
      throw new Error(`Arquivo não encontrado em: ${csvPath}`);
    }

    const content = fs.readFileSync(csvPath, 'utf8');
    const lines = content.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);

    const uniqueSectors = [];
    const seen = new Set();
    let duplicatesInCsv = 0;

    for (const line of lines) {
      const norm = line.toUpperCase().trim();
      if (seen.has(norm)) {
        duplicatesInCsv++;
      } else {
        seen.add(norm);
        uniqueSectors.push(norm);
      }
    }

    // 2. Levantar dados do banco antes da operação
    const oldSectors = (await client.query('SELECT id, nome, sigla FROM setores')).rows;
    const chamados = (await client.query('SELECT id, protocolo, titulo FROM chamados')).rows;
    const totalUsers = parseInt((await client.query('SELECT COUNT(*) FROM usuarios')).rows[0].count, 10);
    const totalEquipes = parseInt((await client.query('SELECT COUNT(*) FROM equipes_atendimento')).rows[0].count, 10);
    const totalCategorias = parseInt((await client.query('SELECT COUNT(*) FROM categorias')).rows[0].count, 10);

    const msgsCount = parseInt((await client.query('SELECT COUNT(*) FROM mensagens_chamados')).rows[0].count, 10);
    const histCount = parseInt((await client.query('SELECT COUNT(*) FROM historico_chamados')).rows[0].count, 10);
    const respCount = parseInt((await client.query('SELECT COUNT(*) FROM respostas_formulario')).rows[0].count, 10);
    const notifCount = parseInt((await client.query('SELECT COUNT(*) FROM notificacoes WHERE chamado_id IS NOT NULL')).rows[0].count, 10);

    console.log('------------------------------------------------------------------------------');
    console.log('📊 RELATÓRIO DE DIAGNÓSTICO PRÉ-OPERAÇÃO:');
    console.log('------------------------------------------------------------------------------');
    console.log(`• Setores cadastrados atualmente no banco:  ${oldSectors.length}`);
    console.log(`• Setores únicos identificados no CSV:      ${uniqueSectors.length} (de ${lines.length} linhas lidas)`);
    console.log(`• Setores duplicados no CSV descartados:    ${duplicatesInCsv} (ex: LAVANDERIA)`);
    console.log(`• Chamados de teste a excluir:             ${chamados.length}`);
    console.log(`• Registros operacionais dependentes:      ${msgsCount} mensagens, ${histCount} históricos, ${respCount} respostas, ${notifCount} notificações`);
    console.log(`• Usuários preservados:                     ${totalUsers}`);
    console.log(`• Equipes de atendimento preservadas:      ${totalEquipes}`);
    console.log(`• Categorias de atendimento preservadas:   ${totalCategorias}`);
    console.log('------------------------------------------------------------------------------\n');

    await client.query('BEGIN');

    // Tornar coluna sigla opcional na tabela setores
    await client.query('ALTER TABLE setores ALTER COLUMN sigla DROP NOT NULL;');

    // 3. Inserir os 75 novos setores do setores.csv
    const newSectorMap = new Map();
    for (const sectorName of uniqueSectors) {
      const siglaTecnica = sectorName
        .replace(/[^A-Z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 45) || 'SETOR';

      const ehAtendimento = sectorName.includes('TECNOLOGIA DA INFORMACAO');

      const resIns = await client.query(
        `INSERT INTO setores (nome, sigla, eh_setor_atendimento, ativo)
         VALUES ($1, $2, $3, true)
         RETURNING id, nome`,
        [sectorName, siglaTecnica, ehAtendimento]
      );
      newSectorMap.set(sectorName, resIns.rows[0].id);
    }
    console.log(`1. Inseridos ${newSectorMap.size} novos setores reais a partir de setores.csv.`);

    // 4. Remapear equipes, categorias e usuários para os novos setores
    const tiNewId = newSectorMap.get('TI - TECNOLOGIA DA INFORMACAO');
    const centroCirurgicoNewId = newSectorMap.get('CENTRO CIRURGICO');

    // Equipes de atendimento
    const equipesUpd = await client.query(
      `UPDATE equipes_atendimento 
       SET setor_id = $1 
       WHERE setor_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Tecnologia da Informação')`,
      [tiNewId]
    );
    console.log(`2. Remapeadas ${equipesUpd.rowCount} equipes de atendimento para "TI - TECNOLOGIA DA INFORMACAO".`);

    // Categorias
    const catUpd = await client.query(
      `UPDATE categorias 
       SET setor_responsavel_id = $1 
       WHERE setor_responsavel_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Tecnologia da Informação')`,
      [tiNewId]
    );
    console.log(`3. Remapeadas ${catUpd.rowCount} categorias de atendimento para "TI - TECNOLOGIA DA INFORMACAO".`);

    // Usuários com setor vinculado
    const usersTiUpd = await client.query(
      `UPDATE usuarios 
       SET setor_id = $1 
       WHERE setor_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Tecnologia da Informação')`,
      [tiNewId]
    );
    const usersBcUpd = await client.query(
      `UPDATE usuarios 
       SET setor_id = $1 
       WHERE setor_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Bloco Cirúrgico')`,
      [centroCirurgicoNewId]
    );
    console.log(`4. Remapeados ${usersTiUpd.rowCount + usersBcUpd.rowCount} usuários para novos setores correspondentes.`);

    // 5. Excluir dados operacionais e chamados de teste
    await client.query('DELETE FROM mensagens_chamados WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM historico_chamados WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM respostas_formulario WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM atribuicoes_chamados WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM avaliacoes WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM anexos WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM notificacoes WHERE chamado_id IS NOT NULL');
    const delChamados = await client.query('DELETE FROM chamados');
    await client.query('ALTER SEQUENCE seq_chamados_protocolo RESTART WITH 1000;');
    console.log(`5. Excluídos ${delChamados.rowCount} chamados de teste e todos os seus registros operacionais.`);

    // 6. Excluir os 18 setores antigos de teste
    const oldIds = oldSectors.map((s) => s.id);
    const delOldSectors = await client.query('DELETE FROM setores WHERE id = ANY($1::uuid[])', [oldIds]);
    console.log(`6. Excluídos ${delOldSectors.rowCount} setores antigos de teste.`);

    // 7. Validação pós-operação
    const finalSectors = parseInt((await client.query('SELECT COUNT(*) FROM setores')).rows[0].count, 10);
    const finalChamados = parseInt((await client.query('SELECT COUNT(*) FROM chamados')).rows[0].count, 10);
    const finalUsers = parseInt((await client.query('SELECT COUNT(*) FROM usuarios')).rows[0].count, 10);
    const finalEquipes = parseInt((await client.query('SELECT COUNT(*) FROM equipes_atendimento')).rows[0].count, 10);

    console.log('\n--- Situação do Banco após Operação ---');
    console.log(`• Total de setores ativos: ${finalSectors}`);
    console.log(`• Total de chamados:       ${finalChamados} (Zeradinho)`);
    console.log(`• Total de usuários:      ${finalUsers} (Todos preservados)`);
    console.log(`• Total de equipes:       ${finalEquipes} (Preservadas)`);

    if (isDryRun) {
      await client.query('ROLLBACK');
      console.log('\n==============================================================================');
      console.log('ℹ️  SIMULAÇÃO CONCLUÍDA COM SUCESSO! (ROLLBACK REALIZADO)');
      console.log('Nenhum dado foi gravado permanentemente no banco.');
      console.log('Para execução definitiva, utilize:');
      console.log('   node scripts/executar-limpeza-setores.js --executar');
      console.log('==============================================================================\n');
    } else {
      await client.query('COMMIT');
      console.log('\n==============================================================================');
      console.log('✅ OPERAÇÃO CONCLUÍDA E EFETIVADA NO BANCO POSTGRESQL! (COMMIT REALIZADO)');
      console.log('==============================================================================\n');
    }
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Erro na operação (ROLLBACK executado):', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Falha geral:', err);
  process.exit(1);
});
