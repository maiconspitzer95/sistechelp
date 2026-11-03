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

async function simulate() {
  const client = await pool.connect();
  console.log('==============================================================================');
  console.log('SIMULAÇÃO DE LIMPEZA OPERACIONAL E REORGANIZAÇÃO DE SETORES');
  console.log('Modo: SIMULAÇÃO COM ROLLBACK (NENHUM REGISTRO SERÁ ALTERADO DEFINITIVAMENTE)');
  console.log('==============================================================================\n');

  try {
    await client.query('BEGIN');

    // 1. Ler e analisar setores.csv
    const csvPath = path.resolve(__dirname, '..', 'setores.csv');
    const content = fs.readFileSync(csvPath, 'utf8');
    const lines = content.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

    const uniqueSectors = [];
    const seen = new Set();
    let duplicatesCount = 0;

    for (const line of lines) {
      const norm = line.toUpperCase().trim();
      if (seen.has(norm)) {
        duplicatesCount++;
      } else {
        seen.add(norm);
        uniqueSectors.push(norm);
      }
    }

    console.log(`📄 Arquivo setores.csv:`);
    console.log(`• Total de linhas lidas:          ${lines.length}`);
    console.log(`• Setores únicos identificados:   ${uniqueSectors.length}`);
    console.log(`• Linhas duplicadas descartadas:  ${duplicatesCount} (ex: LAVANDERIA)\n`);

    // 2. Setores atuais no banco
    const oldSectors = (await client.query('SELECT id, nome, sigla FROM setores')).rows;
    console.log(`🏢 Setores atualmente cadastrados no banco: ${oldSectors.length}`);

    // 3. Chamados e dados operacionais a excluir
    const chamados = (await client.query('SELECT id, protocolo, titulo FROM chamados')).rows;
    const msgsCount = parseInt((await client.query('SELECT COUNT(*) FROM mensagens_chamados')).rows[0].count, 10);
    const histCount = parseInt((await client.query('SELECT COUNT(*) FROM historico_chamados')).rows[0].count, 10);
    const respCount = parseInt((await client.query('SELECT COUNT(*) FROM respostas_formulario')).rows[0].count, 10);
    const notifCount = parseInt((await client.query('SELECT COUNT(*) FROM notificacoes WHERE chamado_id IS NOT NULL')).rows[0].count, 10);

    console.log(`\n🧹 Chamados e registros operacionais identificados para limpeza:`);
    console.log(`• Chamados de teste:             ${chamados.length} registros (${chamados.map(c => c.protocolo).join(', ')})`);
    console.log(`• Mensagens de chat vinculadas:  ${msgsCount} registros`);
    console.log(`• Históricos de chamados:        ${histCount} registros`);
    console.log(`• Respostas de formulários:      ${respCount} registros`);
    console.log(`• Notificações de chamados:      ${notifCount} registros`);

    // 4. Testar a inserção dos novos setores
    // Como a tabela setores possui 'sigla VARCHAR(50) NOT NULL', vamos garantir que sigla receba um valor técnico
    // ou que a coluna permita nulo se já ajustada.
    const newSectorMap = new Map(); // nome -> id
    for (const sectorName of uniqueSectors) {
      // Gerar sigla técnica automática para manter compatibilidade com consultas legadas que leem sigla
      const siglaTecnica = sectorName
        .replace(/[^A-Z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 45) || 'SETOR';

      const ehAtend = sectorName.includes('TECNOLOGIA DA INFORMACAO');
      const insRes = await client.query(
        `INSERT INTO setores (nome, sigla, eh_setor_atendimento, ativo)
         VALUES ($1, $2, $3, true)
         RETURNING id, nome`,
        [sectorName, siglaTecnica, ehAtend]
      );
      newSectorMap.set(sectorName, insRes.rows[0].id);
    }
    console.log(`\n✅ Simulação de inserção: ${newSectorMap.size} novos setores inseridos com sucesso.`);

    // 5. Estratégia de Remapeamento seguro para não acionar CASCADE
    const tiNewId = newSectorMap.get('TI - TECNOLOGIA DA INFORMACAO');
    const centroCirurgicoNewId = newSectorMap.get('CENTRO CIRURGICO');

    if (!tiNewId) throw new Error('Setor TI não encontrado nos novos setores importados.');

    // Remapear equipes_atendimento antes de excluir setores antigos
    const equipesUpdated = await client.query(
      `UPDATE equipes_atendimento SET setor_id = $1 WHERE setor_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Tecnologia da Informação')`,
      [tiNewId]
    );
    console.log(`• Equipes de atendimento remapeadas para "${'TI - TECNOLOGIA DA INFORMACAO'}": ${equipesUpdated.rowCount} registros`);

    // Remapear categorias
    const categoriasUpdated = await client.query(
      `UPDATE categorias SET setor_responsavel_id = $1 WHERE setor_responsavel_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Tecnologia da Informação')`,
      [tiNewId]
    );
    console.log(`• Categorias de chamados remapeadas para "${'TI - TECNOLOGIA DA INFORMACAO'}": ${categoriasUpdated.rowCount} registros`);

    // Remapear usuários da TI e do Bloco Cirúrgico
    const usersTiUpdated = await client.query(
      `UPDATE usuarios SET setor_id = $1 WHERE setor_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Tecnologia da Informação')`,
      [tiNewId]
    );
    const usersBcUpdated = await client.query(
      `UPDATE usuarios SET setor_id = $1 WHERE setor_id IN (SELECT id FROM setores WHERE id != $1 AND nome = 'Bloco Cirúrgico')`,
      [centroCirurgicoNewId]
    );
    console.log(`• Usuários remapeados para novos setores: ${usersTiUpdated.rowCount + usersBcUpdated.rowCount} usuários (TI e Centro Cirúrgico)`);

    // 6. Testar limpeza dos chamados de teste
    // Excluir dados operacionais dependentes
    await client.query('DELETE FROM mensagens_chamados WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM historico_chamados WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM respostas_formulario WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM atribuicoes_chamados WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM avaliacoes WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM anexos WHERE chamado_id IN (SELECT id FROM chamados)');
    await client.query('DELETE FROM notificacoes WHERE chamado_id IS NOT NULL');
    const chamadosDel = await client.query('DELETE FROM chamados');
    console.log(`• Chamados de teste excluídos: ${chamadosDel.rowCount} chamados.`);

    // 7. Excluir os 18 setores antigos de teste
    const oldIds = oldSectors.map(s => s.id);
    const delSectors = await client.query('DELETE FROM setores WHERE id = ANY($1::uuid[])', [oldIds]);
    console.log(`• Setores antigos excluídos: ${delSectors.rowCount} setores de teste removidos.`);

    // 8. Validações finais dentro da transação
    const finalSectorsCount = parseInt((await client.query('SELECT COUNT(*) FROM setores')).rows[0].count, 10);
    const finalChamadosCount = parseInt((await client.query('SELECT COUNT(*) FROM chamados')).rows[0].count, 10);
    const finalUsersCount = parseInt((await client.query('SELECT COUNT(*) FROM usuarios')).rows[0].count, 10);
    const finalEquipesCount = parseInt((await client.query('SELECT COUNT(*) FROM equipes_atendimento')).rows[0].count, 10);
    const finalCategoriasCount = parseInt((await client.query('SELECT COUNT(*) FROM categorias')).rows[0].count, 10);

    console.log('\n=== RESULTADO APÓS AS ETAPAS SIMULADAS ===');
    console.log(`• Setores ativos no sistema:     ${finalSectorsCount} (esperado 75)`);
    console.log(`• Chamados remanescentes:        ${finalChamadosCount} (esperado 0)`);
    console.log(`• Usuários preservados:          ${finalUsersCount} (esperado 1490)`);
    console.log(`• Equipes preservadas:           ${finalEquipesCount} (esperado 2)`);
    console.log(`• Categorias preservadas:        ${finalCategoriasCount} (esperado 5)`);

    // Rollback para garantir que nada foi alterado
    await client.query('ROLLBACK');
    console.log('\n==============================================================================');
    console.log('✅ SIMULAÇÃO CONCLUÍDA COM TOTAL SUCESSO! ROLLBACK EXECUTADO.');
    console.log('Nenhum dado real foi alterado no banco de dados.');
    console.log('==============================================================================\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Erro na simulação:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

simulate();
