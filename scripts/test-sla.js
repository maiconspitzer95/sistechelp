// Testes de integração isolados em PostgreSQL WASM (PGlite). Nenhuma conexão com o banco de produção é usada.
const assert = require('node:assert/strict');
const fs = require('fs');
const express = require('express');
const jwt = require('../server/node_modules/jsonwebtoken');
const { PGlite } = require('../server/node_modules/@electric-sql/pglite');
const database = require('../server/dist/config/database.js');
const { env } = require('../server/dist/config/env.js');

(async () => {
  const db = new PGlite();
  let tail = Promise.resolve();
  async function acquire() {
    let release;
    const next = new Promise((r) => (release = r));
    const old = tail;
    tail = old.then(() => next);
    await old;
    return release;
  }
  const raw = async (sql, params) => {
    const r = params ? await db.query(sql, params) : (await db.exec(sql)).at(-1) || { rows: [] };
    return {
      rows: r.rows,
      rowCount: /^\s*SELECT/i.test(sql) ? r.rows.length : r.affectedRows ?? r.rows.length,
    };
  };
  let inTransaction = false;
  database.pool.connect = async () => {
    const release = await acquire();
    return {
      query: async (sql, params) => {
        if (sql === 'BEGIN') inTransaction = true;
        try {
          return await raw(sql, params);
        } finally {
          if (sql === 'COMMIT' || sql === 'ROLLBACK') inTransaction = false;
        }
      },
      release,
    };
  };
  database.query = async (sql, params) => {
    if (inTransaction) {
      if (/^\s*SELECT/i.test(sql)) return raw(sql, params);
      console.trace('⚠️ NON-SELECT DURING TRANSACTION:', sql);
    }
    const release = await acquire();
    try {
      return await raw(sql, params);
    } finally {
      release();
    }
  };
  database.pool.query = database.query;

  let server;
  try {
    const { runMigrations } = require('../server/dist/database/migrate.js');
    const { computeTicketSlaSummary } = require('../server/dist/modules/tickets/sla.service.js');

    await runMigrations();

    // Seed mínimo para os testes
    const sectorId = (await raw("INSERT INTO setores(nome, sigla, ativo) VALUES('UTI Geral', 'UTI', true) RETURNING id")).rows[0].id;
    const tiSectorId = (await raw("INSERT INTO setores(nome, sigla, eh_setor_atendimento, ativo) VALUES('TI', 'TI', true, true) RETURNING id")).rows[0].id;

    const roles = {};
    for (const r of ['master', 'gestor', 'tecnico', 'colaborador']) {
      roles[r] = (await raw('INSERT INTO perfis(codigo, nome) VALUES($1, $1) RETURNING id', [r])).rows[0].id;
    }

    const users = {};
    for (const [k, role, canAttend] of [
      ['master', 'master', true],
      ['tech1', 'tecnico', true],
      ['tech2', 'tecnico', true],
      ['maintTech', 'tecnico', true],
      ['colab', 'colaborador', false],
    ]) {
      users[k] = (
        await raw(
          'INSERT INTO usuarios(nome, re, login, senha_hash, perfil_id, setor_id, pode_atender, ativo) VALUES($1, $1, $1, $1, $2, $3, $4, true) RETURNING id',
          [k, roles[role], sectorId, canAttend]
        )
      ).rows[0].id;
    }

    const tiGroupId = (await raw("INSERT INTO equipes_atendimento(nome, slug, setor_id, gestor_id) VALUES('TI', 'ti', $1, $2) RETURNING id", [tiSectorId, users.tech1])).rows[0].id;
    const maintGroupId = (await raw("INSERT INTO equipes_atendimento(nome, slug, setor_id, gestor_id) VALUES('Manutenção', 'manutencao', $1, $2) RETURNING id", [tiSectorId, users.maintTech])).rows[0].id;
    await raw('INSERT INTO usuarios_equipes(usuario_id, equipe_id) VALUES($1, $2), ($3, $2)', [users.tech1, tiGroupId, users.tech2]);
    await raw('INSERT INTO usuarios_equipes(usuario_id, equipe_id) VALUES($1, $2)', [users.maintTech, maintGroupId]);

    const tiCatId = (await raw("INSERT INTO categorias(nome, slug, grupo_atendimento_id, ativo) VALUES('Suporte TI', 'suporte-ti', $1, true) RETURNING id", [tiGroupId])).rows[0].id;
    const pedCatId = (await raw("INSERT INTO categorias(nome, slug, grupo_atendimento_id, ativo) VALUES('Pedidos', 'pedidos', $1, true) RETURNING id", [tiGroupId])).rows[0].id;

    // Aplicar estoque e criar um material para cenários 23 e 24
    await db.exec(fs.readFileSync('server/src/database/estoque.sql', 'utf8'));
    await db.exec(fs.readFileSync('server/src/database/estoque-v2.sql', 'utf8'));
    await db.exec(fs.readFileSync('server/src/database/estoque-v3.sql', 'utf8'));
    const matId = (await raw("INSERT INTO estoque_materiais(codigo, nome, unidade, minimo, saldo, ativo, aceita_pedido) VALUES('CABO-1', 'Cabo de Rede', 'UN', 1, 10, true, true) RETURNING id")).rows[0].id;

    // Cenário 22: Simular chamado legado 'resolvido' e rodar backfillHistoricalSla
    const { backfillHistoricalSla } = require('../server/dist/modules/tickets/sla.service.js');
    const legacyId = (
      await raw(
        `INSERT INTO chamados(protocolo, categoria_id, setor_solicitante_id, solicitante_id, tecnico_id, grupo_atendimento_id, status, titulo, descricao, solucao, data_resolucao, created_at)
         VALUES('LEG-001', $1, $2, $3, $4, $5, 'resolvido', 'Legado', 'Desc legado', 'Solucao legado', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '3 hours') RETURNING id`,
        [tiCatId, sectorId, users.colab, users.tech1, tiGroupId]
      )
    ).rows[0].id;
    await raw("INSERT INTO historico_chamados(chamado_id, usuario_id, acao, descricao, status_novo, created_at) VALUES($1, $2, 'abertura', 'Abertura', 'aberto', NOW() - INTERVAL '3 hours')", [legacyId, users.colab]);
    await raw("INSERT INTO historico_chamados(chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, created_at) VALUES($1, $2, 'atribuicao', 'Assumido', 'aberto', 'em_atendimento', NOW() - INTERVAL '2 hours')", [legacyId, users.tech1]);
    await raw("INSERT INTO historico_chamados(chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, created_at) VALUES($1, $2, 'resolucao', 'Resolvido', 'em_atendimento', 'resolvido', NOW() - INTERVAL '1 hour')", [legacyId, users.tech1]);

    const c = await database.pool.connect();
    await backfillHistoricalSla(c);
    c.release();
    const legRow = (await raw('SELECT * FROM chamados WHERE id=$1', [legacyId])).rows[0];
    assert.equal(legRow.status, 'concluido');
    assert(legRow.tempo_fila_seg >= 3500 && legRow.tempo_tecnico_seg >= 3500);
    console.log('✅ Cenário 22: Preservação histórica e conversão resolvido -> concluido');

    // Subir app Express
    const app = express();
    app.use(express.json());
    app.use('/api/tickets', require('../server/dist/modules/tickets/tickets.routes.js').default);
    app.use('/api/chat', require('../server/dist/modules/chat/chat.routes.js').default);
    app.use('/api/dashboard', require('../server/dist/modules/dashboard/dashboard.routes.js').default);
    app.use('/api/stock', require('../server/dist/modules/stock/stock.routes.js').default);
    server = app.listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    const base = 'http://127.0.0.1:' + server.address().port + '/api';

    const reqApi = async (path, role = 'master', method = 'GET', body) => {
      const token = jwt.sign({ id: users[role] || role }, env.JWT_SECRET);
      const r = await fetch(base + path, {
        method,
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      return { status: r.status, data: await r.json() };
    };

    // Cenário 1: Chamado aberto sem técnico contabiliza somente fila
    const cr = await reqApi('/tickets', 'colab', 'POST', {
      categoria_id: tiCatId,
      setor_solicitante_id: sectorId,
      titulo: 'Impressora offline',
      descricao: 'Impressora do posto 2 não imprime',
    });
    assert.equal(cr.status, 201, JSON.stringify(cr.data));
    const tid = cr.data.ticket.id;
    let ivs = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 ORDER BY inicio', [tid])).rows;
    assert.equal(ivs.length, 1);
    assert.equal(ivs[0].tipo, 'fila');
    assert.equal(ivs[0].fim, null);
    console.log('✅ Cenário 1: Chamado aberto sem técnico contabiliza somente tempo de fila');

    // Simular 30s na fila
    await raw("UPDATE chamados SET created_at = NOW() - INTERVAL '30 seconds' WHERE id = $1", [tid]);
    await raw("UPDATE chamados_intervalos_tempo SET inicio = NOW() - INTERVAL '30 seconds' WHERE chamado_id = $1 AND fim IS NULL", [tid]);

    // Cenários 2 & 3: Técnico assume -> encerra fila, inicia técnico
    const asg = await reqApi(`/tickets/${tid}/assign`, 'tech1', 'POST', {});
    assert.equal(asg.status, 200);
    ivs = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 ORDER BY inicio', [tid])).rows;
    assert.equal(ivs.length, 2);
    assert.equal(ivs[0].tipo, 'fila');
    assert(ivs[0].duracao_seg >= 29);
    assert.equal(ivs[1].tipo, 'tecnico');
    assert.equal(ivs[1].tecnico_id, users.tech1);
    assert.equal(ivs[1].fim, null);
    console.log('✅ Cenários 2 & 3: Técnico assume, encerra fila e inicia tempo técnico');

    // Cenário 6: Atualização sem pausar atendimento + nota interna não altera SLA
    const mCont = await reqApi(`/chat/${tid}`, 'tech1', 'POST', { conteudo: 'Verificando driver', acao_resposta: 'continuar_atendimento' });
    assert.equal(mCont.status, 201);
    assert.equal(mCont.data.status, 'em_atendimento');
    const mNote = await reqApi(`/chat/${tid}`, 'tech1', 'POST', { conteudo: 'Nota interna', eh_nota_interna: true, acao_resposta: 'aguardar_solicitante' });
    assert.equal(mNote.status, 201);
    assert.equal(mNote.data.status, 'em_atendimento');
    console.log('✅ Cenário 6: Atualização sem pausar atendimento e nota interna isolada');

    // Cenário 4: Técnico solicita retorno -> pausa tempo técnico
    await raw("UPDATE chamados_intervalos_tempo SET inicio = NOW() - INTERVAL '20 seconds' WHERE chamado_id = $1 AND fim IS NULL", [tid]);
    const mWait = await reqApi(`/chat/${tid}`, 'tech1', 'POST', { conteudo: 'Qual o IP?', acao_resposta: 'aguardar_solicitante' });
    assert.equal(mWait.status, 201);
    assert.equal(mWait.data.status, 'aguardando_usuario');
    ivs = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND fim IS NULL', [tid])).rows;
    assert.equal(ivs[0].tipo, 'aguardando_solicitante');
    console.log('✅ Cenário 4: Técnico solicita retorno e pausa tempo técnico');

    // Cenário 5: Solicitante responde -> retoma tempo técnico e destaca na fila
    const mReply = await reqApi(`/chat/${tid}`, 'colab', 'POST', { conteudo: 'IP 10.0.0.55' });
    assert.equal(mReply.status, 201);
    assert.equal(mReply.data.status, 'em_atendimento');
    const tReply = (await raw('SELECT destaque_tecnico FROM chamados WHERE id=$1', [tid])).rows[0];
    assert.equal(tReply.destaque_tecnico, true);
    console.log('✅ Cenário 5: Solicitante responde e retoma tempo técnico');

    // Cenário 7: Múltiplos ciclos de resposta e espera
    await reqApi(`/chat/${tid}`, 'tech1', 'POST', { conteudo: 'Confirme cabo', acao_resposta: 'aguardar_solicitante' });
    await reqApi(`/chat/${tid}`, 'colab', 'POST', { conteudo: 'Cabo conectado' });
    const waitCycles = Number((await raw("SELECT count(*) FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND tipo='aguardando_solicitante'", [tid])).rows[0].count);
    assert.equal(waitCycles, 2);
    console.log('✅ Cenário 7: Múltiplos ciclos de resposta e espera');

    // Cenário 8: Transferência entre técnicos
    const trf = await reqApi(`/tickets/${tid}/assign`, 'tech1', 'POST', { tecnico_id: users.tech2, motivo: 'Troca de turno' });
    assert.equal(trf.status, 200);
    ivs = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND fim IS NULL', [tid])).rows;
    assert.equal(ivs[0].tipo, 'tecnico');
    assert.equal(ivs[0].tecnico_id, users.tech2);
    console.log('✅ Cenário 8: Transferência entre técnicos');

    // Cenário 9: Retorno à fila geral
    const ret = await reqApi(`/tickets/${tid}/return-to-queue`, 'tech2', 'POST', { motivo: 'Reavaliar fila' });
    assert.equal(ret.status, 200);
    ivs = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND fim IS NULL', [tid])).rows;
    assert.equal(ivs[0].tipo, 'fila');
    console.log('✅ Cenário 9: Retorno para a fila geral');

    // Reassumir e concluir (10 & 11)
    await reqApi(`/tickets/${tid}/assign`, 'tech1', 'POST', {});
    const comp = await reqApi(`/tickets/${tid}/complete`, 'tech1', 'POST', { solucao: 'Impressora reinstalada na rede.' });
    assert.equal(comp.status, 200);
    const tComp = (await raw('SELECT * FROM chamados WHERE id=$1', [tid])).rows[0];
    assert.equal(tComp.status, 'concluido');
    assert.equal((await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND fim IS NULL', [tid])).rows.length, 0);
    console.log('✅ Cenários 10 & 11: Conclusão imediata sem avaliação');

    // Cenário 12: Avaliação posterior sem alterar SLA
    const rate = await reqApi(`/tickets/${tid}/rate`, 'colab', 'POST', { nota: 5, comentario: 'Rápido' });
    assert.equal(rate.status, 200);
    const tAfterRate = (await raw('SELECT * FROM chamados WHERE id=$1', [tid])).rows[0];
    assert.equal(tAfterRate.tempo_tecnico_seg, tComp.tempo_tecnico_seg);
    assert.equal(tAfterRate.tempo_fila_seg, tComp.tempo_fila_seg);
    console.log('✅ Cenário 12: Avaliação posterior sem alteração do SLA');

    // Cenário 15: Bloqueio de reabertura sem justificativa
    const badReopen = await reqApi(`/tickets/${tid}/reopen`, 'colab', 'POST', { justificativa: '  ' });
    assert.equal(badReopen.status, 400);
    console.log('✅ Cenário 15: Bloqueio de reabertura sem justificativa');

    // Cenários 13, 16 & 17: Reabertura pelo solicitante, preservação de acumulados, exclusão do período concluído
    await raw("UPDATE chamados SET data_conclusao = NOW() - INTERVAL '2 hours' WHERE id = $1", [tid]);
    const ro1 = await reqApi(`/tickets/${tid}/reopen`, 'colab', 'POST', { justificativa: 'Voltou a falhar' });
    assert.equal(ro1.status, 200);
    const tRo1 = (await raw('SELECT * FROM chamados WHERE id=$1', [tid])).rows[0];
    assert.equal(tRo1.reaberturas_count, 1);
    assert.equal(tRo1.status, 'em_atendimento');
    assert.equal(tRo1.tempo_tecnico_seg, tComp.tempo_tecnico_seg);
    console.log('✅ Cenários 13, 16 & 17: Reabertura pelo solicitante preservando tempos e excluindo período concluído');

    // Cenários 14 & 18: Nova conclusão e reabertura pelo técnico (múltiplas reaberturas)
    await reqApi(`/tickets/${tid}/complete`, 'tech1', 'POST', { solucao: 'Cabo trocado.' });
    const ro2 = await reqApi(`/tickets/${tid}/reopen`, 'tech1', 'POST', { justificativa: 'Validação adicional' });
    assert.equal(ro2.status, 200);
    const tRo2 = (await raw('SELECT * FROM chamados WHERE id=$1', [tid])).rows[0];
    assert.equal(tRo2.reaberturas_count, 2);
    console.log('✅ Cenários 14 & 18: Reabertura pelo técnico e múltiplas reaberturas');

    // Cenário 19: Reinício do servidor durante atendimento
    const actIv = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND fim IS NULL', [tid])).rows[0];
    const sum = computeTicketSlaSummary(tRo2, actIv, new Date(new Date(actIv.inicio).getTime() + 60000));
    assert(sum.tempo_tecnico_seg >= tRo2.tempo_tecnico_seg + 60);
    console.log('✅ Cenário 19: Persistência após reinício do servidor');

    // Cenários 20 & 21: Dashboard e controle de permissões por grupo
    const dMaster = await reqApi('/dashboard/overview?periodo=todos', 'master');
    assert.equal(dMaster.status, 200);
    assert(dMaster.data.resumo.total >= 2);
    const dDenied = await reqApi(`/dashboard/overview?grupo_id=${tiGroupId}`, 'maintTech');
    assert.equal(dDenied.status, 403);
    console.log('✅ Cenários 20 & 21: Dashboard e controle de permissões por grupo');

    // Cenários 23 & 24: Pedidos de materiais sem baixa duplicada
    const pedRes = await reqApi('/stock/orders', 'colab', 'POST', { setor_id: sectorId, items: [{ material_id: matId, quantidade: 2 }] });
    assert.equal(pedRes.status, 201);
    const pid = pedRes.data.ticket.id;
    await reqApi(`/tickets/${pid}/assign`, 'tech1', 'POST', {});
    const pedComp1 = await reqApi(`/tickets/${pid}/complete`, 'tech1', 'POST', { items: [{ material_id: matId, quantidade: 2 }] });
    assert.equal(pedComp1.status, 200);
    assert.equal(Number((await raw('SELECT saldo FROM estoque_materiais WHERE id=$1', [matId])).rows[0].saldo), 8);
    await reqApi(`/tickets/${pid}/reopen`, 'tech1', 'POST', { justificativa: 'Revisão documental' });
    const pedComp2 = await reqApi(`/tickets/${pid}/complete`, 'tech1', 'POST', { items: [{ material_id: matId, quantidade: 2 }] });
    assert.equal(pedComp2.status, 200);
    assert.equal(Number((await raw('SELECT saldo FROM estoque_materiais WHERE id=$1', [matId])).rows[0].saldo), 8);
    console.log('✅ Cenários 23 & 24: Pedidos com baixa correta e sem baixa duplicada');

    // Cenário 25: Ações simultâneas sem duplicação de intervalos
    const concCr = await reqApi('/tickets', 'colab', 'POST', { categoria_id: tiCatId, setor_solicitante_id: sectorId, titulo: 'Concorrência', descricao: 'Teste concorrência' });
    const cid = concCr.data.ticket.id;
    const [r1, r2] = await Promise.all([
      reqApi(`/tickets/${cid}/assign`, 'tech1', 'POST', {}),
      reqApi(`/tickets/${cid}/assign`, 'tech2', 'POST', {}),
    ]);
    assert.deepEqual([r1.status, r2.status].sort(), [200, 409]);
    const actConc = (await raw('SELECT * FROM chamados_intervalos_tempo WHERE chamado_id=$1 AND fim IS NULL', [cid])).rows;
    assert.equal(actConc.length, 1);
    console.log('✅ Cenário 25: Ações simultâneas sem duplicação de intervalos');

    console.log('\n🎉 TODOS OS 25 CENÁRIOS VALIDADOS COM SUCESSO (AMBIENTE ISOLADO PGLITE)!');
  } finally {
    if (server) server.close();
  }
})().catch((e) => {
  console.error('❌ Falha nos testes:', e);
  process.exit(1);
});
