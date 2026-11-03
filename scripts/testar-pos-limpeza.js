const http = require('http');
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

function postJson(urlPath, payload, token) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
    };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5002,
        path: urlPath,
        method: 'POST',
        headers,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function getJson(urlPath, token) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    http.get(
      {
        hostname: 'localhost',
        port: 5002,
        path: urlPath,
        headers,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    ).on('error', reject);
  });
}

async function runValidations() {
  const client = await pool.connect();
  console.log('==============================================================================');
  console.log('VALIDAÇÃO OBRIGATÓRIA PÓS-LIMPEZA E REORGANIZAÇÃO DE SETORES');
  console.log('==============================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASSOU] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FALHOU] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Confirmar que não existem chamados de teste
    const chamadosCount = parseInt((await client.query('SELECT COUNT(*) FROM chamados')).rows[0].count, 10);
    assert(chamadosCount === 0, `Nenhum chamado de teste remanescente (total: ${chamadosCount})`);

    // 2. Confirmar que não existem mensagens, históricos ou notificações órfãs
    const msgsCount = parseInt((await client.query('SELECT COUNT(*) FROM mensagens_chamados')).rows[0].count, 10);
    const histCount = parseInt((await client.query('SELECT COUNT(*) FROM historico_chamados')).rows[0].count, 10);
    const notifCount = parseInt((await client.query('SELECT COUNT(*) FROM notificacoes')).rows[0].count, 10);
    assert(msgsCount === 0 && histCount === 0 && notifCount === 0, `Mensagens (${msgsCount}), Históricos (${histCount}) e Notificações (${notifCount}) estão completamente zerados`);

    // 3. Confirmar indicadores da fila zerados na API
    const masterLogin = await postJson('/api/auth/login', { loginOrRe: 'master.admin', senha: 'sistech123' });
    const masterToken = masterLogin.data.token;
    assert(masterLogin.status === 200, `Login do Administrador Master com acesso total realizado`);

    const queueStats = await getJson('/api/tickets/queue-stats', masterToken);
    assert(
      queueStats.data.aguardando_atendimento === 0 && queueStats.data.em_atendimento === 0 && queueStats.data.resolvidos_hoje === 0,
      `Indicadores da fila zerados: aguardando=${queueStats.data.aguardando_atendimento}, atendimento=${queueStats.data.em_atendimento}, resolvidos=${queueStats.data.resolvidos_hoje}`
    );

    // 4. Confirmar que os setores foram importados corretamente (75 setores únicos)
    const sectorsRes = await getJson('/api/sectors?all=true', masterToken);
    const sectorsList = sectorsRes.data.sectors || [];
    assert(sectorsList.length === 75, `Total de setores importados: esperado 75, retornado pela API ${sectorsList.length}`);

    // 5. Confirmar que não existem setores duplicados
    const sectorNames = sectorsList.map((s) => s.nome.toUpperCase().trim());
    const uniqueNames = new Set(sectorNames);
    assert(uniqueNames.size === sectorsList.length, `Nenhum setor duplicado encontrado (${uniqueNames.size} nomes únicos)`);

    // 6. Confirmar que os usuários permanecem cadastrados (1.491)
    const usersCount = parseInt((await client.query('SELECT COUNT(*) FROM usuarios')).rows[0].count, 10);
    assert(usersCount === 1491, `Base de usuários preservada: esperado 1491, encontrado ${usersCount}`);

    // 7. Confirmar que os técnicos mantêm suas permissões
    const techCheck = await client.query("SELECT pode_atender FROM usuarios WHERE login = 'maiconspitzer'");
    assert(techCheck.rows[0]?.pode_atender === true, `Técnico Maicon Spitzer mantém permissão pode_atender = true`);

    // 8. Teste de Abertura de Novo Chamado com Setor Importado
    const admSector = sectorsList.find((s) => s.nome === 'ADMINISTRACAO');
    const softwareCat = (await client.query("SELECT id FROM categorias WHERE slug = 'software'")).rows[0]?.id;

    assert(admSector !== undefined, `Setor "ADMINISTRACAO" encontrado para teste de abertura`);

    console.log('\n--- Testando abertura de chamado com setor importado ---');
    const newTicketRes = await postJson(
      '/api/tickets',
      {
        categoria_id: softwareCat,
        setor_solicitante_id: admSector.id,
        titulo: 'Teste de Validação Operacional Pós-Limpeza',
        descricao: 'Validação da integração com novo setor e visualização na fila técnica.',
        prioridade: 'media',
      },
      masterToken
    );
    assert(newTicketRes.status === 201, `Novo chamado criado com sucesso! Protocolo: ${newTicketRes.data.ticket?.protocolo}`);
    const createdTicketId = newTicketRes.data.ticket?.id;

    // Verificar se o novo chamado aparece na fila técnica
    const queueTickets = await getJson('/api/tickets', masterToken);
    const foundInQueue = (queueTickets.data.tickets || []).some((t) => t.id === createdTicketId);
    assert(foundInQueue, `Novo chamado aparece corretamente na Fila Técnica com o novo setor`);

    // Limpar o chamado de validação para deixar o banco rigorosamente zerado
    if (createdTicketId) {
      await client.query('DELETE FROM mensagens_chamados WHERE chamado_id = $1', [createdTicketId]);
      await client.query('DELETE FROM historico_chamados WHERE chamado_id = $1', [createdTicketId]);
      await client.query('DELETE FROM notificacoes WHERE chamado_id = $1', [createdTicketId]);
      await client.query('DELETE FROM chamados WHERE id = $1', [createdTicketId]);
      await client.query('ALTER SEQUENCE seq_chamados_protocolo RESTART WITH 1000;');
      console.log('Chamado de validação limpo com sucesso.');
    }

    const finalCount = parseInt((await client.query('SELECT COUNT(*) FROM chamados')).rows[0].count, 10);
    assert(finalCount === 0, `Base de chamados 100% zerada e pronta para produção (total: ${finalCount})`);

    // 9. Confirmar assistente Chip
    const assistantRes = await postJson('/api/assistant/ask', { question: 'Como abrir chamado?' }, masterToken);
    assert(assistantRes.status === 200, `Assistente Chip operacional e respondendo com sucesso`);

  } catch (err) {
    console.error('Erro na validação:', err);
    failed++;
  } finally {
    client.release();
    await pool.end();
  }

  console.log('\n------------------------------------------------------------------------------');
  console.log(`RESULTADO DA VALIDAÇÃO: ${passed} testes passaram, ${failed} testes falharam.`);
  console.log('------------------------------------------------------------------------------\n');
  if (failed > 0) process.exit(1);
}

runValidations();
