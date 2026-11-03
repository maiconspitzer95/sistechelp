const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const http = require('http');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const JWT_SECRET = process.env.JWT_SECRET || 'sistech_desk_secret_key_santacasa_2026_super_secure';

async function makeRequest(app, method, url, token, body = null) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const bodyData = body ? JSON.stringify(body) : null;
      if (bodyData) {
        headers['Content-Length'] = Buffer.byteLength(bodyData);
      }

      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: url,
          method,
          headers,
        },
        (res) => {
          let resData = '';
          res.on('data', (chunk) => (resData += chunk));
          res.on('end', () => {
            server.close();
            let parsed = {};
            try {
              parsed = JSON.parse(resData);
            } catch (e) {
              parsed = { raw: resData };
            }
            resolve({ status: res.statusCode, data: parsed });
          });
        }
      );

      req.on('error', (err) => {
        server.close();
        reject(err);
      });

      if (bodyData) {
        req.write(bodyData);
      }
      req.end();
    });
  });
}

async function run18Tests() {
  console.log('================================================================');
  console.log('🏥 SISTECH DESK — BATERIA DE TESTES DOS 18 CENÁRIOS OBRIGATÓRIOS');
  console.log('================================================================\n');

  const client = await pool.connect();
  let passed = 0;
  let failed = 0;

  function assert(condition, testNum, desc) {
    if (condition) {
      console.log(`✅ [CENÁRIO ${testNum}] ${desc}`);
      passed++;
    } else {
      console.error(`❌ [CENÁRIO ${testNum}] FALHOU: ${desc}`);
      failed++;
    }
  }

  try {
    // 0. Carregar app compilado
    const app = require('../server/dist/server.js').app;

    // 1. Obter grupos
    const grpRes = await client.query('SELECT id, slug, nome FROM equipes_atendimento ORDER BY slug');
    const grpMap = Object.fromEntries(grpRes.rows.map((r) => [r.slug, r.id]));
    const tiGroupId = grpMap['ti'];
    const mktGroupId = grpMap['marketing'];
    const manGroupId = grpMap['manutencao'];

    // 2. Obter categorias
    const catRes = await client.query('SELECT id, slug, grupo_atendimento_id FROM categorias');
    const catMap = Object.fromEntries(catRes.rows.map((r) => [r.slug, r]));

    // 3. Preparar usuários para os testes
    // 3.1 Colaboradora
    const colabRes = await client.query("SELECT id, nome, login, setor_id FROM usuarios WHERE login = 'marina.santos'");
    const colabUser = colabRes.rows[0];

    // 3.2 Técnico TI
    const tecTiRes = await client.query("SELECT id, nome, login, setor_id FROM usuarios WHERE login = 'maiconspitzer'");
    const tecTiUser = tecTiRes.rows[0];
    // Garantir vínculo exclusivo em TI
    await client.query("DELETE FROM usuarios_equipes WHERE usuario_id = $1", [tecTiUser.id]);
    await client.query("INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo) VALUES ($1, $2, 'atendente', true)", [tecTiUser.id, tiGroupId]);

    // 3.3 Gestor TI
    const gestTiRes = await client.query("SELECT id, nome, login, setor_id FROM usuarios WHERE login = 'gabriel'");
    const gestTiUser = gestTiRes.rows[0];
    await client.query("DELETE FROM usuarios_equipes WHERE usuario_id = $1", [gestTiUser.id]);
    await client.query("INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo) VALUES ($1, $2, 'gestor', true)", [gestTiUser.id, tiGroupId]);

    // 3.4 Atendente Comunicação e Marketing
    const tecMktRes = await client.query("SELECT id, nome, login, setor_id FROM usuarios WHERE login = 'rafael'");
    const tecMktUser = tecMktRes.rows[0];
    await client.query("DELETE FROM usuarios_equipes WHERE usuario_id = $1", [tecMktUser.id]);
    await client.query("INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo) VALUES ($1, $2, 'atendente', true)", [tecMktUser.id, mktGroupId]);
    await client.query("UPDATE usuarios SET pode_atender = true WHERE id = $1", [tecMktUser.id]);

    // 3.5 Atendente Manutenção
    const tecManRes = await client.query("SELECT id, nome, login, setor_id FROM usuarios WHERE login = 'cristian'");
    const tecManUser = tecManRes.rows[0];
    await client.query("DELETE FROM usuarios_equipes WHERE usuario_id = $1", [tecManUser.id]);
    await client.query("INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo) VALUES ($1, $2, 'atendente', true)", [tecManUser.id, manGroupId]);
    await client.query("UPDATE usuarios SET pode_atender = true WHERE id = $1", [tecManUser.id]);

    // 3.6 Master Admin
    const masterRes = await client.query("SELECT id, nome, login, setor_id FROM usuarios WHERE login = 'master.admin'");
    const masterUser = masterRes.rows[0];

    // Gerar Tokens JWT
    const tokenColab = jwt.sign({ id: colabUser.id, perfil: 'colaborador' }, JWT_SECRET);
    const tokenTecTi = jwt.sign({ id: tecTiUser.id, perfil: 'tecnico' }, JWT_SECRET);
    const tokenGestTi = jwt.sign({ id: gestTiUser.id, perfil: 'gestor' }, JWT_SECRET);
    const tokenTecMkt = jwt.sign({ id: tecMktUser.id, perfil: 'tecnico' }, JWT_SECRET);
    const tokenTecMan = jwt.sign({ id: tecManUser.id, perfil: 'tecnico' }, JWT_SECRET);
    const tokenMaster = jwt.sign({ id: masterUser.id, perfil: 'master' }, JWT_SECRET);

    const testTicketIds = [];

    // =========================================================================
    // CENÁRIO 1: Colaborador abre chamado de Software — aparece somente na fila da TI
    // =========================================================================
    const t1 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['software'].id,
      titulo: 'Erro ao abrir prontuário eletrônico PEP',
      descricao: 'Sistema trava na tela de login após atualização',
      vnc_ou_ip: '10.0.12.34',
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketSoftwareId = t1.data?.ticket?.id;
    testTicketIds.push(ticketSoftwareId);

    // Verificar na fila da TI vs Mkt vs Man
    const qTi1 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const qMkt1 = await makeRequest(app, 'GET', '/api/tickets', tokenTecMkt);
    const inTi1 = (qTi1.data.tickets || []).some((x) => x.id === ticketSoftwareId);
    const inMkt1 = (qMkt1.data.tickets || []).some((x) => x.id === ticketSoftwareId);
    assert(inTi1 && !inMkt1, 1, 'Chamado de Software encaminhado para a TI e invisível para Marketing');

    // =========================================================================
    // CENÁRIO 2: Colaborador abre chamado de Hardware — aparece somente na fila da TI
    // =========================================================================
    const t2 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['hardware-rede'].id,
      titulo: 'Impressora com luz vermelha piscando',
      descricao: 'Impressora do posto não puxa papel',
      vnc_ou_ip: 'TI-BC-02',
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketHwId = t2.data?.ticket?.id;
    testTicketIds.push(ticketHwId);

    const qTi2 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const qMan2 = await makeRequest(app, 'GET', '/api/tickets', tokenTecMan);
    const inTi2 = (qTi2.data.tickets || []).some((x) => x.id === ticketHwId);
    const inMan2 = (qMan2.data.tickets || []).some((x) => x.id === ticketHwId);
    assert(inTi2 && !inMan2, 2, 'Chamado de Hardware encaminhado para a TI e invisível para Manutenção');

    // =========================================================================
    // CENÁRIO 3: Colaborador abre chamado de Solicitar Login — aparece somente na fila da TI
    // =========================================================================
    const t3 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['solicitar-login'].id,
      colaboradores_acesso: [{ nome: 'Carlos Silva', re: '99881', setor: 'Bloco Cirúrgico', cargo: 'Enfermeiro' }],
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketLoginId = t3.data?.ticket?.id;
    testTicketIds.push(ticketLoginId);

    const qTi3 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const inTi3 = (qTi3.data.tickets || []).some((x) => x.id === ticketLoginId);
    assert(inTi3, 3, 'Chamado de Solicitar Login encaminhado para a TI com colaboradores dinâmicos');

    // =========================================================================
    // CENÁRIO 4: Colaborador abre chamado de Relatório — aparece somente na fila da TI
    // =========================================================================
    const t4 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['relatorio'].id,
      respostas: {
        titulo_relatorio: 'Relatório Mensal de Cirurgias',
        sistema_origem: 'SISHOS / Bloco',
        necessidades_relatorio: 'Extração em Excel contendo cirurgias por médico',
      },
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketRelId = t4.data?.ticket?.id;
    testTicketIds.push(ticketRelId);

    const qTi4 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const inTi4 = (qTi4.data.tickets || []).some((x) => x.id === ticketRelId);
    assert(inTi4, 4, 'Chamado de Relatório encaminhado para a TI');

    // =========================================================================
    // CENÁRIO 5: Colaborador abre chamado de Novo Software — aparece somente na fila da TI
    // =========================================================================
    const t5 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['novo-programa'].id,
      respostas: {
        descreva_software: 'Sistema de triagem digital de leitos',
        processo_atual: 'Planilha manual impressa',
        beneficios_esperados: 'Redução de 40% no tempo de espera do leito',
      },
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketNovoSwId = t5.data?.ticket?.id;
    testTicketIds.push(ticketNovoSwId);

    const qTi5 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const inTi5 = (qTi5.data.tickets || []).some((x) => x.id === ticketNovoSwId);
    assert(inTi5, 5, 'Chamado de Novo Software encaminhado para a TI');

    // =========================================================================
    // CENÁRIO 6: Colaborador abre chamado de Comunicação e Marketing — aparece somente na fila de Comunicação e Marketing
    // =========================================================================
    const t6 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['marketing'].id,
      titulo: 'Solicitação de arte para campanha de vacinação',
      descricao: 'Descreva o que precisa ser realizado pela equipe de Comunicação e Marketing.',
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketMktId = t6.data?.ticket?.id;
    testTicketIds.push(ticketMktId);

    const qMkt6 = await makeRequest(app, 'GET', '/api/tickets', tokenTecMkt);
    const qTi6 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const inMkt6 = (qMkt6.data.tickets || []).some((x) => x.id === ticketMktId);
    const inTi6 = (qTi6.data.tickets || []).some((x) => x.id === ticketMktId);
    assert(inMkt6 && !inTi6, 6, 'Chamado de Comunicação e Marketing aparece exclusivamente para Marketing (não para TI)');

    // =========================================================================
    // CENÁRIO 7: Colaborador abre chamado de Manutenção — aparece somente na fila da Manutenção
    // =========================================================================
    const t7 = await makeRequest(app, 'POST', '/api/tickets', tokenColab, {
      categoria_id: catMap['manutencao'].id,
      titulo: 'Ar-condicionado não está funcionando',
      descricao: 'Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.',
      setor_solicitante_id: colabUser.setor_id,
    });
    const ticketManId = t7.data?.ticket?.id;
    testTicketIds.push(ticketManId);

    const qMan7 = await makeRequest(app, 'GET', '/api/tickets', tokenTecMan);
    const qTi7 = await makeRequest(app, 'GET', '/api/tickets', tokenTecTi);
    const inMan7 = (qMan7.data.tickets || []).some((x) => x.id === ticketManId);
    const inTi7 = (qTi7.data.tickets || []).some((x) => x.id === ticketManId);
    assert(inMan7 && !inTi7, 7, 'Chamado de Manutenção aparece exclusivamente para Manutenção (não para TI)');

    // =========================================================================
    // CENÁRIO 8: Técnico da TI tenta consultar chamado da Manutenção diretamente pela API — acesso negado (403)
    // =========================================================================
    const res8 = await makeRequest(app, 'GET', `/api/tickets/${ticketManId}`, tokenTecTi);
    assert(res8.status === 403, 8, `Técnico da TI bloqueado com HTTP 403 ao tentar ver chamado da Manutenção (status: ${res8.status})`);

    // =========================================================================
    // CENÁRIO 9: Atendente da Manutenção tenta consultar chamado da TI — acesso negado (403)
    // =========================================================================
    const res9 = await makeRequest(app, 'GET', `/api/tickets/${ticketSoftwareId}`, tokenTecMan);
    assert(res9.status === 403, 9, `Atendente da Manutenção bloqueado com HTTP 403 ao tentar ver chamado da TI (status: ${res9.status})`);

    // =========================================================================
    // CENÁRIO 10: Atendente da Comunicação e Marketing tenta consultar chamado da TI — acesso negado (403)
    // =========================================================================
    const res10 = await makeRequest(app, 'GET', `/api/tickets/${ticketSoftwareId}`, tokenTecMkt);
    assert(res10.status === 403, 10, `Atendente de Marketing bloqueado com HTTP 403 ao tentar ver chamado da TI (status: ${res10.status})`);

    // =========================================================================
    // CENÁRIO 11: Gestor da TI visualiza os chamados do seu grupo
    // =========================================================================
    const res11 = await makeRequest(app, 'GET', `/api/tickets/${ticketSoftwareId}`, tokenGestTi);
    assert(res11.status === 200 && res11.data?.ticket?.id === ticketSoftwareId, 11, 'Gestor da TI visualizou com sucesso o chamado da TI');

    // =========================================================================
    // CENÁRIO 12: Master visualiza todos os grupos
    // =========================================================================
    const res12Ti = await makeRequest(app, 'GET', `/api/tickets/${ticketSoftwareId}`, tokenMaster);
    const res12Mkt = await makeRequest(app, 'GET', `/api/tickets/${ticketMktId}`, tokenMaster);
    const res12Man = await makeRequest(app, 'GET', `/api/tickets/${ticketManId}`, tokenMaster);
    assert(
      res12Ti.status === 200 && res12Mkt.status === 200 && res12Man.status === 200,
      12,
      'Administrador Master possui acesso transparente e irrestrito aos chamados de todos os grupos'
    );

    // =========================================================================
    // CENÁRIO 13: Técnico assume chamado do seu grupo
    // =========================================================================
    const res13 = await makeRequest(app, 'POST', `/api/tickets/${ticketSoftwareId}/assign`, tokenTecTi, {});
    assert(
      res13.status === 200 && res13.data?.ticket?.tecnico_id === tecTiUser.id && res13.data?.ticket?.status === 'em_atendimento',
      13,
      'Técnico assumiu atomicamente o chamado da TI mudando status para em_atendimento'
    );

    // =========================================================================
    // CENÁRIO 14: O chamado aparece exclusivamente em Meus Atendimentos do responsável
    // =========================================================================
    const res14Maicon = await makeRequest(app, 'GET', '/api/tickets/my-assigned', tokenTecTi);
    const res14Rafael = await makeRequest(app, 'GET', '/api/tickets/my-assigned', tokenTecMkt);
    const inMaicon = (res14Maicon.data?.tickets || []).some((x) => x.id === ticketSoftwareId);
    const inRafael = (res14Rafael.data?.tickets || []).some((x) => x.id === ticketSoftwareId);
    assert(inMaicon && !inRafael, 14, 'Chamado assumido aparece exclusivamente em Meus Atendimentos do responsável');

    // =========================================================================
    // CENÁRIO 15: Indicadores mostram valores separados por grupo
    // =========================================================================
    const statsTi = await makeRequest(app, 'GET', `/api/dashboard/overview?grupo_id=${tiGroupId}`, tokenMaster);
    const statsMkt = await makeRequest(app, 'GET', `/api/dashboard/overview?grupo_id=${mktGroupId}`, tokenMaster);
    const statsMan = await makeRequest(app, 'GET', `/api/dashboard/overview?grupo_id=${manGroupId}`, tokenMaster);
    const totalTi = Number(statsTi.data?.resumo?.total || 0);
    const totalMkt = Number(statsMkt.data?.resumo?.total || 0);
    const totalMan = Number(statsMan.data?.resumo?.total || 0);
    assert(
      totalTi >= 5 && totalMkt === 1 && totalMan === 1,
      15,
      `Indicadores calculados separadamente por grupo (TI: ${totalTi}, Mkt: ${totalMkt}, Man: ${totalMan})`
    );

    // =========================================================================
    // CENÁRIO 16: Notificações chegam somente aos usuários autorizados
    // =========================================================================
    // No chamado de Marketing aberto anteriormente, verificar notificações de tecMkt vs tecTi
    const notifMkt = await client.query('SELECT * FROM notificacoes WHERE usuario_id = $1 AND chamado_id = $2', [tecMktUser.id, ticketMktId]);
    const notifTi = await client.query('SELECT * FROM notificacoes WHERE usuario_id = $1 AND chamado_id = $2', [tecTiUser.id, ticketMktId]);
    assert(
      notifMkt.rows.length >= 1 && notifTi.rows.length === 0,
      16,
      'Notificações técnicas de novo chamado chegam exclusivamente para os integrantes do grupo responsável'
    );

    // =========================================================================
    // CENÁRIO 17: Colaborador continua visualizando seus próprios chamados independentemente do grupo
    // =========================================================================
    const colabTicketsRes = await makeRequest(app, 'GET', '/api/tickets?apenas_meus=true', tokenColab);
    const colabTicketIds = (colabTicketsRes.data?.tickets || []).map((x) => x.id);
    const hasTi = colabTicketIds.includes(ticketSoftwareId);
    const hasMkt = colabTicketIds.includes(ticketMktId);
    const hasMan = colabTicketIds.includes(ticketManId);
    assert(
      hasTi && hasMkt && hasMan,
      17,
      'Colaborador visualiza perfeitamente todos os seus chamados abertos em TI, Marketing e Manutenção'
    );

    // =========================================================================
    // CENÁRIO 18: Chat e histórico continuam funcionando
    // =========================================================================
    const sendMsgRes = await makeRequest(app, 'POST', `/api/chat/${ticketMktId}`, tokenColab, {
      conteudo: 'Olá equipe de Marketing, o formato desejado é PDF para impressão em A3.',
    });
    const listMsgRes = await makeRequest(app, 'GET', `/api/chat/${ticketMktId}`, tokenTecMkt);
    const msgs = listMsgRes.data?.messages || [];
    const hasMsg = msgs.some((m) => m.conteudo.includes('PDF para impressão em A3'));

    const histRes = await client.query('SELECT * FROM historico_chamados WHERE chamado_id = $1', [ticketMktId]);
    assert(
      sendMsgRes.status === 201 && hasMsg && histRes.rows.length >= 1,
      18,
      'Chat em tempo real e histórico de eventos persistem e operam perfeitamente nos novos grupos'
    );

    console.log('\n================================================================');
    console.log(`📊 RESULTADO FINAL: ${passed}/18 CENÁRIOS APROVADOS (${failed} FALHAS)`);
    console.log('================================================================\n');

    if (failed === 0) {
      console.log('🎉 TODOS OS 18 CENÁRIOS OBRIGATÓRIOS FORAM VALIDADOS COM SUCESSO!');
    } else {
      process.exit(1);
    }
  } catch (err) {
    console.error('💥 Erro fatal durante a execução dos testes:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run18Tests().catch(console.error);
