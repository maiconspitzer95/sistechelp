// Testes isolados de impressão multi-perfil e reclassificação de chamados em PostgreSQL WASM.
const assert = require('node:assert/strict');
const fs = require('fs');
const { PGlite } = require('../server/node_modules/@electric-sql/pglite');
const express = require('express');
const jwt = require('../server/node_modules/jsonwebtoken');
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
      rowCount: /^\s*SELECT/i.test(sql) ? r.rows.length : (r.affectedRows ?? r.rows.length),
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
    if (inTransaction && /^\s*SELECT/i.test(sql)) return raw(sql, params);
    const release = await acquire();
    try {
      return await raw(sql, params);
    } finally {
      release();
    }
  };
  database.pool.query = database.query;

  let server;
  let count = 0;
  const pass = (s) => {
    count++;
    console.log('PASS', s);
  };

  try {
    await require('../server/dist/database/migrate.js').runMigrations();

    const sector = (await raw("INSERT INTO setores(nome,sigla) VALUES('UTI','UTI') RETURNING id")).rows[0].id;
    const ids = {};
    for (const role of ['master', 'tecnico', 'colaborador']) {
      const profile = (await raw('INSERT INTO perfis(codigo,nome) VALUES($1,$1) RETURNING id', [role])).rows[0].id;
      ids[role] = (
        await raw(
          'INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) VALUES($1,$1,$1,$1,$2,$3,$4) RETURNING id',
          [role, profile, sector, role !== 'colaborador']
        )
      ).rows[0].id;
    }
    const colab2 = (
      await raw(
        "INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) SELECT 'colab2','colab2','colab2','x',perfil_id,setor_id,false FROM usuarios WHERE id=$1 RETURNING id",
        [ids.colaborador]
      )
    ).rows[0].id;
    const tiTech = (
      await raw(
        "INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) SELECT 'titech','titech','titech','x',perfil_id,setor_id,true FROM usuarios WHERE id=$1 RETURNING id",
        [ids.tecnico]
      )
    ).rows[0].id;

    const tiGroup = (
      await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id,gestor_id) VALUES('T.I.','ti',$1,$2) RETURNING id", [
        sector,
        tiTech,
      ])
    ).rows[0].id;
    const maintGroup = (
      await raw(
        "INSERT INTO equipes_atendimento(nome,slug,setor_id,gestor_id) VALUES('Manutenção','manutencao',$1,$2) RETURNING id",
        [sector, ids.tecnico]
      )
    ).rows[0].id;

    await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [ids.tecnico, maintGroup]);
    await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)', [tiTech, tiGroup]);

    const swCat = (
      await raw(
        "INSERT INTO categorias(nome,slug,setor_responsavel_id,grupo_atendimento_id,sla_horas) VALUES('Software','software',$1,$2,24) RETURNING id",
        [sector, tiGroup]
      )
    ).rows[0].id;
    const hwCat = (
      await raw(
        "INSERT INTO categorias(nome,slug,setor_responsavel_id,grupo_atendimento_id,sla_horas) VALUES('Hardware e Rede','hardware-rede',$1,$2,24) RETURNING id",
        [sector, tiGroup]
      )
    ).rows[0].id;
    const maintCat = (
      await raw(
        "INSERT INTO categorias(nome,slug,setor_responsavel_id,grupo_atendimento_id,sla_horas) VALUES('Manutenção','manutencao',$1,$2,24) RETURNING id",
        [sector, maintGroup]
      )
    ).rows[0].id;
    const inactiveCat = (
      await raw(
        "INSERT INTO categorias(nome,slug,setor_responsavel_id,grupo_atendimento_id,sla_horas,ativo) VALUES('Inativa','inativa',$1,$2,24,false) RETURNING id",
        [sector, tiGroup]
      )
    ).rows[0].id;

    await raw("INSERT INTO formularios(categoria_id,nome) VALUES($1,'Formulário de Manutenção')", [maintCat]);
    const swForm = (await raw("INSERT INTO formularios(categoria_id,nome) VALUES($1,'Formulário de Software') RETURNING id", [swCat])).rows[0].id;
    const swField = (await raw("INSERT INTO campos_formulario(formulario_id,nome_campo,rotulo,tipo_campo,obrigatorio) VALUES($1,'sistema_problema','Sistema','select',false) RETURNING id", [swForm])).rows[0].id;
    await raw("INSERT INTO opcoes_campo_formulario(campo_id,nome,ordem,ativo) VALUES($1,'Tasy',1,true)", [swField]);
    await db.exec(fs.readFileSync('server/src/database/manutencao-v1.sql', 'utf8'));

    const app = express();
    app.use(express.json());
    app.use('/api/tickets', require('../server/dist/modules/tickets/tickets.routes.js').default);
    server = app.listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    const base = 'http://127.0.0.1:' + server.address().port + '/api';

    const request = async (path, role = 'master', method = 'GET', body) => {
      const token = jwt.sign({ id: ids[role] || role }, env.JWT_SECRET);
      const r = await fetch(base + path, {
        method,
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const ct = r.headers.get('content-type') || '';
      const isBinary = /pdf/.test(ct);
      return {
        status: r.status,
        headers: r.headers,
        data: isBinary ? Buffer.from(await r.arrayBuffer()) : await r.json(),
      };
    };

    // Criar chamado Software (pertence ao grupo TI)
    let r = await request('/tickets', 'colaborador', 'POST', {
      categoria_id: swCat,
      setor_solicitante_id: sector,
      titulo: 'Tomada sem energia no computador',
      descricao: 'A tomada da parede não tem energia.',
      vnc_ou_ip: '10.1.1.5',
      respostas: { sistema_problema: 'Tasy' },
    });
    assert.equal(r.status, 201);
    const ticketId = r.data.ticket.id;

    // 1. Impressão por colaborador dono e bloqueio para outro colaborador
    r = await request(`/tickets/${ticketId}/pdf`, 'colaborador');
    assert.equal(r.status, 200);
    assert.equal(r.data.subarray(0, 4).toString(), '%PDF');
    assert.equal((await request(`/tickets/${ticketId}/pdf`, colab2)).status, 403);
    pass('Impressão por colaborador solicitante e bloqueio a terceiros');

    // 2. Impressão por técnico não-Master (TI)
    r = await request(`/tickets/${ticketId}/pdf`, tiTech);
    assert.equal(r.status, 200);
    assert.equal(r.data.subarray(0, 4).toString(), '%PDF');
    pass('Impressão por técnico não-Master de qualquer categoria');

    // Assumir o chamado na TI e inserir anexo + mensagem + nota interna
    assert.equal((await request(`/tickets/${ticketId}/assign`, tiTech, 'POST', {})).status, 200);
    await raw(
      "INSERT INTO mensagens_chamados(chamado_id,autor_id,conteudo,eh_nota_interna) VALUES($1,$2,'Mensagem pública preservada',false),($1,$2,'Nota interna restrita',true)",
      [ticketId, tiTech]
    );
    await raw(
      "INSERT INTO anexos(chamado_id,nome_original,nome_arquivo,caminho,mime_type,tamanho_bytes,enviado_por_id) VALUES($1,'foto.png','foto.png','uploads/foto.png','image/png',1234,$2)",
      [ticketId, ids.colaborador]
    );

    // 3. Transferência entre categorias do MESMO departamento (Software -> Hardware, ambos TI)
    r = await request(`/tickets/${ticketId}/reclassify`, tiTech, 'POST', {
      nova_categoria_id: hwCat,
      motivo: 'Problema físico no cabo de rede',
    });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.changedDepartment, false);
    assert.equal(r.data.ticket.tecnico_id, tiTech, 'Mantém técnico no mesmo departamento');
    assert.equal(r.data.ticket.status, 'em_atendimento', 'Mantém status no mesmo departamento');
    pass('Transferência entre categorias do mesmo departamento preserva técnico e status');

    // 4. Bloqueio por usuário sem permissão (colaborador ou técnico de outro grupo) e validações
    assert.equal(
      (await request(`/tickets/${ticketId}/reclassify`, 'colaborador', 'POST', { nova_categoria_id: maintCat, motivo: 'x', respostas: { area_manutencao: 'ELÉTRICA' } })).status,
      403
    );
    assert.equal(
      (await request(`/tickets/${ticketId}/reclassify`, 'tecnico', 'POST', { nova_categoria_id: maintCat, motivo: 'x', respostas: { area_manutencao: 'ELÉTRICA' } })).status,
      403
    );
    assert.equal(
      (await request(`/tickets/${ticketId}/reclassify`, tiTech, 'POST', { nova_categoria_id: hwCat, motivo: 'Mesma' })).status,
      400
    );
    assert.equal(
      (await request(`/tickets/${ticketId}/reclassify`, tiTech, 'POST', { nova_categoria_id: inactiveCat, motivo: 'Inativa' })).status,
      400
    );
    assert.equal(
      (await request(`/tickets/${ticketId}/reclassify`, tiTech, 'POST', { nova_categoria_id: maintCat, motivo: 'Sem área' })).status,
      400
    );
    pass('Bloqueios de permissão, categoria igual/inativa e área obrigatória');

    // 5. Transferência entre departamentos (Hardware/TI -> Manutenção)
    r = await request(`/tickets/${ticketId}/reclassify`, tiTech, 'POST', {
      nova_categoria_id: maintCat,
      motivo: 'Necessita reparo elétrico na tomada',
      respostas: { area_manutencao: 'ELÉTRICA' },
    });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.changedDepartment, true);
    assert.equal(r.data.ticket.grupo_atendimento_id, maintGroup);
    assert.equal(r.data.ticket.tecnico_id, null, 'Remove técnico ao mudar de departamento');
    assert.equal(r.data.ticket.status, 'aberto', 'Altera status para aberto no novo departamento');
    assert.equal(r.data.ticket.area_manutencao, 'ELÉTRICA');
    pass('Transferência para Manutenção limpa técnico, reseta status e roteia fila');

    // 6. Verificar remoção da fila da TI e entrada na fila da Manutenção + preservação de dados
    const tiQueue = await request('/tickets', tiTech);
    assert(!tiQueue.data.tickets.some((t) => t.id === ticketId), 'Saiu da fila da TI');
    const maintQueue = await request('/tickets', 'tecnico');
    assert(maintQueue.data.tickets.some((t) => t.id === ticketId), 'Entrou na fila da Manutenção');

    const detail = await request(`/tickets/${ticketId}`, 'tecnico');
    assert.equal(detail.data.ticket.anexos.length, 1);
    assert(detail.data.ticket.historico.some((h) => h.acao === 'reclassificacao'));
    assert.equal(detail.data.ticket.formulario_dados.sistema_problema, 'Tasy', 'Preserva campo anterior');
    assert.equal(detail.data.ticket.formulario_dados.area_manutencao, 'ELÉTRICA');
    const msgs = (await raw('SELECT * FROM mensagens_chamados WHERE chamado_id=$1', [ticketId])).rows;
    assert(msgs.some((m) => m.conteudo.includes('Seu chamado foi redirecionado') && !m.eh_nota_interna));
    assert(msgs.some((m) => m.conteudo === 'Nota interna restrita' && m.eh_nota_interna));
    pass('Preservação de mensagens, anexos, histórico, dados anteriores e notificação pública');

    // 7. Transferência de volta (Manutenção -> Hardware) + impressão em Manutenção e Hardware
    assert.equal((await request(`/tickets/${ticketId}/pdf`, 'tecnico')).status, 200);
    r = await request(`/tickets/${ticketId}/reclassify`, 'tecnico', 'POST', {
      nova_categoria_id: hwCat,
      motivo: 'Equipamento era nobreak da TI',
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.changedDepartment, true);
    assert.equal(r.data.ticket.grupo_atendimento_id, tiGroup);
    assert.equal((await request(`/tickets/${ticketId}/pdf`, tiTech)).status, 200);
    pass('Transferência Manutenção → Hardware e impressão multi-categoria');

    // 8. Categoria criada dinamicamente no banco funciona automaticamente
    const dynCat = (
      await raw(
        "INSERT INTO categorias(nome,slug,setor_responsavel_id,grupo_atendimento_id,sla_horas) VALUES('Telefonia','telefonia',$1,$2,24) RETURNING id",
        [sector, maintGroup]
      )
    ).rows[0].id;
    r = await request(`/tickets/${ticketId}/reclassify`, 'master', 'POST', {
      nova_categoria_id: dynCat,
      motivo: 'Categoria criada dinamicamente',
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.ticket.categoria_id, dynCat);
    pass('Categoria criada dinamicamente funciona na reclassificação');

    console.log('TOTAL:', count, 'cenários aprovados; banco isolado descartado.');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    if (server) await new Promise((r) => server.close(r));
    await db.close();
    await database.pool.end();
  }
})();
