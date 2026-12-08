// Testes de integração do módulo Gestão de Desenvolvimento.
// Executados em PostgreSQL WASM isolado (PGlite) — nenhuma conexão com o banco real é utilizada.
process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR = require('path').join(require('os').tmpdir(), 'sic-dev-test-uploads-' + Date.now());
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { PGlite } = require('../server/node_modules/@electric-sql/pglite');
const express = require('../server/node_modules/express');
const jwt = require('../server/node_modules/jsonwebtoken');
const database = require('../server/dist/config/database.js');
const { env } = require('../server/dist/config/env.js');

(async () => {
  const db = new PGlite({ parsers: { 1082: (v) => v } });
  let tail = Promise.resolve();
  async function acquire() { let release; const next = new Promise((r) => (release = r)); const old = tail; tail = old.then(() => next); await old; return release; }
  const raw = async (sql, params) => {
    const r = params ? await db.query(sql, params) : (await db.exec(sql)).at(-1) || { rows: [] };
    return { rows: r.rows, rowCount: /^\s*(SELECT|WITH)/i.test(sql) ? r.rows.length : (r.affectedRows ?? r.rows.length) };
  };
  let inTransaction = false;
  database.pool.connect = async () => {
    const release = await acquire();
    return { query: async (sql, params) => { if (sql === 'BEGIN') inTransaction = true; try { return await raw(sql, params); } finally { if (sql === 'COMMIT' || sql === 'ROLLBACK') inTransaction = false; } }, release };
  };
  database.query = async (sql, params) => { if (inTransaction && /^\s*(SELECT|WITH)/i.test(sql)) return raw(sql, params); const release = await acquire(); try { return await raw(sql, params); } finally { release(); } };
  database.pool.query = database.query;

  let server; let count = 0;
  const pass = (s) => { count++; console.log('PASS', s); };
  try {
    await require('../server/dist/database/migrate.js').runMigrations();
    const ti = (await raw("INSERT INTO setores(nome,sigla) VALUES('Tecnologia da Informação','TI') RETURNING id")).rows[0].id;
    const fin = (await raw("INSERT INTO setores(nome,sigla) VALUES('Financeiro','FIN') RETURNING id")).rows[0].id;
    const prof = {};
    for (const p of ['master', 'gestor', 'tecnico', 'colaborador']) prof[p] = (await raw('INSERT INTO perfis(codigo,nome) VALUES($1,$1) RETURNING id', [p])).rows[0].id;
    const user = async (login, perfil, setor) => (await raw('INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) VALUES($1,$1,$1,$2,$3,$4,$5) RETURNING id', [login, 'x', prof[perfil], setor, perfil !== 'colaborador'])).rows[0].id;
    const u = { master: await user('master', 'master', ti), gestor: await user('gestor', 'gestor', ti), dev1: await user('dev1', 'tecnico', ti), dev2: await user('dev2', 'tecnico', ti), colab: await user('colab', 'colaborador', fin), tech3: await user('tech3', 'tecnico', fin) };
    const group = (await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id) VALUES('TI','ti',$1) RETURNING id", [ti])).rows[0].id;
    for (const x of [u.gestor, u.dev1, u.dev2]) await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [x, group]);
    const cat = (await raw("INSERT INTO categorias(nome,slug,grupo_atendimento_id) VALUES('Novo Software','novo-programa',$1) RETURNING id", [group])).rows[0].id;
    const t1 = (await raw("INSERT INTO chamados(protocolo,categoria_id,setor_solicitante_id,solicitante_id,titulo,descricao,status,created_at) VALUES('SC-1',$1,$2,$3,'Sistema de escalas','Preciso de escalas','aberto', now() - interval '3 days') RETURNING id", [cat, fin, u.colab])).rows[0].id;
    const t2 = (await raw("INSERT INTO chamados(protocolo,categoria_id,setor_solicitante_id,solicitante_id,tecnico_id,titulo,descricao,status) VALUES('SC-2',$1,$2,$3,$4,'Painel antigo','Concluído','concluido') RETURNING id", [cat, fin, u.colab, u.dev1])).rows[0].id;
    await raw("INSERT INTO mensagens_chamados(chamado_id,autor_id,conteudo,eh_nota_interna) VALUES($1,$2,'Mensagem pública',false),($1,$3,'Nota interna',true)", [t2, u.colab, u.dev1]);
    await raw("INSERT INTO historico_chamados(chamado_id,usuario_id,acao,descricao) VALUES($1,$2,'criacao','Chamado aberto')", [t2, u.colab]);
    const snapshot = async () => (await raw('SELECT (SELECT count(*) FROM chamados)::int c,(SELECT count(*) FROM mensagens_chamados)::int m,(SELECT count(*) FROM historico_chamados)::int h,(SELECT string_agg(status,\',\' ORDER BY protocolo) FROM chamados) s')).rows[0];
    const before = await snapshot();

    // Migration aplicada duas vezes (idempotência)
    const sql = fs.readFileSync(path.join(__dirname, '../server/src/database/desenvolvimento.sql'), 'utf8');
    await db.exec(sql); await db.exec(sql);
    assert.equal((await raw("SELECT count(*)::int n FROM dev_opcoes WHERE grupo='origem'")).rows[0].n, 6);
    // v3: grupo T.I. = visualizar + consultar; perfil Desenvolvedor = 5 operacionais (+ reunioes_convidado)
    assert.equal((await raw("SELECT count(*)::int n FROM dev_permissoes WHERE permissao <> 'reunioes_convidado'")).rows[0].n, 7);
    assert.equal((await raw("SELECT count(*)::int n FROM dev_permissoes WHERE permissao = 'reunioes_convidado'")).rows[0].n, 5, 'v2/v3: um perfil = uma concessão, sem duplicar');
    assert.deepEqual((await raw("SELECT permissao FROM dev_permissoes dp JOIN equipes_atendimento e ON e.id=dp.grupo_id ORDER BY 1")).rows.map((r) => r.permissao), ['consultar', 'visualizar']);
    assert.equal((await raw("SELECT count(*)::int n FROM perfis WHERE codigo='desenvolvedor'")).rows[0].n, 1);
    assert.equal((await raw("SELECT count(*)::int n FROM auditoria WHERE acao='dev_permissoes_migracao_v3'")).rows[0].n, 1, 'remoção das concessões auditada uma única vez');
    // Perfil Desenvolvedor aplicado ao cadastro existente (como no ajuste do usuário real), sem recriar o usuário
    const devProfile = (await raw("SELECT id FROM perfis WHERE codigo='desenvolvedor'")).rows[0].id;
    await raw('UPDATE usuarios SET perfil_id=$1 WHERE id = ANY($2::uuid[])', [devProfile, [u.dev1, u.dev2]]);
    u.tecti = await user('tecti', 'tecnico', ti); // Técnico de Suporte do grupo T.I.
    await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [u.tecti, group]);
    const mkt = (await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id) VALUES('Marketing','marketing',$1) RETURNING id", [fin])).rows[0].id;
    u.tecmkt = await user('tecmkt', 'tecnico', fin);
    await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [u.tecmkt, mkt]);
    assert.equal((await raw("SELECT count(*)::int n FROM dev_sistemas")).rows[0].n, 0, 'nenhum sistema fictício');
    pass('migration idempotente, sem dados fictícios');

    // Integração dos chamados Novo Software
    const { importNovoSoftwareTickets } = require('../server/dist/modules/dev/dev.import.js');
    const r1 = await importNovoSoftwareTickets(null); const r2 = await importNovoSoftwareTickets(null);
    assert.equal(r1.integrados, 2); assert.equal(r2.integrados, 0);
    const imported = (await raw('SELECT * FROM dev_projetos ORDER BY created_at')).rows;
    const pOpen = imported.find((p) => p.chamado_id === t1), pDone = imported.find((p) => p.chamado_id === t2);
    assert.equal(pOpen.etapa, 'solicitacao_recebida'); assert.equal(pOpen.revisao_pendente, false);
    assert.notEqual(pDone.etapa, 'entregue'); assert.equal(pDone.revisao_pendente, true); assert.equal(pDone.chamado_status_original, 'concluido');
    assert.equal((await raw('SELECT count(*)::int n FROM dev_mensagens WHERE projeto_id=$1', [pDone.id])).rows[0].n, 2);
    assert.equal((await raw('SELECT count(*)::int n FROM dev_mensagens WHERE projeto_id=$1 AND interna', [pDone.id])).rows[0].n, 1);
    const openInt = (await raw("SELECT inicio FROM dev_intervalos WHERE projeto_id=$1 AND tipo='etapa'", [pOpen.id])).rows[0];
    assert.ok(Date.now() - new Date(openInt.inicio).getTime() > 2 * 86400000, 'chamado aberto conta desde a abertura real');
    assert.deepEqual(await snapshot(), before, 'chamados originais preservados');
    pass('integração de chamados idempotente, preserva originais e sinaliza revisão');

    const app = express();
    app.use(express.json());
    app.use('/api/dev', require('../server/dist/modules/dev/dev.routes.js').default);
    server = app.listen(0);
    const base = `http://127.0.0.1:${server.address().port}/api/dev`;
    const token = (id) => jwt.sign({ id }, env.JWT_SECRET);
    const call = async (who, method, url, body, raw = false) => {
      const isForm = body instanceof FormData;
      const res = await fetch(base + url, { method, headers: { Authorization: 'Bearer ' + token(who), ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) }, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
      if (raw) return res;
      const data = await res.json().catch(() => ({}));
      return { status: res.status, ...data };
    };

    // Permissões (backend)
    assert.equal((await call(u.colab, 'GET', '/projects')).status, 403);
    assert.equal((await call(u.tech3, 'GET', '/projects')).status, 403);
    const p1 = await call(u.dev1, 'GET', '/permissions');
    assert.equal(p1.permissions.visualizar, true); assert.equal(p1.permissions.aprovar, false);
    const pg = await call(u.gestor, 'GET', '/permissions');
    assert.equal(pg.permissions.aprovar, true); assert.equal(pg.permissions.configurar, false);
    assert.equal((await call(u.gestor, 'GET', '/config')).status, 403);
    assert.equal((await call(u.master, 'GET', '/config')).status, 200);
    pass('permissões validadas no backend (colaborador, técnico, gestor de T.I., master)');

    // Solicitação do colaborador (não gera chamado)
    const chamadosAntes = (await raw('SELECT count(*)::int n FROM chamados')).rows[0].n;
    const reqR = await call(u.colab, 'POST', '/requests', { tipo: 'automacao_processos', setor_solicitante_id: fin, titulo: 'Automatizar conciliação', descricao: 'Hoje fazemos em planilha', processo_atual: 'Manual', problemas: 'Erros', funcionalidades: 'Importar extrato', beneficios: 'Tempo' });
    assert.equal(reqR.status, 201); assert.match(reqR.protocolo, /^DEV-\d{6}$/);
    assert.equal((await raw('SELECT count(*)::int n FROM chamados')).rows[0].n, chamadosAntes, 'não cria chamado convencional');
    assert.equal((await call(u.colab, 'GET', '/requests/mine')).requests.length, 3);
    assert.ok((await raw("SELECT count(*)::int n FROM notificacoes WHERE usuario_id=$1 AND titulo LIKE 'Nova solicitação%'", [u.gestor])).rows[0].n >= 1);
    assert.equal((await call(u.colab, 'POST', '/requests', { tipo: 'manutencao_evolutiva', setor_solicitante_id: fin, titulo: 'x', descricao: 'y' })).status, 400);
    pass('solicitação do colaborador vai para a fila com protocolo DEV e notifica gestores');

    // Protocolos únicos em concorrência
    const many = await Promise.all(Array.from({ length: 8 }, (_, i) => call(u.colab, 'POST', '/requests', { tipo: 'novo_software', setor_solicitante_id: fin, titulo: 'Req ' + i, descricao: 'd' })));
    assert.equal(new Set(many.map((m) => m.protocolo)).size, 8);
    pass('protocolos DEV únicos em requisições simultâneas');

    // Cadastro interno em andamento e histórico
    const meta = await call(u.dev1, 'GET', '/meta');
    assert.ok(meta.eligible.some((e) => e.id === u.dev2));
    const created = await call(u.dev1, 'POST', '/projects', { titulo: 'Portal de escalas', origem: 'iniciativa_ti', tipo: 'novo_software', etapa: 'em_desenvolvimento', responsavel_id: u.dev1, participantes: [u.dev2], setores: [fin], previsao_entrega: '2020-01-01', data_inicio_real: '2026-01-10' });
    assert.equal(created.status, 201);
    const pid = created.project.id;
    const ints = (await raw('SELECT * FROM dev_intervalos WHERE projeto_id=$1', [pid])).rows;
    assert.equal(ints.length, 1); assert.equal(ints[0].fase, 'em_desenvolvimento'); assert.ok(Date.now() - new Date(ints[0].inicio).getTime() < 60000, 'sem tempos retroativos');
    const hist = await call(u.dev1, 'POST', '/projects', { titulo: 'Sistema antigo', origem: 'projeto_existente', tipo: 'novo_software', etapa: 'entregue', data_inicio_real: '2024-01-01', data_conclusao_real: '2024-06-30' });
    assert.equal(hist.status, 201); assert.equal(hist.project.cadastro_historico, true);
    assert.equal((await raw('SELECT count(*)::int n FROM dev_intervalos WHERE projeto_id=$1', [hist.project.id])).rows[0].n, 0, 'histórico sem intervalos fictícios');
    assert.equal((await call(u.dev1, 'POST', '/projects', { titulo: 'X', origem: 'iniciativa_ti', tipo: 'novo_software', responsavel_id: u.dev2 })).status, 400, 'técnico sem atribuir não define outro responsável');
    pass('cadastro interno com etapa inicial, histórico e projetos já entregues');

    // Assumir simultaneamente
    const reqPid = reqR.id;
    const [a1, a2] = await Promise.all([call(u.dev1, 'POST', `/projects/${reqPid}/assume`), call(u.dev2, 'POST', `/projects/${reqPid}/assume`)]);
    assert.deepEqual([a1.status, a2.status].sort(), [200, 409]);
    const owner = (await raw('SELECT responsavel_id FROM dev_projetos WHERE id=$1', [reqPid])).rows[0].responsavel_id;
    assert.ok([u.dev1, u.dev2].includes(owner));
    assert.ok((await raw("SELECT fim FROM dev_intervalos WHERE projeto_id=$1 AND tipo='sem_responsavel'", [reqPid])).rows[0].fim, 'tempo sem responsável encerrado');
    pass('impede dois responsáveis simultâneos e encerra o tempo sem responsável');

    // Transferência exige motivo e permissão
    const other = owner === u.dev1 ? u.dev2 : u.dev1;
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/assign`, { responsavel_id: other })).status, 403);
    assert.equal((await call(u.gestor, 'POST', `/projects/${reqPid}/assign`, { responsavel_id: other })).status, 400);
    assert.equal((await call(u.gestor, 'POST', `/projects/${reqPid}/assign`, { responsavel_id: other, motivo: 'Redistribuição' })).status, 200);
    assert.equal((await call(u.gestor, 'POST', `/projects/${reqPid}/assign`, { responsavel_id: u.colab, motivo: 'x' })).status, 400, 'colaborador não é elegível');
    assert.ok((await raw("SELECT count(*)::int n FROM dev_historico WHERE projeto_id=$1 AND tipo='transferencia' AND justificativa='Redistribuição'", [reqPid])).rows[0].n === 1);
    pass('atribuição e transferência com motivo, histórico e elegibilidade');

    // Fluxo de etapas
    const T = (who, body) => call(who, 'POST', `/projects/${reqPid}/transition`, body);
    assert.equal((await T(other, { acao: 'mover', etapa: 'analise_inicial' })).status, 200);
    assert.equal((await T(other, { acao: 'mover', etapa: 'backlog' })).status, 403, 'backlog exige aprovação');
    assert.equal((await T(other, { acao: 'mover', etapa: 'aguardando_aprovacao' })).status, 200);
    assert.ok((await raw("SELECT count(*)::int n FROM notificacoes WHERE usuario_id=$1 AND titulo LIKE 'Aprovação solicitada%'", [u.gestor])).rows[0].n >= 1);
    assert.equal((await T(u.gestor, { acao: 'aprovar' })).status, 200);
    let row = (await raw('SELECT * FROM dev_projetos WHERE id=$1', [reqPid])).rows[0];
    assert.equal(row.etapa, 'backlog'); assert.ok(row.aprovado_em); assert.equal(row.inicio_desenvolvimento_em, null, 'aprovação não inicia o desenvolvimento');
    assert.equal((await T(other, { acao: 'mover', etapa: 'analise_inicial' })).status, 400, 'retorno exige justificativa');
    assert.equal((await T(other, { acao: 'suspender' })).status, 400, 'suspensão exige justificativa');
    assert.equal((await T(other, { acao: 'mover', etapa: 'em_desenvolvimento', versao: 1 })).status, 409, 'controle de concorrência por versão');
    assert.equal((await T(other, { acao: 'mover', etapa: 'em_desenvolvimento' })).status, 200);
    row = (await raw('SELECT * FROM dev_projetos WHERE id=$1', [reqPid])).rows[0];
    assert.ok(row.inicio_desenvolvimento_em); assert.equal(row.backlog_ordem, null);
    assert.equal((await T(other, { acao: 'suspender', justificativa: 'Aguardando fornecedor' })).status, 200);
    let open = (await raw('SELECT tipo, fase FROM dev_intervalos WHERE projeto_id=$1 AND fim IS NULL', [reqPid])).rows;
    assert.deepEqual(open.map((o) => o.fase), ['suspenso'], 'etapa pausada durante suspensão');
    assert.equal((await T(other, { acao: 'mover', etapa: 'testes_homologacao' })).status, 400, 'não move enquanto suspenso');
    assert.equal((await T(other, { acao: 'retomar' })).status, 200);
    open = (await raw('SELECT tipo, fase FROM dev_intervalos WHERE projeto_id=$1 AND fim IS NULL', [reqPid])).rows;
    assert.deepEqual(open.map((o) => o.fase), ['em_desenvolvimento'], 'retoma a mesma etapa');
    assert.equal((await raw("SELECT count(*)::int n FROM dev_intervalos WHERE projeto_id=$1 AND fase='em_desenvolvimento'", [reqPid])).rows[0].n, 2);
    assert.equal((await T(other, { acao: 'aguardar_info', justificativa: 'Enviar planilha modelo' })).status, 200);
    assert.equal((await raw('SELECT etapa, situacao FROM dev_projetos WHERE id=$1', [reqPid])).rows[0].etapa, 'em_desenvolvimento');
    assert.equal((await T(other, { acao: 'retomar' })).status, 200);
    const hrows = (await raw("SELECT * FROM dev_historico WHERE projeto_id=$1 AND tipo='suspensao'", [reqPid])).rows;
    assert.equal(hrows[0].etapa_anterior, 'em_desenvolvimento'); assert.equal(hrows[0].justificativa, 'Aguardando fornecedor'); assert.ok(hrows[0].usuario_id);
    pass('fluxo de etapas: aprovação, retorno justificado, suspensão/espera preservando a etapa e pausando o tempo');

    // Tarefas, dependências e progresso ponderado
    const tA = (await call(other, 'POST', `/projects/${reqPid}/tasks`, { titulo: 'Modelar banco', peso: 1, responsavel_id: u.dev1 })).task;
    const tB = (await call(other, 'POST', `/projects/${reqPid}/tasks`, { titulo: 'Telas', peso: 3, dependencias: [tA.id], checklist: [{ texto: 'Login' }, { texto: 'Relatório' }] })).task;
    assert.equal((await call(other, 'PUT', `/projects/${reqPid}/tasks/${tB.id}`, { somente_status: true, status: 'concluida' })).status, 400, 'dependência pendente');
    assert.equal((await call(other, 'PUT', `/projects/${reqPid}/tasks/${tA.id}`, { titulo: 'Modelar banco', peso: 1, status: 'concluida', dependencias: [tB.id] })).status, 400, 'dependência circular');
    let prog = await call(other, 'PUT', `/projects/${reqPid}/tasks/${tA.id}`, { somente_status: true, status: 'concluida' });
    assert.equal(prog.progresso, 25);
    prog = await call(other, 'PUT', `/projects/${reqPid}/tasks/${tB.id}`, { somente_status: true, status: 'concluida' });
    assert.equal(prog.progresso, 100);
    assert.equal((await raw('SELECT etapa FROM dev_projetos WHERE id=$1', [reqPid])).rows[0].etapa, 'em_desenvolvimento', 'não conclui automaticamente');
    assert.ok((await raw("SELECT count(*)::int n FROM notificacoes WHERE usuario_id=$1 AND titulo LIKE 'Nova tarefa%'", [u.dev1])).rows[0].n >= 1);
    pass('tarefas com dependências, checklist e progresso ponderado sem concluir o projeto');

    // Requisitos com código automático
    const rq1 = await call(other, 'POST', `/projects/${reqPid}/requirements`, { titulo: 'Importar OFX', status: 'em_analise' });
    const rq2 = await call(other, 'POST', `/projects/${reqPid}/requirements`, { titulo: 'Conciliar', criterios_aceitacao: '100% dos lançamentos' });
    assert.equal(rq1.requirement.codigo, 'REQ-001'); assert.equal(rq2.requirement.codigo, 'REQ-002');
    pass('requisitos com código automático');

    // Reuniões, notificações e pendência -> tarefa
    const mt = await call(other, 'POST', `/projects/${reqPid}/meetings`, { titulo: 'Kickoff', data: '2030-05-10', hora: '14:00', local: 'Sala TI', participantes: [u.colab, u.dev1], pendencias: [{ descricao: 'Enviar layout', responsavel_id: u.dev1 }] });
    assert.equal(mt.status, 201);
    assert.ok((await raw("SELECT count(*)::int n FROM notificacoes WHERE usuario_id=$1 AND titulo LIKE 'Convite para reunião%' AND link=$2", [u.colab, `/reunioes/${mt.meeting.id}`])).rows[0].n >= 1);
    const pend = (await call(other, 'GET', `/projects/${reqPid}/meetings`)).meetings[0].pendencias[0];
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/meetings/${mt.meeting.id}/pending/${pend.id}/task`)).status, 201);
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/meetings/${mt.meeting.id}/pending/${pend.id}/task`)).status, 409);
    const rs = await call(other, 'PUT', `/projects/${reqPid}/meetings/${mt.meeting.id}`, { titulo: 'Kickoff', data: '2030-05-12', hora: '15:00', participantes: [u.colab, u.dev1], pendencias: [{ id: pend.id, descricao: 'Enviar layout', responsavel_id: u.dev1 }] });
    assert.equal(rs.status, 200);
    assert.ok((await raw("SELECT count(*)::int n FROM notificacoes WHERE usuario_id=$1 AND titulo LIKE 'Reunião reagendada%'", [u.colab])).rows[0].n >= 1);
    assert.equal((await call(u.dev1, 'GET', '/meetings?de=2030-05-01&ate=2030-05-31')).meetings.length, 1);
    pass('reuniões, reagendamento com notificação, agenda e pendência transformada em tarefa');

    // Convites: acesso restrito à reunião, confirmação de presença e histórico
    const mid = mt.meeting.id;
    assert.equal((await call(u.colab, 'GET', `/projects/${reqPid}`)).status, 403, 'convidado não acessa o projeto');
    assert.equal((await call(u.colab, 'GET', '/meetings')).status, 403, 'convidado não acessa a agenda da equipe');
    const inv = await call(u.colab, 'GET', `/invites/${mid}`);
    assert.equal(inv.status, 200); assert.equal(inv.meeting.resposta, 'aguardando');
    for (const k of ['ata', 'decisoes', 'pendencias', 'participantes', 'prioridade']) assert.equal(k in inv.meeting, false, `não expõe ${k}`);
    assert.equal((await call(u.tech3, 'GET', `/invites/${mid}`)).status, 404, 'não convidado');
    assert.equal((await call(u.colab, 'POST', `/invites/${mid}/response`, { resposta: 'recusado' })).status, 400, 'recusa exige motivo');
    assert.equal((await call(u.colab, 'POST', `/invites/${mid}/response`, { resposta: 'recusado', justificativa: 'Férias' })).status, 200);
    assert.equal((await call(u.colab, 'POST', `/invites/${mid}/response`, { resposta: 'confirmado' })).status, 200);
    const inv2 = await call(u.colab, 'GET', `/invites/${mid}`);
    assert.equal(inv2.meeting.resposta, 'confirmado'); assert.equal(inv2.historico.length, 2);
    assert.ok((await call(u.colab, 'GET', '/invites')).meetings.some((m) => m.id === mid), 'aparece em próximas reuniões');
    const team = (await call(other, 'GET', `/projects/${reqPid}/meetings`)).meetings.find((m) => m.id === mid);
    assert.equal(team.participantes.find((x) => x.id === u.colab).resposta, 'confirmado');
    assert.equal((await call(other, 'PUT', `/projects/${reqPid}/meetings/${mid}`, { titulo: 'Kickoff', data: '2030-05-13', hora: '15:00', hora_fim: '16:00', participantes: [u.colab, u.dev1], pendencias: [{ id: pend.id, descricao: 'Enviar layout', responsavel_id: u.dev1 }] })).status, 200);
    const inv3 = await call(u.colab, 'GET', `/invites/${mid}`);
    assert.equal(inv3.meeting.resposta, 'aguardando', 'reagendar reinicia a resposta'); assert.equal(inv3.historico.length, 3);
    const pastM = await call(other, 'POST', `/projects/${reqPid}/meetings`, { titulo: 'Passada', data: '2020-01-01', hora: '10:00', participantes: [u.colab] });
    assert.equal((await call(u.colab, 'POST', `/invites/${pastM.meeting.id}/response`, { resposta: 'confirmado' })).status, 409, 'após o início não altera');
    await raw("DELETE FROM dev_permissoes WHERE permissao='reunioes_convidado'");
    assert.equal((await call(u.colab, 'GET', `/invites/${mid}`)).status, 403, 'sem a permissão específica');
    await raw("INSERT INTO dev_permissoes(perfil_id, permissao) SELECT id, 'reunioes_convidado' FROM perfis");
    pass('convites de reunião: acesso restrito, confirmação/recusa com motivo, histórico e reagendamento');

    // Comunicação: observação interna nunca chega ao solicitante
    await call(other, 'POST', `/projects/${reqPid}/messages`, { conteudo: 'Segredo interno', interna: true });
    await call(other, 'POST', `/projects/${reqPid}/messages`, { conteudo: 'Olá, recebemos sua solicitação', interna: false });
    const view = await call(u.colab, 'GET', `/requests/${reqPid}`);
    assert.ok(view.messages.some((m) => m.conteudo.startsWith('Olá'))); assert.ok(!view.messages.some((m) => m.conteudo === 'Segredo interno'));
    assert.equal((await call(u.colab, 'GET', `/projects/${reqPid}/messages`)).status, 403);
    assert.equal((await call(u.colab, 'POST', `/requests/${reqPid}/messages`, { conteudo: 'Segue a planilha' })).status, 201);
    assert.equal((await call(u.tech3, 'GET', `/requests/${reqPid}`)).status, 404);
    pass('comunicação pública x interna e acompanhamento pelo solicitante');

    // Anexos com validação de conteúdo
    const fd = new FormData(); fd.append('anexos', new Blob(['%PDF-1.4 teste']), 'requisitos.pdf'); fd.append('dados', JSON.stringify({ categoria: 'requisitos', descricao: 'Doc' }));
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/attachments`, fd)).status, 201);
    const bad = new FormData(); bad.append('anexos', new Blob(['MZ\x90\x00executavel']), 'falso.pdf');
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/attachments`, bad)).status, 400);
    const ex = new FormData(); ex.append('anexos', new Blob(['x']), 'virus.exe');
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/attachments`, ex)).status, 400);
    const att = (await call(other, 'GET', `/projects/${reqPid}/attachments`)).attachments[0];
    assert.equal((await call(other, 'GET', `/attachments/${att.id}/download`, null, true)).status, 200);
    assert.equal((await call(u.colab, 'GET', `/attachments/${att.id}/download`, null, true)).status, 403, 'anexo interno bloqueado ao solicitante');
    pass('anexos com validação de assinatura e controle de acesso');

    // Matriz de prioridade
    const notas = { seguranca_paciente: 5, exigencia_legal: 5, impacto_financeiro: 5, produtividade: 5, abrangencia: 5, urgencia_operacional: 5 };
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/priority`, { notas })).status, 403);
    const pr = await call(u.gestor, 'POST', `/projects/${reqPid}/priority`, { notas });
    assert.equal(pr.pontuacao, 100); assert.equal(pr.classificacao, 'critica');
    const pr2 = await call(u.gestor, 'POST', `/projects/${reqPid}/priority`, { notas: { ...notas, seguranca_paciente: 0, exigencia_legal: 0, impacto_financeiro: 2 } });
    assert.equal(pr2.pontuacao, 43); assert.equal(pr2.classificacao, 'media');
    assert.equal((await call(u.gestor, 'POST', `/projects/${reqPid}/priority`, { prioridade: 'alta' })).status, 400, 'manual exige justificativa');
    assert.equal((await call(u.gestor, 'POST', `/projects/${reqPid}/priority`, { prioridade: 'alta', justificativa: 'Exigência da Direção' })).status, 200);
    assert.equal((await raw('SELECT count(*)::int n FROM dev_avaliacoes_prioridade WHERE projeto_id=$1', [reqPid])).rows[0].n, 2);
    const badMatrix = await call(u.master, 'PUT', '/config/matrix', { criterios: [{ nome: 'A', peso: 50 }, { nome: 'B', peso: 40 }], faixas: { media: 40, alta: 60, critica: 80 } });
    assert.equal(badMatrix.status, 400); assert.match(badMatrix.error, /100%/);
    assert.equal((await call(u.master, 'PUT', '/config/matrix', { criterios: [{ nome: 'A', peso: 60 }, { nome: 'B', peso: 40 }], faixas: { media: 30, alta: 60, critica: 85 } })).status, 200);
    pass('matriz de prioridade ponderada, faixas, ajuste manual justificado e validação de pesos');

    // Backlog ordenado manualmente
    const extra = await call(u.dev1, 'POST', '/projects', { titulo: 'Backlog A', origem: 'iniciativa_ti', tipo: 'melhoria_software', etapa: 'backlog' });
    const extra2 = await call(u.dev1, 'POST', '/projects', { titulo: 'Backlog B', origem: 'iniciativa_ti', tipo: 'melhoria_software', etapa: 'backlog' });
    let bl = await call(u.gestor, 'GET', '/backlog');
    assert.deepEqual(bl.projects.map((p) => p.titulo), ['Backlog A', 'Backlog B']);
    assert.equal((await call(u.dev1, 'PUT', '/backlog/order', { ids: [extra2.project.id, extra.project.id] })).status, 403);
    assert.equal((await call(u.gestor, 'PUT', '/backlog/order', { ids: [extra2.project.id, extra.project.id] })).status, 200);
    bl = await call(u.gestor, 'GET', '/backlog');
    assert.deepEqual(bl.projects.map((p) => p.titulo), ['Backlog B', 'Backlog A']);
    assert.equal((await raw('SELECT prioridade FROM dev_projetos WHERE id=$1', [extra2.project.id])).rows[0].prioridade, 'media', 'ordem não altera prioridade');
    pass('backlog com ordem manual sem alterar prioridades');

    // Horas trabalhadas
    assert.equal((await call(other, 'POST', '/hours', { projeto_id: reqPid, data: '2026-01-05', horas: 2, minutos: 30, tipo_atividade: 'desenvolvimento', tarefa_id: tA.id })).status, 201);
    assert.equal((await call(other, 'POST', '/hours', { projeto_id: reqPid, data: '2026-01-05', horas: 23, minutos: 0, tipo_atividade: 'testes' })).status, 400, 'máximo 24h/dia');
    assert.equal((await call(other, 'POST', '/hours', { projeto_id: reqPid, data: '2999-01-01', horas: 1, tipo_atividade: 'testes' })).status, 400);
    assert.equal((await call(other, 'GET', '/hours')).total_minutos, 150);
    assert.equal((await call(u.tech3, 'POST', '/hours', { projeto_id: reqPid, data: '2026-01-05', horas: 1, tipo_atividade: 'testes' })).status, 403, 'não membro não registra horas');
    pass('registro de horas independente do tempo em etapa');

    // Entrega e versão no sistema
    assert.equal((await call(u.master, 'POST', '/systems', { nome: 'SIC', repositorio_git: 'https://user:senha@git.local/sic.git' })).status, 400, 'bloqueia credenciais');
    const sys = await call(u.master, 'POST', '/systems', { nome: 'Conciliação', sigla: 'CONC', situacao: 'em_desenvolvimento', setores: [fin], repositorio_git: 'https://git.local/conc.git' });
    assert.equal(sys.status, 201);
    const pd = await call(other, 'GET', `/projects/${reqPid}`);
    assert.equal((await call(other, 'PUT', `/projects/${reqPid}`, { ...pd.project, sistema_id: sys.system.id, setores: [fin], versao: pd.project.versao })).status, 200);
    assert.equal((await call(other, 'PUT', `/projects/${reqPid}`, { ...pd.project, versao: pd.project.versao })).status, 409, 'edição concorrente detectada');
    assert.equal((await call(other, 'POST', `/projects/${reqPid}/deliveries`, { versao: '1.0.0', data: '2026-02-01', tipo: 'parcial', descricao: 'MVP', atualizar_sistema: true })).status, 201);
    const sd = await call(u.dev1, 'GET', `/systems/${sys.system.id}`);
    assert.equal(sd.system.versao_atual, '1.0.0'); assert.equal(sd.projects.length, 1); assert.equal(sd.versions.length, 1);
    assert.equal((await T(other, { acao: 'entregar', data_conclusao_real: '2026-02-10' })).status, 200);
    row = (await raw('SELECT * FROM dev_projetos WHERE id=$1', [reqPid])).rows[0];
    assert.equal(row.etapa, 'entregue');
    assert.equal((await raw('SELECT count(*)::int n FROM dev_intervalos WHERE projeto_id=$1 AND fim IS NULL', [reqPid])).rows[0].n, 0);
    pass('catálogo de sistemas, entregas/versões e confirmação de entrega');

    // Dashboard, indicadores e relatórios
    const dash = await call(u.gestor, 'GET', '/dashboard');
    const total = (await raw('SELECT count(*)::int n FROM dev_projetos')).rows[0].n;
    assert.equal(dash.cards.total, total, 'cada projeto contado uma vez');
    assert.equal(dash.cards.entregues, 2);
    assert.ok(dash.charts.responsavel.reduce((n, r) => n + r.quantidade, 0) === total);
    const ind = await call(u.gestor, 'GET', '/indicators');
    const histRow = ind.rows.find((r) => r.titulo === 'Sistema antigo');
    assert.equal(histRow.em_desenvolvimento, null, 'histórico: Não registrado');
    assert.ok(ind.rows.find((r) => r.id === reqPid).suspenso > 0 || ind.rows.find((r) => r.id === reqPid).suspenso === 0);
    assert.equal((await call(u.dev1, 'GET', '/indicators')).status, 403);
    for (const kind of ['andamento', 'entregues', 'responsavel', 'setor', 'sistema', 'atrasados', 'backlog', 'horas', 'entregas', 'produtividade', 'tempo_etapa']) {
      const j = await call(u.gestor, 'GET', `/reports/${kind}`);
      assert.equal(j.status, 200, kind); assert.ok(Array.isArray(j.rows));
    }
    const xlsx = await call(u.gestor, 'GET', '/reports/andamento?format=xlsx', null, true);
    assert.equal(xlsx.status, 200); assert.equal(Buffer.from(await xlsx.arrayBuffer()).subarray(0, 2).toString(), 'PK');
    const pdf = await call(u.gestor, 'GET', `/reports/projeto?projeto=${reqPid}&format=pdf`, null, true);
    assert.equal(pdf.status, 200); assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
    assert.equal((await call(u.dev1, 'GET', `/reports/projeto?projeto=${reqPid}&format=pdf`)).status, 403, 'exportar exige permissão');
    pass('dashboard sem duplicidade, indicadores de tempo e relatórios PDF/Excel com permissão');

    // Prazos: avisos únicos
    const { checkDeadlines } = require('../server/dist/modules/dev/dev.routes.js');
    const sent1 = await checkDeadlines(); const sent2 = await checkDeadlines();
    assert.ok(sent1 >= 1); assert.equal(sent2, 0);
    pass('notificações de prazo vencido enviadas uma única vez');

    // Configurações: permissões por usuário e opções desativáveis
    const cfg = await call(u.master, 'GET', '/config');
    assert.equal((await call(u.master, 'PUT', '/config/permissions', { grants: [...cfg.grants, { usuario_id: u.tech3, permissao: 'visualizar' }] })).status, 200);
    const t3 = await call(u.tech3, 'GET', '/projects');
    assert.equal(t3.status, 200); assert.equal(t3.projects.length, 0, 'somente visualizar: vê apenas os próprios projetos');
    assert.equal((await call(u.tech3, 'GET', '/dashboard')).cards.total, 0);
    const opt = cfg.options.find((o) => o.grupo === 'origem' && o.codigo === 'iniciativa_ti');
    assert.equal((await call(u.master, 'PUT', `/config/options/${opt.id}`, { nome: opt.nome, ativo: false })).status, 200);
    assert.equal((await raw("SELECT count(*)::int n FROM dev_projetos WHERE origem='iniciativa_ti'")).rows[0].n > 0, true, 'vínculos preservados');
    pass('configurações do Master: permissões por usuário e desativação de opções sem exclusão');

    // Perfil Desenvolvedor, modo consulta do Técnico de T.I. e separação por grupos
    const pdev = await call(u.dev1, 'GET', '/permissions');
    for (const k of ['visualizar', 'cadastrar', 'assumir', 'gerenciar', 'participar']) assert.equal(pdev.permissions[k], true, `desenvolvedor: ${k}`);
    for (const k of ['aprovar', 'atribuir', 'priorizar', 'configurar']) assert.equal(pdev.permissions[k], false, `desenvolvedor sem ${k}`);
    const elig = (await call(u.dev1, 'GET', '/meta')).eligible.map((e) => e.id);
    for (const x of [u.master, u.gestor, u.dev1, u.dev2]) assert.ok(elig.includes(x), 'elegível como desenvolvedor participante');
    for (const x of [u.tecti, u.tecmkt, u.tech3, u.colab]) assert.ok(!elig.includes(x), 'não elegível');
    const dp = await call(u.dev1, 'POST', '/projects', { titulo: 'Fluxo de aprovação', origem: 'demanda_reuniao', tipo: 'novo_software', etapa: 'analise_inicial', responsavel_id: u.dev1 });
    assert.equal(dp.status, 201);
    const dpid = dp.project.id;
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/team`, { usuario_id: u.dev2, papel: 'desenvolvedor' })).status, 200, 'desenvolvedor adiciona participante');
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/team`, { usuario_id: u.tecti, papel: 'desenvolvedor' })).status, 400, 'técnico não é desenvolvedor participante');
    const dmt = await call(u.dev1, 'POST', `/projects/${dpid}/meetings`, { titulo: 'Alinhamento', data: '2031-03-10', hora: '09:00', participantes: [u.tecti, u.colab] });
    assert.equal(dmt.status, 201, 'desenvolvedor agenda reunião');
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/transition`, { acao: 'mover', etapa: 'aguardando_aprovacao' })).status, 200, 'encaminha para aprovação');
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/transition`, { acao: 'aprovar' })).status, 403, 'desenvolvedor não aprova via API');
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/transition`, { acao: 'reprovar', justificativa: 'x' })).status, 403, 'desenvolvedor não reprova via API');
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/transition`, { acao: 'mover', etapa: 'em_desenvolvimento' })).status, 403, 'não pula a aprovação');
    assert.equal((await call(u.dev1, 'PUT', '/config/permissions', { grants: [] })).status, 403, 'desenvolvedor não altera permissões');
    assert.equal((await call(u.gestor, 'POST', `/projects/${dpid}/transition`, { acao: 'aprovar' })).status, 200, 'gestor de T.I. aprova');
    const dp2 = await call(u.dev1, 'POST', '/projects', { titulo: 'Para reprovar', origem: 'demanda_reuniao', tipo: 'novo_software', etapa: 'analise_inicial', responsavel_id: u.dev1 });
    assert.equal((await call(u.master, 'POST', `/projects/${dp2.project.id}/transition`, { acao: 'reprovar', justificativa: 'Fora do escopo' })).status, 200, 'master reprova');
    const dp3 = await call(u.gestor, 'POST', '/projects', { titulo: 'Fila livre', origem: 'demanda_reuniao', tipo: 'novo_software', etapa: 'analise_inicial' });
    assert.equal((await call(u.dev1, 'PUT', `/projects/${dpid}`, { titulo: 'Fluxo de aprovação', origem: 'demanda_reuniao', tipo: 'novo_software', observacoes_internas: 'Dados internos' })).status, 200, 'desenvolvedor atualiza o próprio projeto');
    const fdi = new FormData(); fdi.append('anexos', new Blob(['%PDF-1.4 interno']), 'interno.pdf'); fdi.append('dados', JSON.stringify({ categoria: 'documentos', interno: true }));
    const fdp = new FormData(); fdp.append('anexos', new Blob(['%PDF-1.4 publico']), 'publico.pdf'); fdp.append('dados', JSON.stringify({ categoria: 'documentos', interno: false }));
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/attachments`, fdi)).status, 201);
    assert.equal((await call(u.dev1, 'POST', `/projects/${dpid}/attachments`, fdp)).status, 201);
    pass('perfil Desenvolvedor: cadastra, atualiza, agenda e encaminha, mas não aprova/reprova nem altera permissões');

    const pt = await call(u.tecti, 'GET', '/permissions');
    assert.equal(pt.permissions.visualizar, true); assert.equal(pt.permissions.consultar, true);
    for (const k of ['cadastrar', 'assumir', 'gerenciar', 'participar', 'aprovar', 'atribuir']) assert.equal(pt.permissions[k], false, `técnico de T.I. sem ${k}`);
    assert.equal((await call(u.tecti, 'GET', '/projects')).projects.length, (await raw('SELECT count(*)::int n FROM dev_projetos')).rows[0].n, 'consulta todos os projetos');
    const vp = await call(u.tecti, 'GET', `/projects/${dpid}`);
    assert.equal(vp.status, 200); assert.equal(vp.access.readOnly, true); assert.equal(vp.access.canEdit, false); assert.equal(vp.access.canContribute, false);
    assert.equal('observacoes_internas' in vp.project, false, 'sem observações internas'); assert.equal(vp.minutos, null);
    assert.ok(vp.project.responsavel_nome && vp.project.etapa && 'progresso' in vp.project && 'previsao_entrega' in vp.project);
    for (const sub of ['requirements', 'messages', 'meetings', 'deliveries']) assert.equal((await call(u.tecti, 'GET', `/projects/${dpid}/${sub}`)).status, 403, `consulta não abre ${sub}`);
    assert.equal((await call(u.tecti, 'GET', `/projects/${dpid}/tasks`)).status, 200);
    const vh = await call(u.tecti, 'GET', `/projects/${dpid}/history`);
    assert.ok(vh.history.length > 0 && vh.history.every((h) => !('dados' in h) && !['edicao', 'documento', 'reuniao', 'requisito'].includes(h.tipo)), 'histórico de consulta');
    const va = await call(u.tecti, 'GET', `/projects/${dpid}/attachments`);
    assert.deepEqual(va.attachments.map((x) => x.nome_original), ['publico.pdf'], 'somente documentos não internos');
    const intId = (await raw("SELECT id FROM dev_anexos WHERE projeto_id=$1 AND interno", [dpid])).rows[0].id;
    assert.equal((await call(u.tecti, 'GET', `/attachments/${intId}/download`)).status, 403);
    const writes = [
      ['POST', '/projects', { titulo: 'X', origem: 'demanda_reuniao', tipo: 'novo_software' }], ['PUT', `/projects/${dpid}`, { titulo: 'Alterado', origem: 'demanda_reuniao', tipo: 'novo_software' }],
      ['POST', `/projects/${dp3.project.id}/assume`], ['POST', `/projects/${dpid}/team`, { usuario_id: u.colab, papel: 'representante' }],
      ['POST', `/projects/${dpid}/transition`, { acao: 'mover', etapa: 'em_desenvolvimento' }], ['POST', `/projects/${dpid}/transition`, { acao: 'reprovar', justificativa: 'x' }],
      ['POST', `/projects/${dpid}/meetings`, { titulo: 'X', data: '2031-01-01' }], ['POST', `/projects/${dpid}/tasks`, { titulo: 'X' }],
      ['POST', `/projects/${dpid}/assign`, { responsavel_id: u.dev2, motivo: 'x' }], ['DELETE', `/projects/${dpid}/attachments/${intId}`],
    ];
    for (const [m, url, body] of writes) assert.equal((await call(u.tecti, m, url, body)).status, 403, `técnico de T.I. bloqueado: ${m} ${url}`);
    assert.equal((await raw('SELECT titulo FROM dev_projetos WHERE id=$1', [dpid])).rows[0].titulo, 'Fluxo de aprovação', 'nada alterado');
    const ag = await call(u.tecti, 'GET', '/meetings');
    assert.ok(ag.meetings.length === 1 && ag.meetings[0].id === dmt.meeting.id, 'agenda: somente reuniões em que foi convidado');
    assert.equal((await call(u.tecti, 'POST', `/invites/${dmt.meeting.id}/response`, { resposta: 'confirmado' })).status, 200, 'técnico confirma presença normalmente');
    pass('Técnico de Suporte da T.I.: modo visualização, sem dados internos e sem alterações via API; confirma presença');

    assert.equal((await call(u.tecmkt, 'GET', '/projects')).status, 403, 'técnico de outro grupo sem acesso automático');
    assert.equal((await call(u.tecmkt, 'GET', '/permissions')).permissions.visualizar, false);
    assert.equal((await call(u.colab, 'GET', `/projects/${dpid}`)).status, 403, 'colaborador sem área interna');
    assert.equal((await call(u.colab, 'GET', '/requests/mine')).status, 200, 'colaborador vê as próprias solicitações');
    assert.equal((await call(u.colab, 'GET', `/invites/${dmt.meeting.id}`)).status, 200, 'colaborador vê a reunião em que foi convidado');
    pass('separação por grupos: outros grupos sem acesso; colaborador só solicitações e convites');

    assert.deepEqual(await snapshot(), before, 'chamados, mensagens e históricos de atendimento inalterados');
    pass('módulo de Atendimento preservado (chamados inalterados)');
    console.log(`\n${count} grupos de testes aprovados.`);
  } catch (e) {
    console.error('FALHA:', e);
    process.exitCode = 1;
  } finally {
    server?.close();
    try { fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true }); } catch {}
  }
})();
