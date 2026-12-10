/**
 * Testes ponta a ponta da integração Agendamento de Salas ↔ SIC.
 *
 * - SIC: aplicação Express real (server/dist) sobre PostgreSQL WASM isolado (PGlite) — nenhuma conexão
 *   com o banco real do SIC é utilizada.
 * - Agendamento de Salas: servidor real (processo separado) com banco SQLite temporário.
 * - Parte A (opcional): aplica a migration do Agendamento sobre uma CÓPIA do banco informado em
 *   AGENDA_DB_ORIGINAL (somente leitura) e confere a preservação dos dados.
 *
 * Uso: npm run agendamento:test
 * Variáveis opcionais: AGENDAMENTO_DIR (pasta do Agendamento de Salas), AGENDA_DB_ORIGINAL, SIC_DIST.
 */
process.env.NODE_ENV = 'test';
const path = require('path');
const os = require('os');
const fs = require('fs');
const crypto = require('crypto');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const { createRequire } = require('module');

const SERVER_DIR = path.resolve(__dirname, '../server');
const DIST = path.resolve(SERVER_DIR, process.env.SIC_DIST || 'dist');
const AG_DIR = path.resolve(process.env.AGENDAMENTO_DIR || path.join(__dirname, '../../agendamento_salas_santa_casa_nodejs'));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sic-agendamento-teste-'));
const TOKEN = crypto.randomBytes(32).toString('hex');
process.env.AGENDAMENTO_INTEGRATION_TOKEN = TOKEN;
process.env.UPLOAD_DIR = path.join(TMP, 'uploads');
process.env.JWT_SECRET = 'teste-' + crypto.randomBytes(8).toString('hex');

