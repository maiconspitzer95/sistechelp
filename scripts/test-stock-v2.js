// Integration tests run against an isolated PostgreSQL WASM instance. No production connection is used.
const assert=require('node:assert/strict');const fs=require('fs');const {PGlite}=require('../server/node_modules/@electric-sql/pglite');const express=require('express');const jwt=require('../server/node_modules/jsonwebtoken');
const database=require('../server/dist/config/database.js');const {env}=require('../server/dist/config/env.js');
(async()=>{const db=new PGlite();let tail=Promise.resolve();async function acquire(){let release;const next=new Promise(r=>release=r);const old=tail;tail=old.then(()=>next);await old;return release;}
const raw=async(sql,params)=>{const r=params?await db.query(sql,params):(await db.exec(sql)).at(-1)||{rows:[]};return {rows:r.rows,rowCount:/^\s*SELECT/i.test(sql)?r.rows.length:(r.affectedRows??r.rows.length)};};
database.pool.connect=async()=>{const release=await acquire();return {query:raw,release};};database.query=async(sql,params)=>{const release=await acquire();try{return await raw(sql,params)}finally{release()}};database.pool.query=database.query;
// Nested authorization reads must use the current transaction connection. Test adapter supports reads during transactions.
let inTransaction=false;database.pool.connect=async()=>{const release=await acquire();return {query:async(sql,params)=>{if(sql==='BEGIN')inTransaction=true;try{return await raw(sql,params)}finally{if(sql==='COMMIT'||sql==='ROLLBACK')inTransaction=false;}},release};};
database.query=async(sql,params)=>{if(inTransaction && /^\s*SELECT/i.test(sql))return raw(sql,params);const release=await acquire();try{return await raw(sql,params)}finally{release()}};database.pool.query=database.query;
let server;let count=0;const pass=s=>{count++;console.log('PASS',s)};
try{
 await require('../server/dist/database/migrate.js').runMigrations();
 const sector=(await raw("INSERT INTO setores(nome,sigla) VALUES('Teste','TEST') RETURNING id")).rows[0].id;
 const ids={};for(const role of ['master','tecnico','colaborador']){const profile=(await raw('INSERT INTO perfis(codigo,nome) VALUES($1,$1) RETURNING id',[role])).rows[0].id;ids[role]=(await raw('INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) VALUES($1,$1,$1,$1,$2,$3,$4) RETURNING id',[role,profile,sector,role!=='colaborador'])).rows[0].id;}
 const tech2=(await raw("INSERT INTO usuarios(nome,re,login,senha_hash,perfil_id,setor_id,pode_atender) SELECT 'tech2','tech2','tech2','x',perfil_id,setor_id,true FROM usuarios WHERE id=$1 RETURNING id",[ids.tecnico])).rows[0].id;
 const group=(await raw("INSERT INTO equipes_atendimento(nome,slug,setor_id,gestor_id) VALUES('TI','ti',$1,$2) RETURNING id",[sector,ids.tecnico])).rows[0].id;
 for(const user of [ids.tecnico,tech2])await raw('INSERT INTO usuarios_equipes(usuario_id,equipe_id) VALUES($1,$2)',[user,group]);
 await db.exec(fs.readFileSync('server/src/database/estoque.sql','utf8'));
 await db.exec(fs.readFileSync('server/src/database/estoque-v2.sql','utf8'));
 await db.exec(fs.readFileSync('server/src/database/estoque-v3.sql','utf8'));
 const app=express();app.use(express.json());app.use('/api/stock',require('../server/dist/modules/stock/stock.routes.js').default);app.use('/api/tickets',require('../server/dist/modules/tickets/tickets.routes.js').default);server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port+'/api';
 const request=async(path,role='master',method='GET',body)=>{const token=jwt.sign({id:ids[role]||role},env.JWT_SECRET);const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const binary=/pdf|spreadsheetml/.test(r.headers.get('content-type')||'');return {status:r.status,data:binary?Buffer.from(await r.arrayBuffer()):await r.json()};};

 const make=async(codigo,unidade,inicial,aceita_pedido=true)=>{const r=await request('/stock/materials','tecnico','POST',{codigo,nome:codigo,unidade,inicial,aceita_pedido,nota_fiscal:inicial?'0000123':''});assert.equal(r.status,201,JSON.stringify(r.data));return r.data.material.id;};
 const mouse=await make('Mouse', 'UN',2);const cable=await make('Cabo','M',20);const box=await make('Caixa','CX',5);pass('Cadastro UN, M e CX com NF inicial');
 const balance=async id=>Number((await request('/stock/materials')).data.materials.find(m=>m.id===id).saldo);
 const direct=async(items,op=require('crypto').randomUUID(),role='tecnico')=>request('/stock/direct-dispenses',role,'POST',{operacao_id:op,setor_id:sector,items});
 const op=require('crypto').randomUUID();let r=await direct([{material_id:mouse,quantidade:1}],op);assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(await balance(mouse),1);pass('Mouse 2 UN menos 1 UN = 1 UN');
 assert.equal((await direct([{material_id:cable,quantidade:10}])).status,200);assert.equal(await balance(cable),10);assert.equal((await direct([{material_id:cable,quantidade:2.5}])).status,200);assert.equal(await balance(cable),7.5);pass('Cabo 20 M → 10 M → 7,5 M');
 const nf='0'.repeat(10)+'123456789012345678901234567890123456';assert.equal((await request('/stock/entries','tecnico','POST',{data:'2026-12-02',nota_fiscal:nf,items:[{material_id:cable,quantidade:0.5}]})).status,200);assert.equal((await request('/stock/entries','tecnico','POST',{data:'2026-12-02',items:[{material_id:mouse,quantidade:1}]})).status,200);r=await request('/stock/movements?invoice='+nf);assert.equal(r.data.movements[0].nota_fiscal,nf);pass('Entrada com NF textual e sem NF; pesquisa preserva zeros');
 assert.equal((await direct([{material_id:mouse,quantidade:1}],op)).status,200);assert.equal(await balance(mouse),2);assert.equal((await direct([{material_id:mouse,quantidade:2}],op)).status,409);pass('Reenvio idempotente e rejeição de payload diferente');
 assert.equal((await direct([{material_id:mouse,quantidade:0.5}])).status,400);assert.equal((await direct([{material_id:box,quantidade:0.5}])).status,400);assert.equal((await direct([{material_id:cable,quantidade:0.0001}])).status,400);pass('Inteiros UN/CX e precisão máxima de metros');
 assert.equal((await direct([{material_id:mouse,quantidade:1},{material_id:cable,quantidade:999}])).status,400);assert.equal(await balance(mouse),2);assert.equal((await direct([{material_id:mouse,quantidade:1},{material_id:cable,quantidade:0.5}])).status,200);pass('Dispensa múltipla atômica e rollback integral');
 r=await request('/stock/movements');const original=r.data.movements.find(m=>m.material_id===cable&&m.tipo==='dispensa_direta'&&m.quantidade===-2.5);assert.equal((await request('/stock/movements/'+original.id+'/reverse','tecnico','POST',{quantidade:1.25,tipo:'devolucao',observacao:'Devolução parcial'})).status,200);assert.equal(await balance(cable),8.75);assert.equal((await request('/stock/movements/'+original.id+'/reverse','tecnico','POST',{quantidade:2,tipo:'devolucao',observacao:'Excesso'})).status,400);pass('Devolução parcial decimal e limite acumulado');
 r=await request('/stock/reports');assert.equal(r.data.byUnit.find(u=>u.unidade==='M').saldo,8.75);assert(r.data.bySector.some(v=>v.unidade==='M'));assert(r.data.bySector.some(v=>v.unidade==='UN'));assert.equal(r.data.indicators.unidades,undefined);pass('Consumo por setor e totais separados por unidade');
 const order=(await request('/stock/orders','colaborador','POST',{setor_id:sector,items:[{material_id:cable,quantidade:1.25}]})).data.ticket;await request('/tickets/'+order.id+'/assign','tecnico','POST',{});assert.equal((await request('/tickets/'+order.id+'/complete','tecnico','POST',{items:[{material_id:cable,quantidade:1.25}]})).status,200);assert.equal(await balance(cable),7.5);pass('Pedido por OS continua com baixa decimal');
 assert.equal((await direct([{material_id:cable,quantidade:1}],undefined,'colaborador')).status,403);assert.equal((await request('/stock/direct-dispenses','tecnico','POST',{operacao_id:require('crypto').randomUUID(),items:[{material_id:cable,quantidade:1}]})).status,400);pass('Permissões e setor obrigatório');
 assert.equal((await request('/stock/materials/'+mouse,'tecnico','PUT',{codigo:'Mouse',nome:'Mouse',unidade:'M',minimo:0,ativo:true})).status,400);assert.equal((await request('/stock/materials/'+mouse+'/correct-unit','master','POST',{unidade:'M',justificativa:'Correção do legado',confirmacao:'CORRIGIR'})).status,200);assert.equal((await request('/stock/materials')).data.materials.find(m=>m.id===mouse).unidade,'M');assert((await request('/stock/movements')).data.movements.some(m=>m.material_id===mouse&&m.unidade==='UN'));pass('Correção controlada preserva histórico');
 await request('/stock/materials/'+box,'tecnico','PUT',{codigo:'Caixa',nome:'Caixa',unidade:'CX',minimo:0,ativo:false});assert.equal((await direct([{material_id:box,quantidade:1}])).status,400);pass('Material inativo bloqueado');
 for(const format of ['pdf','xlsx']){r=await request('/stock/export/'+format+'?report=entradas');assert.equal(r.status,200);assert.equal(r.data.subarray(0,format==='pdf'?4:2).toString(),format==='pdf'?'%PDF':'PK');if(format==='xlsx'){const Excel=require('../server/node_modules/exceljs');const wb=new Excel.Workbook();await wb.xlsx.load(r.data);let found=false;wb.eachSheet(sh=>sh.eachRow(row=>row.eachCell(cell=>{if(cell.value===nf)found=true;})));assert(found);}}pass('PDF e Excel com NF preservada como texto');

 // Testes v3: aceita_pedido, sem estoque, soma de itens e preservação de pedidos antigos
 const internalRes=await request('/stock/materials','tecnico','POST',{codigo:'CONECTOR',nome:'Conector RJ45',unidade:'UN',inicial:50});
 assert.equal(internalRes.status,201);
 assert.equal(internalRes.data.material.aceita_pedido,false,'Novo material deve iniciar com aceita_pedido=false');
 const internalId=internalRes.data.material.id;
 const zeroId=await make('TONER','UN',0,true);
 r=await request('/stock/catalog','colaborador');
 assert(!r.data.materials.some(m=>m.id===internalId),'Material uso interno não aparece no catálogo');
 const zeroItem=r.data.materials.find(m=>m.id===zeroId);
 assert(zeroItem&&zeroItem.disponivel===false,'Material sem estoque aparece como indisponível');
 const firstAvailIdx=r.data.materials.findIndex(m=>m.disponivel===true);
 const zeroIdx=r.data.materials.findIndex(m=>m.id===zeroId);
 assert(firstAvailIdx>=0&&zeroIdx>firstAvailIdx,'Disponíveis vêm antes de sem estoque');
 assert.equal((await request('/stock/orders','colaborador','POST',{setor_id:sector,items:[{material_id:internalId,quantidade:1}]})).status,400,'Bloqueia pedido de material uso interno');
 assert.equal((await request('/stock/orders','colaborador','POST',{setor_id:sector,items:[{material_id:zeroId,quantidade:1}]})).status,400,'Bloqueia pedido de material sem estoque');
 assert.equal((await request('/stock/orders','colaborador','POST',{setor_id:sector,items:[{material_id:mouse,quantidade:2},{material_id:mouse,quantidade:1}]})).status,400,'Bloqueia soma de quantidades acima do saldo');
 assert.equal((await direct([{material_id:internalId,quantidade:5}])).status,200,'Uso interno permite dispensa direta');
 const oldOrder=(await request('/stock/orders','colaborador','POST',{setor_id:sector,items:[{material_id:cable,quantidade:1}]})).data.ticket;
 await request('/stock/materials/'+cable,'tecnico','PUT',{codigo:'Cabo',nome:'Cabo',unidade:'M',minimo:0,ativo:true,aceita_pedido:false});
 await request('/tickets/'+oldOrder.id+'/assign','tecnico','POST',{});
 assert.equal((await request('/tickets/'+oldOrder.id+'/complete','tecnico','POST',{items:[{material_id:cable,quantidade:1}]})).status,200,'Pedido antigo conclui mesmo após material virar uso interno');
 await request('/stock/entries','tecnico','POST',{data:'2026-12-02',items:[{material_id:zeroId,quantidade:3}]});
 r=await request('/stock/catalog','colaborador');
 assert.equal(r.data.materials.find(m=>m.id===zeroId).disponivel,true,'Entrada positiva reabilita material no catálogo');
 pass('Aceita pedido, sem estoque, validações e preservação de pedidos antigos');

 console.log('TOTAL:',count,'cenários aprovados; banco isolado descartado.');
}catch(e){console.error(e);process.exitCode=1;}finally{if(server)await new Promise(r=>server.close(r));await db.close();await database.pool.end();}})();
