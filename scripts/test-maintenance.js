// Testes isolados de Manutenção e impressão de OS em PostgreSQL WASM (nenhuma conexão com produção).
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

    const sector = (await raw("INSERT INTO setores(nome,sigla) VALUES('Bloco Cirúrgico','BC') RETURNING id")).rows[0].id;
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
    const tiTech = (
      await raw(
        "INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) SELECT 'titech','titech','titech','x',perfil_id,setor_id,true FROM usuarios WHERE id=$1 RETURNING id",
        [ids.tecnico]
      )
    ).rows[0].id;

    const tiGroup = (
      await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id,gestor_id) VALUES('TI','ti',$1,$2) RETURNING id", [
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
    const maintCat = (
      await raw(
        "INSERT INTO categorias(nome,slug,setor_responsavel_id,grupo_atendimento_id,sla_horas) VALUES('Manutenção','manutencao',$1,$2,24) RETURNING id",
        [sector, maintGroup]
      )
    ).rows[0].id;

    await raw("INSERT INTO formularios(categoria_id,nome) VALUES($1,'Formulário de Manutenção')", [maintCat]);
    await db.exec(fs.readFileSync('server/src/database/manutencao-v1.sql', 'utf8'));

    // Inserir chamado antigo de Manutenção sem área (simulando legado)
    const legacyTicket = (
      await raw(
        `INSERT INTO chamados(protocolo,categoria_id,setor_solicitante_id,setor_atendimento_id,solicitante_id,grupo_atendimento_id,titulo,descricao,status)
         VALUES('SC-202611-0001',$1,$2,$2,$3,$4,'Chamado antigo','Sem área definida','aberto') RETURNING id`,
        [maintCat, sector, ids.colaborador, maintGroup]
      )
    ).rows[0].id;

    const app = express();
    app.use(express.json());
    app.use('/api/tickets', require('../server/dist/modules/tickets/tickets.routes.js').default);
    app.use('/api/forms', require('../server/dist/modules/forms/forms.routes.js').default);
    app.use('/api/dashboard', require('../server/dist/modules/dashboard/dashboard.routes.js').default);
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

    // 1. Bloqueio sem área
    let r = await request('/tickets', 'colaborador', 'POST', {
      categoria_id: maintCat,
      setor_solicitante_id: sector,
      titulo: 'Lâmpada queimada',
      descricao: 'Corredor escuro',
      respostas: {},
    });
    assert.equal(r.status, 400);
    assert.equal(r.data.error, 'Por favor, selecione a área de manutenção.');
    pass('Bloqueio de abertura sem área selecionada');

    // 2. Abertura com área selecionada e encaminhamento para Manutenção
    r = await request('/tickets', 'colaborador', 'POST', {
      categoria_id: maintCat,
      setor_solicitante_id: sector,
      titulo: 'Tomada em curto',
      descricao: 'Descrição detalhada com quebra de linha\nLinha 2 da solicitação',
      respostas: { area_manutencao: 'ELÉTRICA' },
    });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    assert.equal(r.data.ticket.grupo_atendimento_id, maintGroup);
    assert.equal(r.data.ticket.area_manutencao, 'ELÉTRICA');
    const osId = r.data.ticket.id;
    const osProto = r.data.ticket.protocolo;
    pass('Abertura de OS de Manutenção com área selecionada e roteamento');

    // 3. Exibição nos detalhes e na fila + filtro por área
    r = await request('/tickets/' + osId, 'tecnico');
    assert.equal(r.status, 200);
    assert.equal(r.data.ticket.area_manutencao, 'ELÉTRICA');
    r = await request('/tickets?area_manutencao=EL%C3%89TRICA', 'tecnico');
    assert.equal(r.data.tickets.length, 1);
    assert.equal(r.data.tickets[0].id, osId);
    r = await request('/tickets?area_manutencao=nao_informado', 'tecnico');
    assert.equal(r.data.tickets.length, 1);
    assert.equal(r.data.tickets[0].id, legacyTicket);
    pass('Exibição e filtro por área na fila e preservação de chamados antigos');

    // 4. Master cadastra nova área, desativa e bloqueia exclusão se vinculada
    r = await request('/forms/options', 'master', 'POST', {
      categoria_slug: 'manutencao',
      nome_campo: 'area_manutencao',
      nome: 'PINTURA',
      ordem: 9,
      ativo: true,
    });
    assert.equal(r.status, 201);
    const pinturaId = r.data.option.id;
    await request('/tickets', 'colaborador', 'POST', {
      categoria_id: maintCat,
      setor_solicitante_id: sector,
      titulo: 'Pintar parede',
      descricao: 'Sala 3',
      respostas: { area_manutencao: 'PINTURA' },
    });
    r = await request('/forms/options/' + pinturaId, 'master', 'PUT', {
      nome: 'PINTURA',
      ordem: 9,
      ativo: false,
    });
    assert.equal(r.status, 200);
    assert.equal(
      (
        await request('/tickets', 'colaborador', 'POST', {
          categoria_id: maintCat,
          setor_solicitante_id: sector,
          titulo: 'Nova pintura',
          descricao: 'Sala 4',
          respostas: { area_manutencao: 'PINTURA' },
        })
      ).status,
      400
    );
    assert.equal((await request('/forms/options/' + pinturaId, 'master', 'DELETE')).status, 400);
    pass('Cadastro, desativação e proteção de vínculo histórico pelo Master');

    // 5. Indicadores de Manutenção
    r = await request('/dashboard/overview?grupo_id=' + maintGroup, 'tecnico');
    assert.equal(r.status, 200);
    assert(Array.isArray(r.data.manutencao_areas) && r.data.manutencao_areas.length >= 2);
    assert(r.data.manutencao_areas.some((a) => a.area === 'ELÉTRICA' && a.total === 1));
    assert(r.data.manutencao_areas.some((a) => a.area === 'Não informado' && a.total === 1));
    pass('Indicadores de Manutenção por área incluindo Não informado');

    // 6. Exportação PDF e controle de permissões
    r = await request('/tickets/' + osId + '/pdf', 'tecnico');
    assert.equal(r.status, 200);
    assert.equal(r.data.subarray(0, 4).toString(), '%PDF');
    assert((r.headers.get('content-disposition') || '').includes(`OS-${osProto}.pdf`));
    assert.equal((await request('/tickets/' + osId + '/pdf', 'colaborador')).status, 200);
    assert.equal((await request('/tickets/' + osId + '/pdf', tiTech)).status, 403);
    pass('Exportação de OS em PDF e controle de permissões');

    // 7. Outras categorias funcionam sem area_manutencao
    r = await request('/tickets', 'colaborador', 'POST', {
      categoria_id: swCat,
      setor_solicitante_id: sector,
      titulo: 'Erro no sistema',
      descricao: 'Detalhes',
      vnc_ou_ip: '10.0.0.10',
    });
    assert.equal(r.status, 201);
    assert.equal((await request('/tickets/' + r.data.ticket.id + '/pdf', 'master')).status, 200);
    pass('Demais categorias preservadas sem obrigatoriedade de área');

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
