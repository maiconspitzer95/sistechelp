const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sistech_desk',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function run() {
  const client = await pool.connect();
  try {
    console.log('=== 1. INFORMAÇÕES DE CONEXÃO DO BANCO POSTGRESQL ===');
    const dbInfo = await client.query('SELECT current_database() as db, current_user as usr, inet_server_addr() as host, inet_server_port() as port, version()');
    console.log('Banco de Dados:', dbInfo.rows[0].db);
    console.log('Usuário Conectado:', dbInfo.rows[0].usr);
    console.log('Host/Porta:', dbInfo.rows[0].host || 'localhost', dbInfo.rows[0].port || '5432');
    console.log('Versão:', dbInfo.rows[0].version);

    console.log('\n=== 2. SETORES ATUALMENTE CADASTRADOS NO BANCO ===');
    const setoresRes = await client.query('SELECT id, nome, sigla, eh_setor_atendimento, ativo FROM setores ORDER BY nome, sigla');
    console.log(`Total de setores cadastrados: ${setoresRes.rows.length}`);
    setoresRes.rows.forEach(s => {
      console.log(`  - ID: ${s.id} | Nome: "${s.nome}" | Sigla: "${s.sigla}" | Atendimento: ${s.eh_setor_atendimento} | Ativo: ${s.ativo}`);
    });

    console.log('\n=== 3. DEPENDÊNCIAS E RELACIONAMENTOS DOS SETORES ===');
    // Usuários vinculados a setores
    const usersWithSector = await client.query(`
      SELECT u.id, u.nome, u.login, u.re, p.codigo as perfil, s.nome as setor_nome, s.id as setor_id
      FROM usuarios u
      JOIN setores s ON s.id = u.setor_id
      JOIN perfis p ON p.id = u.perfil_id
    `);
    console.log(`Usuários com setor vinculado (${usersWithSector.rows.length}):`);
    usersWithSector.rows.forEach(u => {
      console.log(`  - [${u.perfil}] ${u.nome} (login: ${u.login}) -> Setor: "${u.setor_nome}" (${u.setor_id})`);
    });

    // Equipes de atendimento vinculadas a setores
    const equipesRes = await client.query(`
      SELECT e.id, e.nome, e.setor_id, s.nome as setor_nome, e.ativo
      FROM equipes_atendimento e
      LEFT JOIN setores s ON s.id = e.setor_id
    `);
    console.log(`\nEquipes de atendimento vinculadas (${equipesRes.rows.length}):`);
    equipesRes.rows.forEach(e => {
      console.log(`  - Equipe ID: ${e.id} | Nome: "${e.nome}" | Setor: "${e.setor_nome}" (${e.setor_id}) | Ativo: ${e.ativo}`);
    });

    // Categorias vinculadas a setores responsáveis
    const categoriasRes = await client.query(`
      SELECT c.id, c.nome, c.slug, c.setor_responsavel_id, s.nome as setor_nome
      FROM categorias c
      LEFT JOIN setores s ON s.id = c.setor_responsavel_id
    `);
    console.log(`\nCategorias com setor responsável (${categoriasRes.rows.length}):`);
    categoriasRes.rows.forEach(c => {
      console.log(`  - Categoria: "${c.nome}" (slug: ${c.slug}) -> Setor: "${c.setor_nome}" (${c.setor_responsavel_id})`);
    });

    console.log('\n=== 4. CHAMADOS DE TESTE IDENTIFICADOS PARA EXCLUSÃO ===');
    const chamadosRes = await client.query(`
      SELECT c.id, c.protocolo, c.titulo, c.status, c.prioridade, c.created_at,
             u.nome as solicitante_nome, u.login as solicitante_login,
             t.nome as tecnico_nome,
             cat.nome as categoria_nome,
             ss.nome as setor_solicitante,
             sa.nome as setor_atendimento
      FROM chamados c
      LEFT JOIN usuarios u ON u.id = c.solicitante_id
      LEFT JOIN usuarios t ON t.id = c.tecnico_id
      LEFT JOIN categorias cat ON cat.id = c.categoria_id
      LEFT JOIN setores ss ON ss.id = c.setor_solicitante_id
      LEFT JOIN setores sa ON sa.id = c.setor_atendimento_id
      ORDER BY c.created_at ASC
    `);
    console.log(`Total de chamados encontrados: ${chamadosRes.rows.length}`);
    chamadosRes.rows.forEach(c => {
      console.log(`  - Protocolo: ${c.protocolo} | Título: "${c.titulo}" | Status: ${c.status} | Solicitante: ${c.solicitante_nome} | Técnico: ${c.tecnico_nome || 'Nenhum'}`);
    });

    console.log('\n=== 5. REGISTROS OPERACIONAIS DEPENDENTES DOS CHAMADOS ===');
    const msgsCount = await client.query('SELECT COUNT(*) FROM mensagens_chamados');
    const anexosCount = await client.query('SELECT COUNT(*) FROM anexos');
    const histCount = await client.query('SELECT COUNT(*) FROM historico_chamados');
    const atribCount = await client.query('SELECT COUNT(*) FROM atribuicoes_chamados');
    const avalCount = await client.query('SELECT COUNT(*) FROM avaliacoes');
    const respCount = await client.query('SELECT COUNT(*) FROM respostas_formulario');
    const notifCount = await client.query('SELECT COUNT(*) FROM notificacoes WHERE chamado_id IS NOT NULL');
    const notifSemChamado = await client.query('SELECT COUNT(*) FROM notificacoes WHERE chamado_id IS NULL');

    console.log(`• Mensagens de chamados:       ${msgsCount.rows[0].count}`);
    console.log(`• Anexos de chamados:          ${anexosCount.rows[0].count}`);
    console.log(`• Histórico de eventos:        ${histCount.rows[0].count}`);
    console.log(`• Atribuições de chamados:     ${atribCount.rows[0].count}`);
    console.log(`• Avaliações de atendimento:   ${avalCount.rows[0].count}`);
    console.log(`• Respostas de formulários:    ${respCount.rows[0].count}`);
    console.log(`• Notificações de chamados:    ${notifCount.rows[0].count}`);
    console.log(`• Outras Notificações gerais:  ${notifSemChamado.rows[0].count}`);

    console.log('\n=== 6. CONSTRAINTS E CHAVES ESTRANGEIRAS NA TABELA SETORES ===');
    const fks = await client.query(`
      SELECT
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        rc.delete_rule
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.referential_constraints AS rc
        ON tc.constraint_name = rc.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE ccu.table_name = 'setores';
    `);
    fks.rows.forEach(f => {
      console.log(`  - Tabela: ${f.table_name}.${f.column_name} -> setores.${f.foreign_column_name} (ON DELETE: ${f.delete_rule})`);
    });

  } catch (err) {
    console.error('Erro na inspeção:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