const sreq = createRequire(path.join(SERVER_DIR, 'package.json'));
const { PGlite } = sreq('@electric-sql/pglite');
const jwt = sreq('jsonwebtoken');
const { DatabaseSync } = require('node:sqlite');
const database = require(path.join(DIST, 'config/database.js'));
const { env } = require(path.join(DIST, 'config/env.js'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passCount = 0;
const pass = (s) => { passCount++; console.log('PASS', s); };

(async () => {
  // ------------------------------------------------------------------ PGlite como PostgreSQL do SIC
  const pg = new PGlite({ parsers: { 1082: (v) => v } });
  let tail = Promise.resolve();
  async function acquire() { let release; const next = new Promise((r) => (release = r)); const old = tail; tail = old.then(() => next); await old; return release; }
  const raw = async (sql, params) => {
    const r = params ? await pg.query(sql, params) : (await pg.exec(sql)).at(-1) || { rows: [] };
    return { rows: r.rows, rowCount: /^\s*(SELECT|WITH)/i.test(sql) ? r.rows.length : (r.affectedRows ?? r.rows.length) };
  };
  let inTransaction = false;
  database.pool.connect = async () => {
    const release = await acquire();
    return { query: async (sql, params) => { if (sql === 'BEGIN') inTransaction = true; try { return await raw(sql, params); } finally { if (sql === 'COMMIT' || sql === 'ROLLBACK') inTransaction = false; } }, release };
  };
  database.query = async (sql, params) => { if (inTransaction && /^\s*(SELECT|WITH)/i.test(sql)) return raw(sql, params); const release = await acquire(); try { return await raw(sql, params); } finally { release(); } };
  database.pool.query = database.query;

  let agProc = null; let agLog = '';
  const sicMod = require(path.join(DIST, 'server.js'));
  const sicServer = sicMod.server;
  try {
    await require(path.join(DIST, 'database/migrate.js')).runMigrations();
    await raw("SELECT setval('seq_chamados_protocolo', 1000)");
    const setor = async (nome, sigla) => (await raw('INSERT INTO setores(nome,sigla) VALUES($1,$2) RETURNING id', [nome, sigla])).rows[0].id;
    const ti = await setor('TI - TECNOLOGIA DA INFORMACAO', 'TI_TECNOLOGIA_DA_INFORMACAO');
    const adm = await setor('ADMINISTRACAO', 'ADM');
    const man = await setor('MANUTENCAO', 'MAN');
    const prof = {};
    for (const p of ['master', 'gestor', 'tecnico', 'colaborador']) prof[p] = (await raw('INSERT INTO perfis(codigo,nome) VALUES($1,$1) RETURNING id', [p])).rows[0].id;
    const mkUser = async (login, perfil, setorId, atende) => (await raw('INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) VALUES($1,$1,$1,$2,$3,$4,$5) RETURNING id', [login, 'x', prof[perfil], setorId, atende])).rows[0].id;
    const u = {
      gestor: await mkUser('gestor.ti', 'gestor', ti, true),
      tec1: await mkUser('tecnico1.ti', 'tecnico', ti, true),
      tec2: await mkUser('tecnico2.ti', 'tecnico', ti, true),
      tecMan: await mkUser('tecnico.manutencao', 'tecnico', man, true),
      colab: await mkUser('colaborador', 'colaborador', adm, false),
    };
    const grpTi = (await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id) VALUES('Tecnologia da Informação','ti',$1) RETURNING id", [ti])).rows[0].id;
    const grpMan = (await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id) VALUES('Manutenção','manutencao',$1) RETURNING id", [man])).rows[0].id;
    for (const x of [u.gestor, u.tec1, u.tec2]) await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [x, grpTi]);
    await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [u.tecMan, grpMan]);
    const catSoftware = (await raw("INSERT INTO categorias(nome,slug,grupo_atendimento_id,setor_responsavel_id,sla_horas,ordem) VALUES('Software','software',$1,$2,12,1) RETURNING id", [grpTi, ti])).rows[0].id;
    const legado = (await raw("INSERT INTO chamados(protocolo,categoria_id,setor_solicitante_id,solicitante_id,titulo,descricao,status,prazo_limite,grupo_atendimento_id) VALUES('SC-LEGADO',$1,$2,$3,'Chamado existente','Existente','aberto','2026-12-11 10:00:00-03',$4) RETURNING id, prazo_limite, updated_at", [catSoftware, adm, u.colab, grpTi])).rows[0];

    // ---------------------------------------------------------------- Migration do SIC (2x = idempotente)
    const sql = fs.readFileSync(path.join(SERVER_DIR, 'src/database/integracao-agendamento.sql'), 'utf8');
    await pg.exec(sql); await pg.exec(sql);
    const cat = (await raw("SELECT c.*, e.slug grupo FROM categorias c JOIN equipes_atendimento e ON e.id=c.grupo_atendimento_id WHERE c.slug='suporte-reunioes'")).rows;
    assert.equal(cat.length, 1); assert.equal(cat[0].grupo, 'ti'); assert.equal(cat[0].uso_interno, true); assert.equal(cat[0].nome, 'Suporte a reuniões');
    const intUser = (await raw("SELECT * FROM usuarios WHERE login='integracao.agendamento'")).rows;
    assert.equal(intUser.length, 1); assert.equal(intUser[0].ativo, false);
    assert.equal((await raw("SELECT count(*)::int n FROM categorias WHERE uso_interno = false")).rows[0].n, 1, 'categorias existentes preservadas e não marcadas como internas');
    pass('Migration do SIC idempotente: categoria "Suporte a reuniões" vinculada à T.I., usuário de integração inativo, dados preservados');

    // ---------------------------------------------------------------- Sobe o SIC
    await new Promise((r) => sicServer.listen(0, '127.0.0.1', r));
    const sicPort = sicServer.address().port;
    const SIC = `http://127.0.0.1:${sicPort}`;
    const tok = (id) => jwt.sign({ id }, env.JWT_SECRET);
    const sicGet = async (p, userId) => { const r = await fetch(SIC + '/api' + p, { headers: { Authorization: 'Bearer ' + tok(userId) } }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
    const sicPost = async (p, userId, body) => { const r = await fetch(SIC + '/api' + p, { method: 'POST', headers: { Authorization: 'Bearer ' + tok(userId), 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
    const intPut = async (id, body, token = TOKEN) => { const r = await fetch(`${SIC}/api/integracoes/agendamento/reservas/${id}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };

    // ---------------------------------------------------------------- Parte A: migration do Agendamento sobre cópia do banco real
    const original = process.env.AGENDA_DB_ORIGINAL;
    if (original && fs.existsSync(original)) {
      const copia = path.join(TMP, 'agenda-copia.db');
      const src = new DatabaseSync(original, { readOnly: true });
      src.exec(`VACUUM INTO '${copia.replace(/'/g, "''")}'`);
      const antes = {};
      for (const t of ['bookings', 'users', 'rooms', 'holidays', 'settings']) antes[t] = src.prepare(`SELECT count(*) n FROM ${t}`).get().n;
      const amostra = src.prepare('SELECT * FROM bookings ORDER BY id').all();
      src.close();
      const p = await startAgendamento(copia, SIC, sicPort + 1000, true);
      await p.stop();
      const dbc = new DatabaseSync(copia, { readOnly: true });
      for (const t of Object.keys(antes)) assert.equal(dbc.prepare(`SELECT count(*) n FROM ${t}`).get().n, antes[t], `contagem de ${t} preservada`);
      const depois = dbc.prepare('SELECT * FROM bookings ORDER BY id').all();
      for (let i = 0; i < amostra.length; i++) for (const k of Object.keys(amostra[i])) assert.deepEqual(depois[i][k], amostra[i][k], `reserva ${amostra[i].id}.${k} preservada`);
      assert.equal(dbc.prepare("SELECT count(*) n FROM schema_migrations WHERE name='2026-12-10_integracao_sic'").get().n, 1);
      assert.ok(depois.every((b) => b.ti_support === 0 && b.sic_ticket_id === null), 'reservas existentes sem suporte e sem OS');
      dbc.close();
      const p2 = await startAgendamento(copia, SIC, sicPort + 1001, true); await p2.stop();
      assert.ok(!/Migration aplicada/.test(p2.log()), 'migration não reaplicada no segundo início');
      pass(`Migration do Agendamento sobre cópia do banco real: ${antes.bookings} reservas, ${antes.users} usuários, ${antes.rooms} salas preservados; backup gerado; segunda inicialização sem reaplicar`);
    } else {
      console.log('INFO Parte A ignorada (AGENDA_DB_ORIGINAL não informado)');
    }

    // ---------------------------------------------------------------- Parte B: Agendamento com banco novo
    const agDb = path.join(TMP, 'agenda-teste.db');
    const agPort = 20000 + Math.floor(Math.random() * 20000);
    agProc = await startAgendamento(agDb, SIC, agPort, false);
    const AG = `http://127.0.0.1:${agPort}`;
    const loginAg = async (username, password) => { const r = await fetch(AG + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }); assert.equal(r.status, 200); return r.headers.get('set-cookie').split(';')[0]; };
    const admin = await loginAg('admin', 'admin123');
    const usuario = await loginAg('usuario', '1234');
    const ag = async (cookie, method, p, body) => { const r = await fetch(AG + p, { method, headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
    const agDbRead = () => new DatabaseSync(agDb, { readOnly: true });
    const booking = (id) => { const d = agDbRead(); try { return d.prepare('SELECT * FROM bookings WHERE id=?').get(id); } finally { d.close(); } };
    const link = async (id, ativo = true) => (await raw(`SELECT ca.*, to_char(ca.suporte_previsto_para AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD HH24:MI') previsto_local, c.status chamado_status, c.protocolo, c.descricao, c.titulo, c.prazo_limite, c.created_at chamado_created, c.tecnico_id, c.grupo_atendimento_id, c.categoria_id FROM chamados_agendamento ca JOIN chamados c ON c.id=ca.chamado_id WHERE ca.chave_origem=$1 ${ativo ? 'AND ca.ativo' : ''} ORDER BY ca.created_at`, ['agendamento_salas:' + id])).rows;
    const historico = async (chamadoId) => (await raw('SELECT acao, descricao, status_novo FROM historico_chamados WHERE chamado_id=$1 ORDER BY created_at', [chamadoId])).rows;
    const notifs = async (chamadoId) => (await raw('SELECT n.usuario_id, n.titulo, n.mensagem FROM notificacoes n WHERE n.chamado_id=$1 ORDER BY n.created_at', [chamadoId])).rows;
    const totalOS = async () => (await raw('SELECT count(*)::int n FROM chamados_agendamento')).rows[0].n;
    const rooms = (await ag(admin, 'GET', '/api/rooms')).body;
    const sala1 = rooms[0], sala2 = rooms[1];
    const base = (o = {}) => ({ room_id: sala1.id, day: '2026-12-15', start: '14:00', end: '15:30', name: 'Maria Souza', sector: 'Administração', agenda: 'Planejamento 2027', public_type: 'INTERNO', status: 'APROVADA', ...o });

    // 1. Reserva sem suporte
    let r = await ag(admin, 'POST', '/api/bookings', base({ start: '08:00', end: '09:00' }));
    assert.equal(r.status, 200); assert.equal(r.body.sic, null);
    assert.equal(await totalOS(), 0); assert.equal(booking(r.body.id).sic_integration_status, null);
    pass('Reserva sem solicitação de suporte: salva normalmente, nenhuma OS aberta');

    // validação do campo obrigatório
    r = await ag(admin, 'POST', '/api/bookings', base({ start: '10:00', end: '11:00', ti_support: true, ti_support_description: '  ' }));
    assert.equal(r.status, 400); assert.match(r.body.detail, /suporte da T\.I\./);
    pass('Descrição do suporte obrigatória quando a opção está marcada');

    // 2. Reserva com suporte
    r = await ag(admin, 'POST', '/api/bookings', base({ ti_support: true, ti_support_description: 'Projetor e videoconferência' }));
    assert.equal(r.status, 200); assert.equal(r.body.sic.status, 'INTEGRADA');
    const b2 = r.body.id;
    let L = await link(b2);
    assert.equal(L.length, 1);
    assert.equal(L[0].titulo, 'Suporte de T.I. para reunião agendada');
    assert.equal(L[0].categoria_id, cat[0].id); assert.equal(L[0].grupo_atendimento_id, grpTi); assert.equal(L[0].tecnico_id, null); assert.equal(L[0].chamado_status, 'aberto');
    assert.equal(L[0].previsto_local, '2026-12-15 13:45', 'suporte previsto 15 min antes do início');
    for (const linha of ['Solicitação automática de suporte da T.I. para reunião agendada.', 'Responsável: Maria Souza', 'Setor: Administração', `Sala: ${sala1.name}`, 'Data: 15/12/2026', 'Horário de início: 14:00', 'Horário de término: 15:30', 'Pauta: Planejamento 2027', 'Suporte solicitado: Projetor e videoconferência', 'A equipe de T.I. deverá realizar a preparação dos equipamentos antes do início da reunião.', `Identificador da reserva: agendamento_salas:${b2}`, 'Status da reserva: Aprovada', 'Origem: Sistema de Agendamento de Salas', 'Horário previsto para realização do suporte: até 13:45 de 15/12/2026'])
      assert.ok(L[0].descricao.includes(linha), 'descrição contém: ' + linha);
    let bk = booking(b2);
    assert.equal(bk.sic_ticket_id, L[0].chamado_id); assert.equal(bk.sic_ticket_number, L[0].protocolo); assert.equal(bk.sic_integration_status, 'INTEGRADA'); assert.equal(bk.sic_ticket_status, 'aberto');
    assert.match(r.body.sic.message, new RegExp(L[0].protocolo));
    let N = await notifs(L[0].chamado_id);
    assert.deepEqual(N.map((n) => n.usuario_id).sort(), [u.gestor, u.tec1, u.tec2].sort(), 'notificação para a equipe de T.I.');
    assert.equal(N[0].mensagem, 'Nova solicitação de suporte a reunião — Administração — 15/12/2026 às 14h.');
    const listed = (await ag(admin, 'GET', '/api/bookings?start=2026-12-15&end=2026-12-15')).body.find((x) => x.id === b2);
    assert.equal(listed.sic_ticket_url, `${SIC}/technician/tickets/${L[0].chamado_id}`);
    assert.ok(!JSON.stringify(listed).includes(TOKEN), 'token não exposto ao frontend');
    pass(`Reserva com suporte: OS ${L[0].protocolo} na fila da T.I., sem técnico, descrição no modelo, suporte previsto 13:45, número da OS gravado na reserva, notificação enviada`);

    // SLA preservado: prazo da OS = SLA da categoria (24h), distinto do horário do suporte
    const slaH = (new Date(L[0].prazo_limite) - new Date(L[0].chamado_created)) / 3600000;
    assert.ok(Math.abs(slaH - 24) < 0.05, 'prazo_limite = abertura + SLA da categoria');

    // 13. Visibilidade
    assert.equal((await sicGet('/tickets/' + L[0].chamado_id, u.tec1)).status, 200);
    assert.equal((await sicGet('/tickets/' + L[0].chamado_id, u.gestor)).status, 200);
    assert.equal((await sicGet('/tickets/' + L[0].chamado_id, u.tecMan)).status, 403);
    assert.equal((await sicGet('/tickets/' + L[0].chamado_id, u.colab)).status, 403);
    const fila = (await sicGet('/tickets?limit=50', u.tec1)).body.tickets;
    const naFila = fila.find((t) => t.id === L[0].chamado_id);
    assert.ok(naFila && naFila.reuniao_suporte_previsto_para && naFila.reuniao_sala === sala1.name, 'fila traz dados do agendamento');
    assert.ok(!(await sicGet('/tickets?limit=50', u.tecMan)).body.tickets.some((t) => t.id === L[0].chamado_id));
    const det = (await sicGet('/tickets/' + L[0].chamado_id, u.tec1)).body.ticket;
    assert.equal(det.reuniao_pauta, 'Planejamento 2027'); assert.equal(det.reuniao_suporte_descricao, 'Projetor e videoconferência');
    const catsPublicas = (await (await fetch(SIC + '/api/tickets/categories')).json()).categories.map((c) => c.slug);
    const catsInternas = (await (await fetch(SIC + '/api/tickets/categories?incluir_internas=true')).json()).categories.map((c) => c.slug);
    assert.ok(!catsPublicas.includes('suporte-reunioes') && catsInternas.includes('suporte-reunioes'));
    assert.equal((await fetch(SIC + '/api/tickets/categories/suporte-reunioes')).status, 404);
    const manual = await sicPost('/tickets', u.colab, { categoria_id: cat[0].id, titulo: 'x', descricao: 'y', setor_solicitante_id: adm });
    assert.equal(manual.status, 400);
    pass('Visibilidade: técnicos e gestor da T.I. acessam a OS e a veem na fila com dados da reunião; técnico de outro grupo e colaborador não; categoria oculta do portal e sem abertura manual');

    // 3. Pendente de aprovação → aprovação
    r = await ag(usuario, 'POST', '/api/bookings', base({ day: '2026-12-16', start: '09:00', end: '10:00', status: 'PENDENTE', name: 'João Lima', ti_support: true, ti_support_description: 'Notebook e áudio' }));
    assert.equal(r.status, 200); assert.equal(r.body.status, 'PENDENTE');
    const b3 = r.body.id; L = await link(b3);
    assert.ok(L[0].descricao.startsWith('ATENÇÃO: a reunião ainda aguarda aprovação'), 'OS informa aguardando aprovação');
    assert.equal(L[0].status_reserva, 'PENDENTE');
    r = await ag(admin, 'POST', `/api/bookings/${b3}/decision`, { status: 'APROVADA', note: 'ok' });
    assert.equal(r.status, 200);
    let L2 = await link(b3);
    assert.equal(L2.length, 1); assert.equal(L2[0].chamado_id, L[0].chamado_id); assert.equal(L2[0].status_reserva, 'APROVADA');
    assert.ok(!L2[0].descricao.includes('ATENÇÃO'));
    let H = await historico(L[0].chamado_id);
    assert.ok(H.some((h) => h.acao === 'atualizacao_agendamento' && h.descricao.startsWith('Reunião aprovada')));
    N = await notifs(L[0].chamado_id);
    assert.ok(N.some((n) => n.titulo.startsWith('Reunião aprovada')));
    pass('Reserva pendente de aprovação: OS aberta informando a pendência; ao aprovar, a mesma OS é atualizada, histórico registrado e T.I. notificada');

    // reprovação
    r = await ag(usuario, 'POST', '/api/bookings', base({ day: '2026-12-16', start: '11:00', end: '12:00', status: 'PENDENTE', ti_support: true, ti_support_description: 'Projetor' }));
    const b3r = r.body.id;
    r = await ag(admin, 'POST', `/api/bookings/${b3r}/decision`, { status: 'REJEITADA', note: 'Sala reservada para a diretoria' });
    L = await link(b3r);
    assert.equal(L[0].chamado_status, 'cancelado');
    H = await historico(L[0].chamado_id);
    assert.ok(H.some((h) => h.status_novo === 'cancelado' && h.descricao.includes('Reserva reprovada') && h.descricao.includes('Sala reservada para a diretoria')));
    assert.equal(booking(b3r).sic_integration_status, 'CANCELADA');
    pass('Reprovação da reserva: solicitação de suporte em aberto cancelada com motivo no histórico');

    // 4. Alteração de data e horário
    const L0 = (await link(b2))[0];
    const prazoAntes = L0.prazo_limite;
    r = await ag(admin, 'PUT', `/api/bookings/${b2}`, base({ day: '2026-12-17', start: '16:00', end: '17:00', ti_support: true, ti_support_description: 'Projetor e videoconferência' }));
    assert.equal(r.status, 200);
    L = await link(b2);
    assert.equal(L.length, 1); assert.equal(L[0].chamado_id, L0.chamado_id, 'mesma OS');
    assert.equal(L[0].previsto_local, '2026-12-17 15:45', 'horário previsto recalculado');
    assert.equal(String(L[0].prazo_limite), String(prazoAntes), 'SLA não alterado pela remarcação');
    H = await historico(L0.chamado_id);
    const hData = H.find((h) => h.acao === 'atualizacao_agendamento' && h.descricao.includes('Data: 15/12/2026 → 17/12/2026'));
    assert.ok(hData && hData.descricao.includes('Horário de início: 14:00 → 16:00') && hData.descricao.includes('até 15:45 de 17/12/2026'));
    assert.ok((await notifs(L0.chamado_id)).some((n) => n.titulo.startsWith('Reserva alterada')));
    assert.equal(await raw('SELECT count(*)::int n FROM chamados_agendamento WHERE chave_origem=$1', ['agendamento_salas:' + b2]).then((x) => x.rows[0].n), 1);
    pass('Alteração de data e horário: mesma OS atualizada, horário previsto recalculado (15:45), SLA preservado, histórico e notificação');

    // 5. Alteração de sala, responsável, setor, pauta e descrição
    r = await ag(admin, 'PUT', `/api/bookings/${b2}`, base({ room_id: sala2.id, day: '2026-12-17', start: '16:00', end: '17:00', name: 'Ana Prado', sector: 'Financeiro', agenda: 'Orçamento', ti_support: true, ti_support_description: 'Somente projetor' }));
    H = await historico(L0.chamado_id);
    const hSala = H.filter((h) => h.acao === 'atualizacao_agendamento').at(-1).descricao;
    for (const t of [`Sala: ${sala1.name} → ${sala2.name}`, 'Responsável: Maria Souza → Ana Prado', 'Setor: Administração → Financeiro', 'Pauta: Planejamento 2027 → Orçamento', 'Suporte solicitado: Projetor e videoconferência → Somente projetor']) assert.ok(hSala.includes(t), t);
    L = await link(b2); assert.ok(L[0].descricao.includes(`Sala: ${sala2.name}`)); assert.equal(L[0].sala, sala2.name);
    pass('Alteração de sala, responsável, setor, pauta e descrição sincronizadas na OS e no histórico');

    // 6. Cancelamento da reserva com técnico atribuído
    r = await sicPost(`/tickets/${L0.chamado_id}/assign`, u.tec1, {});
    assert.equal(r.status, 200);
    r = await ag(admin, 'POST', `/api/bookings/${b2}/cancel`, { reason: 'Reunião adiada' });
    assert.equal(r.status, 200);
    L = await link(b2);
    assert.equal(L[0].chamado_status, 'cancelado');
    H = await historico(L0.chamado_id);
    assert.ok(H.some((h) => h.status_novo === 'cancelado' && h.descricao.includes('Reserva cancelada') && h.descricao.includes('Reunião adiada')));
    N = await notifs(L0.chamado_id);
    assert.ok(N.some((n) => n.usuario_id === u.tec1 && n.titulo === 'Suporte a reunião cancelado'), 'técnico responsável notificado');
    assert.equal((await raw('SELECT count(*)::int n FROM chamados WHERE id=$1', [L0.chamado_id])).rows[0].n, 1, 'OS preservada para auditoria');
    pass('Cancelamento da reserva: OS em aberto cancelada, motivo no histórico, técnico responsável notificado, registro preservado');

    // 7. Retirada e nova solicitação do suporte
    r = await ag(admin, 'POST', '/api/bookings', base({ day: '2026-12-18', start: '08:00', end: '09:00', ti_support: true, ti_support_description: 'Áudio' }));
    const b7 = r.body.id; const os1 = (await link(b7))[0];
    r = await ag(admin, 'PUT', `/api/bookings/${b7}`, base({ day: '2026-12-18', start: '08:00', end: '09:00', ti_support: false, ti_support_description: 'Áudio' }));
    assert.equal((await link(b7))[0].chamado_status, 'cancelado');
    assert.ok((await historico(os1.chamado_id)).some((h) => h.descricao.includes('Suporte da T.I. retirado')));
    r = await ag(admin, 'PUT', `/api/bookings/${b7}`, base({ day: '2026-12-18', start: '08:00', end: '09:00', ti_support: true, ti_support_description: 'Áudio e microfone' }));
    const ativos = await link(b7); const todos = await link(b7, false);
    assert.equal(ativos.length, 1, 'apenas uma OS ativa'); assert.equal(todos.length, 2);
    assert.notEqual(ativos[0].chamado_id, os1.chamado_id); assert.equal(ativos[0].chamado_status, 'aberto');
    assert.equal(booking(b7).sic_ticket_number, ativos[0].protocolo);
    pass(`Retirada e nova solicitação: OS ${os1.protocolo} cancelada e preservada; nova OS ${ativos[0].protocolo} é a única ativa`);

    // 8. Alteração de reserva com OS concluída
    r = await ag(admin, 'POST', '/api/bookings', base({ day: '2026-12-19', start: '10:00', end: '11:00', ti_support: true, ti_support_description: 'Videoconferência' }));
    const b8 = r.body.id; const os8 = (await link(b8))[0];
    assert.equal((await sicPost(`/tickets/${os8.chamado_id}/assign`, u.tec2, {})).status, 200);
    assert.equal((await sicPost(`/tickets/${os8.chamado_id}/status`, u.tec2, { status: 'concluido', motivo: 'Equipamentos preparados' })).status, 200);
    r = await ag(admin, 'PUT', `/api/bookings/${b8}`, base({ day: '2026-12-19', start: '13:00', end: '14:00', ti_support: true, ti_support_description: 'Videoconferência' }));
    L = await link(b8);
    assert.equal(L[0].chamado_status, 'concluido', 'OS concluída não reaberta nem cancelada'); assert.equal(L[0].chamado_id, os8.chamado_id);
    H = await historico(os8.chamado_id);
    assert.ok(H.some((h) => h.acao === 'registro_agendamento' && h.descricao.includes('após a conclusão do atendimento') && h.descricao.includes('Horário de início: 10:00 → 13:00')));
    assert.ok((await notifs(os8.chamado_id)).some((n) => n.usuario_id === u.tec2 && n.titulo.includes('concluída')));
    r = await ag(admin, 'POST', `/api/bookings/${b8}/cancel`, { reason: 'Cancelada pela diretoria' });
    L = await link(b8);
    assert.equal(L[0].chamado_status, 'concluido', 'cancelamento não desfaz atendimento concluído');
    assert.ok((await historico(os8.chamado_id)).some((h) => h.descricao.includes('Reserva cancelada após a conclusão')));
    pass('Alteração e cancelamento de reserva com OS concluída: atendimento preservado, alteração registrada no histórico e T.I. notificada');

    // 11. Tentativa de abertura duplicada
    const payload = { revisao: 1, suporte_solicitado: true, suporte_descricao: 'Projetor', responsavel: 'Teste', setor: 'Administração', sala: 'AUDITÓRIO', data: '2026-12-20', hora_inicio: '09:00', hora_fim: '10:00', pauta: 'Duplicidade', status_reserva: 'APROVADA', antecedencia_minutos: 15 };
    const simult = await Promise.all([intPut(900001, payload), intPut(900001, payload), intPut(900001, payload), intPut(900001, { ...payload, revisao: 2 })]);
    assert.ok(simult.every((x) => x.status === 200));
    assert.equal((await raw("SELECT count(*)::int n FROM chamados_agendamento WHERE chave_origem='agendamento_salas:900001'")).rows[0].n, 1);
    const replay = await intPut(900001, payload);
    assert.equal(replay.body.acao, 'ignorado_revisao_antiga');
    r = await ag(admin, 'POST', '/api/bookings', base({ day: '2026-12-21', start: '09:00', end: '10:00', ti_support: true, ti_support_description: 'Projetor' }));
    const b11 = r.body.id;
    const dup = await ag(admin, 'POST', '/api/bookings', base({ day: '2026-12-21', start: '09:00', end: '10:00', ti_support: true, ti_support_description: 'Projetor' }));
    assert.equal(dup.status, 409, 'segundo clique bloqueado pelo conflito de horário');
    const before11 = await totalOS();
    for (let i = 0; i < 3; i++) assert.equal((await ag(admin, 'POST', `/api/admin/sic-integration/${b11}/resend`)).status, 200);
    assert.equal(await totalOS(), before11, 'reenvios manuais não duplicam OS');
    assert.equal((await link(b11)).length, 1);
    pass('Tentativa de abertura duplicada: requisições simultâneas, reenvio de revisão antiga, duplo clique e reenvios manuais geram uma única OS');

    // 12. Token inválido
    r = await intPut(900002, payload, 'token-invalido-' + 'x'.repeat(40));
    assert.equal(r.status, 401);
    r = await intPut(900002, payload, '');
    assert.equal(r.status, 401);
    assert.equal((await raw("SELECT count(*)::int n FROM chamados_agendamento WHERE chave_origem='agendamento_salas:900002'")).rows[0].n, 0);
    assert.ok((await raw("SELECT count(*)::int n FROM integracao_agendamento_logs WHERE acao='token_invalido'")).rows[0].n >= 2);
    env.AGENDAMENTO_INTEGRATION_TOKEN = crypto.randomBytes(32).toString('hex'); // SIC passa a exigir outro token
    r = await ag(admin, 'POST', '/api/bookings', base({ day: '2026-12-22', start: '09:00', end: '10:00', ti_support: true, ti_support_description: 'Projetor' }));
    assert.equal(r.status, 200, 'reserva salva mesmo com token recusado'); assert.equal(r.body.sic.status, 'FALHA');
    assert.equal(r.body.sic.message, 'Reserva salva. A solicitação de suporte da T.I. está aguardando envio ao SIC.');
    const b12 = r.body.id;
    assert.match(booking(b12).sic_last_error, /Token de integração recusado/);
    const test = await ag(admin, 'POST', '/api/admin/sic-integration/test');
    assert.equal(test.body.ok, false); assert.match(test.body.message, /token inválido/);
    env.AGENDAMENTO_INTEGRATION_TOKEN = TOKEN;
    assert.equal((await ag(admin, 'POST', `/api/admin/sic-integration/${b12}/resend`)).body.sic.status, 'INTEGRADA');
    assert.equal((await ag(usuario, 'GET', '/api/admin/sic-integration')).status, 403, 'tela de integração restrita a administradores');
    pass('Token inválido: SIC recusa (401) e registra; Agendamento salva a reserva, marca falha e o administrador reenvia após corrigir');

    // Validação de dados e escopo da API
    r = await intPut(900003, { ...payload, data: '2026-02-30' }); assert.equal(r.status, 400);
    r = await intPut(900003, { ...payload, hora_fim: '08:00' }); assert.equal(r.status, 400);
    r = await intPut(900003, { ...payload, suporte_descricao: '' }); assert.equal(r.status, 400);
    r = await intPut('abc', payload); assert.equal(r.status, 400);
    r = await intPut(900004, { ...payload, chamado_id: legado.id, protocolo: 'SC-LEGADO', status: 'cancelado' });
    assert.equal(r.status, 200); assert.notEqual(r.body.chamado.id, legado.id);
    const leg = (await raw('SELECT status, descricao, prazo_limite FROM chamados WHERE id=$1', [legado.id])).rows[0];
    assert.equal(leg.status, 'aberto'); assert.equal(leg.descricao, 'Existente');
    pass('Validação dos dados recebidos e escopo: payload inválido recusado; a API não alcança chamados não originados pelo Agendamento');

    // 9/10. SIC indisponível e reenvio automático
    await new Promise((res) => { sicServer.close(res); sicServer.closeAllConnections(); });
    r = await ag(admin, 'POST', '/api/bookings', base({ day: '2026-12-23', start: '14:00', end: '15:00', ti_support: true, ti_support_description: 'Projetor' }));
    assert.equal(r.status, 200, 'reserva salva com o SIC fora do ar');
    assert.equal(r.body.sic.status, 'PENDENTE');
    assert.equal(r.body.sic.message, 'Reserva salva. A solicitação de suporte da T.I. está aguardando envio ao SIC.');
    const b9 = r.body.id;
    let q = agDbRead(); const fq = q.prepare('SELECT * FROM sic_integration_queue WHERE booking_id=?').get(b9); const fl = q.prepare("SELECT count(*) n FROM sic_integration_logs WHERE booking_id=? AND success=0").get(b9).n; q.close();
    assert.equal(fq.status, 'PENDENTE'); assert.ok(fl >= 1);
    pass('SIC temporariamente indisponível: reserva salva, solicitação registrada como pendente na fila persistente, log de falha');
    await new Promise((res) => sicServer.listen(sicPort, '127.0.0.1', res));
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) { await sleep(500); ok = booking(b9).sic_integration_status === 'INTEGRADA'; }
    assert.ok(ok, 'reenvio automático concluiu a integração');
    assert.equal((await link(b9)).length, 1);
    q = agDbRead(); assert.equal(q.prepare('SELECT status FROM sic_integration_queue WHERE booking_id=?').get(b9).status, 'CONCLUIDA'); q.close();
    pass('Reenvio automático após restabelecimento: fila enviou sozinha, status atualizado para "Integrada ao SIC", OS única');

    // Status do atendimento consultado no SIC
    const os9 = (await link(b9))[0];
    await sicPost(`/tickets/${os9.chamado_id}/assign`, u.tec1, {});
    r = await ag(usuario, 'GET', `/api/bookings/${b9}/sic`);
    assert.equal(r.status, 200); assert.equal(r.body.booking.sic_ticket_status, 'em_atendimento'); assert.equal(r.body.booking.sic_technician, 'tecnico1.ti');
    pass('Tela de detalhes da reserva: número da OS, status da integração e status do atendimento da T.I. atualizados a partir do SIC');

    // 15. SLA existente preservado
    const legDepois = (await raw('SELECT prazo_limite, updated_at FROM chamados WHERE id=$1', [legado.id])).rows[0];
    assert.equal(String(legDepois.prazo_limite), String(legado.prazo_limite));
    const novo = await sicPost('/tickets', u.colab, { categoria_id: catSoftware, titulo: 'Erro no sistema', descricao: 'Detalhes', setor_solicitante_id: adm });
    assert.equal(novo.status, 201);
    const h12 = (new Date(novo.body.ticket.prazo_limite) - new Date(novo.body.ticket.created_at)) / 3600000;
    assert.ok(Math.abs(h12 - 12) < 0.05, 'chamado comum continua com SLA da categoria (12h)');
    const stats = await sicGet('/tickets/my-stats', u.tec1); assert.equal(stats.status, 200);
    pass('Regras de SLA preservadas: chamados existentes inalterados, novos chamados com SLA da categoria, OS de reunião com prazo de SLA independente do horário do suporte');

    console.log(`\n${passCount} cenários aprovados.`);
  } catch (e) {
    console.error('\nFALHA:', e && e.stack || e);
    if (agLog) console.error('--- log do Agendamento ---\n' + agLog.slice(-4000));
    process.exitCode = 1;
  } finally {
    if (agProc) await agProc.stop();
    try { sicServer.closeAllConnections(); sicServer.close(); } catch {}
    await pg.close().catch(() => {});
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
    setTimeout(() => process.exit(process.exitCode || 0), 200);
  }

  function startAgendamento(dbPath, sicUrl, port, quiet) {
    return new Promise((resolve, reject) => {
      let out = '';
      const child = spawn(process.execPath, ['server.js'], {
        cwd: AG_DIR,
        env: {
          PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOST: '127.0.0.1', PORT: String(port), AGENDA_DB_PATH: dbPath,
          SIC_API_URL: sicUrl + '/api', SIC_INTEGRATION_TOKEN: TOKEN, TI_SUPPORT_ADVANCE_MINUTES: '15',
          SIC_RETRY_INTERVAL_SECONDS: '5', SIC_TIMEOUT_MS: '3000',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const onData = (d) => { out += d; if (!quiet) agLog += d; };
      child.stdout.on('data', onData); child.stderr.on('data', onData);
      const api = {
        log: () => out,
        stop: () => new Promise((r) => { if (child.exitCode !== null) return r(); child.once('exit', r); child.kill(); }),
      };
      const t0 = Date.now();
      (async function wait() {
        while (Date.now() - t0 < 15000) {
          if (child.exitCode !== null) return reject(new Error('Agendamento encerrou: ' + out));
          try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return resolve(api); } catch {}
          await sleep(150);
        }
        reject(new Error('Agendamento não iniciou: ' + out));
      })();
    });
  }
})();
