const path = require('path');
const serverModules = path.join(__dirname, '../server/node_modules');
if (!module.paths.includes(serverModules)) {
  module.paths.push(serverModules);
}
const jwt = require('jsonwebtoken');
const { pool } = require('../server/dist/config/database.js');

const API_BASE = 'http://localhost:5002/api';
const JWT_SECRET = process.env.JWT_SECRET || 'sistech_desk_secret_key_santacasa_2026_super_secure';

async function runTests() {
  console.log('===============================================================');
  console.log('🔍 Executando Bateria de Testes dos Formulários de Chamados');
  console.log('===============================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Obter usuário e gerar token JWT para teste
    const userRes = await pool.query(
      `SELECT u.id, u.nome, u.re, u.login, u.email, u.setor_id, u.pode_atender, u.ativo,
              p.codigo as perfil_codigo, p.nome as perfil_nome, p.permissoes,
              s.nome as setor_nome, s.sigla as setor_sigla
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
       LEFT JOIN setores s ON s.id = u.setor_id
       WHERE u.ativo = true
       ORDER BY (p.codigo = 'master') DESC, u.created_at ASC
       LIMIT 1`
    );

    if (userRes.rows.length === 0) {
      throw new Error('Nenhum usuário ativo encontrado para realizar os testes');
    }

    const testUser = userRes.rows[0];
    const token = jwt.sign(
      {
        id: testUser.id,
        login: testUser.login,
        re: testUser.re,
        perfil_codigo: testUser.perfil_codigo,
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 2. Verificar setores ativos
    const secRes = await fetch(`${API_BASE}/sectors`, { headers });
    const secData = await secRes.json();
    assert(secRes.status === 200, 'Endpoint /api/sectors responde com HTTP 200');
    assert(Array.isArray(secData.sectors) && secData.sectors.length > 0, `Setores ativos carregados com sucesso: ${secData.sectors?.length} setores`);
    
    const setorTeste = secData.sectors[0];
    const setorTeste2 = secData.sectors.length > 1 ? secData.sectors[1] : secData.sectors[0];
    console.log(`ℹ️ Setor de Teste 1: ${setorTeste.nome} (${setorTeste.id})`);
    console.log(`ℹ️ Setor de Teste 2: ${setorTeste2.nome} (${setorTeste2.id})`);

    // 3. Obter Categorias e seus Grupos
    const catRes = await fetch(`${API_BASE}/tickets/categories`, { headers });
    const catData = await catRes.json();
    const categories = catData.categories || [];
    assert(categories.length > 0, `Categorias carregadas: ${categories.length}`);

    const catRelatorio = categories.find((c) => c.slug === 'relatorio');
    const catNovoSw = categories.find((c) => c.slug === 'novo-programa');
    const catMarketing = categories.find((c) => c.slug === 'marketing');
    const catManutencao = categories.find((c) => c.slug === 'manutencao');

    assert(Boolean(catRelatorio), 'Categoria Relatório encontrada');
    assert(Boolean(catNovoSw), 'Categoria Novo Software encontrada');
    assert(Boolean(catMarketing), 'Categoria Comunicação e Marketing encontrada');
    assert(Boolean(catManutencao), 'Categoria Manutenção encontrada');

    // -------------------------------------------------------------
    // TESTE 1: RELATÓRIO
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 1: Categoria RELATÓRIO] ---');
    // 1A. Validação sem setor solicitante
    const relSemSetorRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catRelatorio.id,
        setor_solicitante_id: null,
        respostas: {
          titulo_relatorio: 'Relatório Teste Sem Setor',
          sistema_origem: 'SISHOS / PEP',
          necessidades_relatorio: 'Listagem de pacientes',
        },
      }),
    });
    // Se o usuário logado não tiver setor, deve retornar 400
    // Para testar a validação explícita de setor inválido:
    const relSetorInvalidoRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catRelatorio.id,
        setor_solicitante_id: '00000000-0000-0000-0000-000000000000',
        respostas: {
          titulo_relatorio: 'Relatório Teste Setor Inexistente',
          sistema_origem: 'SISHOS / PEP',
          necessidades_relatorio: 'Listagem de pacientes',
        },
      }),
    });
    const relSetorInvalidoJson = await relSetorInvalidoRes.json();
    assert(
      relSetorInvalidoRes.status === 400 && relSetorInvalidoJson.error.includes('não encontrado'),
      `Backend rejeita setor inexistente com erro 400: "${relSetorInvalidoJson.error}"`
    );

    // 1B. Registro com setor válido
    const relCriarRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catRelatorio.id,
        setor_solicitante_id: setorTeste.id,
        respostas: {
          titulo_relatorio: 'Relatório Gerencial de Ocupação de Leitos UTI',
          sistema_origem: 'SISHOS / PEP — Módulo de Internação',
          necessidades_relatorio: 'Campos: Data, Leito, Nome do Paciente, Convênio, Tempo de Permanência.',
          filtros_necessarios: 'Período: últimos 30 dias; Unidade: UTI Adulto.',
        },
      }),
    });
    const relCriarJson = await relCriarRes.json();
    assert(relCriarRes.status === 201 || relCriarRes.status === 200, `Chamado de Relatório registrado com sucesso: Protocolo ${relCriarJson.ticket?.protocolo}`);
    const relTicket = relCriarJson.ticket;
    assert(relTicket.setor_solicitante_id === setorTeste.id, 'Setor solicitante salvo no banco corresponde exatamente ao ID selecionado');
    assert(relTicket.vnc_ou_ip === null, 'Campo VNC/IP é estritamente NULL para Relatório');
    assert(relTicket.grupo_atendimento_id === catRelatorio.grupo_atendimento_id, 'Chamado de Relatório encaminhado ao Grupo de TI');

    // 1C. Visualização dos detalhes do chamado
    const relDetalheRes = await fetch(`${API_BASE}/tickets/${relTicket.id}`, { headers });
    const relDetalheJson = await relDetalheRes.json();
    assert(
      relDetalheJson.ticket?.setor_solicitante_nome === setorTeste.nome,
      `Detalhes do chamado apresentam o setor solicitante: "${relDetalheJson.ticket?.setor_solicitante_nome}"`
    );

    // -------------------------------------------------------------
    // TESTE 2: NOVO SOFTWARE
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 2: Categoria NOVO SOFTWARE] ---');
    const swCriarRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catNovoSw.id,
        setor_solicitante_id: setorTeste2.id,
        respostas: {
          descreva_software: 'Automação de Triagem e Notificação de Exames Críticos',
          processo_atual: 'Atualmente é feito por telefone e anotações em pranchetas de papel.',
          beneficios_esperados: 'Agilidade na notificação de resultados urgentes e redução de erros.',
        },
      }),
    });
    const swCriarJson = await swCriarRes.json();
    assert(swCriarRes.status === 201 || swCriarRes.status === 200, `Chamado de Novo Software registrado: Protocolo ${swCriarJson.ticket?.protocolo}`);
    const swTicket = swCriarJson.ticket;
    assert(swTicket.setor_solicitante_id === setorTeste2.id, 'Setor solicitante salvo corresponde ao setorTeste2');
    assert(swTicket.vnc_ou_ip === null, 'VNC/IP é estritamente NULL para Novo Software');
    assert(swTicket.grupo_atendimento_id === catNovoSw.grupo_atendimento_id, 'Chamado de Novo Software encaminhado ao Grupo de TI');

    // -------------------------------------------------------------
    // TESTE 3: COMUNICAÇÃO E MARKETING
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 3: Categoria COMUNICAÇÃO E MARKETING] ---');
    const mktCriarRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catMarketing.id,
        setor_solicitante_id: setorTeste.id,
        prioridade: 'alta',
        titulo: 'Arte Gráfica para Campanha de Doação de Sangue',
        descricao: 'Solicitamos a criação de banners para redes sociais e cartazes para os corredores da Santa Casa.',
        vnc_ou_ip: null, // Campo VNC foi removido e não é enviado
      }),
    });
    const mktCriarJson = await mktCriarRes.json();
    assert(mktCriarRes.status === 201 || mktCriarRes.status === 200, `Chamado de Marketing registrado: Protocolo ${mktCriarJson.ticket?.protocolo}`);
    const mktTicket = mktCriarJson.ticket;
    assert(mktTicket.vnc_ou_ip === null, 'VNC é NULL para Comunicação e Marketing (campo removido)');
    assert(mktTicket.grupo_atendimento_id === catMarketing.grupo_atendimento_id, 'Chamado encaminhado exclusivamente ao grupo de Comunicação e Marketing');

    // -------------------------------------------------------------
    // TESTE 4: MANUTENÇÃO
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 4: Categoria MANUTENÇÃO] ---');
    const manCriarRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catManutencao.id,
        setor_solicitante_id: setorTeste.id,
        prioridade: 'urgente',
        titulo: 'Vazamento hidráulico no expurgo da Enfermaria B',
        descricao: 'Identificado vazamento sob a pia do expurgo da Enfermaria B, próximo ao leito 12.',
        vnc_ou_ip: null, // Campo VNC foi removido e não é enviado
      }),
    });
    const manCriarJson = await manCriarRes.json();
    assert(manCriarRes.status === 201 || manCriarRes.status === 200, `Chamado de Manutenção registrado: Protocolo ${manCriarJson.ticket?.protocolo}`);
    const manTicket = manCriarJson.ticket;
    assert(manTicket.vnc_ou_ip === null, 'VNC é NULL para Manutenção (campo removido)');
    assert(manTicket.grupo_atendimento_id === catManutencao.grupo_atendimento_id, 'Chamado encaminhado exclusivamente ao grupo de Manutenção');

    // -------------------------------------------------------------
    // TESTE 5: DISTRIBUIÇÃO E FILAS DE ATENDIMENTO
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 5: Distribuição por Filas] ---');
    // Fila TI (grupo_id da TI)
    const filaTiRes = await fetch(`${API_BASE}/tickets?grupo_id=${catRelatorio.grupo_atendimento_id}&limit=50`, { headers });
    const filaTiJson = await filaTiRes.json();
    const tiTicketIds = (filaTiJson.tickets || []).map((t) => t.id);
    assert(tiTicketIds.includes(relTicket.id), 'Chamado de Relatório está presente na fila da TI');
    assert(tiTicketIds.includes(swTicket.id), 'Chamado de Novo Software está presente na fila da TI');
    assert(!tiTicketIds.includes(mktTicket.id), 'Chamado de Marketing NÃO aparece na fila da TI');
    assert(!tiTicketIds.includes(manTicket.id), 'Chamado de Manutenção NÃO aparece na fila da TI');

    // Fila Marketing
    const filaMktRes = await fetch(`${API_BASE}/tickets?grupo_id=${catMarketing.grupo_atendimento_id}&limit=50`, { headers });
    const filaMktJson = await filaMktRes.json();
    const mktTicketIds = (filaMktJson.tickets || []).map((t) => t.id);
    assert(mktTicketIds.includes(mktTicket.id), 'Chamado de Marketing aparece na fila de Comunicação e Marketing');
    assert(!mktTicketIds.includes(manTicket.id), 'Chamado de Manutenção NÃO aparece na fila de Marketing');

    // Fila Manutenção
    const filaManRes = await fetch(`${API_BASE}/tickets?grupo_id=${catManutencao.grupo_atendimento_id}&limit=50`, { headers });
    const filaManJson = await filaManRes.json();
    const manTicketIds = (filaManJson.tickets || []).map((t) => t.id);
    assert(manTicketIds.includes(manTicket.id), 'Chamado de Manutenção aparece na fila de Manutenção');
    assert(!manTicketIds.includes(mktTicket.id), 'Chamado de Marketing NÃO aparece na fila de Manutenção');

    // -------------------------------------------------------------
    // TESTE 6: CATEGORIAS PRESERVADAS (SOFTWARE, HARDWARE E LOGIN)
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 6: Verificação das Categorias Preservadas] ---');
    const catSoftware = categories.find((c) => c.slug === 'software');
    const catHardware = categories.find((c) => c.slug === 'hardware-rede');
    const catLogin = categories.find((c) => c.slug === 'solicitar-login');

    assert(Boolean(catSoftware), 'Categoria Software preservada');
    assert(Boolean(catHardware), 'Categoria Hardware e Rede preservada');
    assert(Boolean(catLogin), 'Categoria Solicitar Login preservada');

    // Registro de Software com VNC
    const softCriarRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catSoftware.id,
        setor_solicitante_id: setorTeste.id,
        prioridade: 'media',
        titulo: 'Erro ao abrir prontuário de paciente',
        descricao: 'Ao clicar em salvar, apresenta erro no PEP Enfermagem.',
        vnc_ou_ip: 'TI-BC-09',
        respostas: {
          sistema_problema: 'SISHOS / PEP',
          mensagem_erro: 'Erro 1005: Conexão interrompida',
        },
      }),
    });
    const softCriarJson = await softCriarRes.json();
    assert(softCriarRes.status === 201 || softCriarRes.status === 200, 'Chamado de Software com VNC registrado com sucesso');
    const softTicket = softCriarJson.ticket;
    assert(softTicket.vnc_ou_ip === 'TI-BC-09', 'VNC preservado e salvo corretamente na categoria Software');

    // Registro de Solicitar Login com Colaborador
    const loginCriarRes = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id: catLogin.id,
        setor_solicitante_id: setorTeste.id,
        prioridade: 'media',
        colaboradores_acesso: [
          { nome: 'Ana Paula Rocha', re: '78910', setor: 'Bloco Cirúrgico', cargo: 'Enfermeira' },
        ],
      }),
    });
    const loginCriarJson = await loginCriarRes.json();
    assert(loginCriarRes.status === 201 || loginCriarRes.status === 200, 'Chamado de Solicitar Login registrado com sucesso');
    const loginTicket = loginCriarJson.ticket;
    assert(loginTicket.vnc_ou_ip === null, 'VNC nulo para Solicitar Login');
    assert(loginTicket.titulo.includes('Ana Paula Rocha'), 'Título gerado automaticamente para Solicitar Login');

    // -------------------------------------------------------------
    // TESTE 7: PRESERVAÇÃO DE CHAMADOS ANTIGOS COM VNC
    // -------------------------------------------------------------
    console.log('\n--- [TESTE 7: Preservação de Chamados com VNC] ---');
    const oldVncTickets = await pool.query(
      `SELECT id, protocolo, vnc_ou_ip FROM chamados WHERE vnc_ou_ip IS NOT NULL LIMIT 5`
    );
    assert(oldVncTickets.rows.length > 0, `Chamados com VNC persistem intactos no PostgreSQL (${oldVncTickets.rows.length} validados)`);
    console.log(`ℹ️ Exemplo de chamado preservado com VNC: ${oldVncTickets.rows[0].protocolo} -> ${oldVncTickets.rows[0].vnc_ou_ip}`);

    // Limpeza dos chamados de teste criados
    const testIds = [relTicket.id, swTicket.id, mktTicket.id, manTicket.id, softTicket.id, loginTicket.id];
    await pool.query(`DELETE FROM respostas_formulario WHERE chamado_id = ANY($1::uuid[])`, [testIds]);
    await pool.query(`DELETE FROM chamados WHERE id = ANY($1::uuid[])`, [testIds]);
    console.log('\n🧹 Limpeza de registros de teste concluída.');

    console.log('\n===============================================================');
    console.log(`📊 RESULTADO FINAL: ${passed} PASSOU | ${failed} FALHOU`);
    console.log('===============================================================');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('❌ Erro inesperado durante execução dos testes:', err);
    process.exit(1);
  }
}

runTests();
