import { Router } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { PERMISSOES_CONFIG, fail, wrap, tx, id, optId, text, oneOf, requireInstalled, getPerms } from './dev.common.js';
import { importNovoSoftwareTickets } from './dev.import.js';

const router = Router();

/** Configurações do módulo: Master ou quem recebeu a permissão "configurar". */
async function configurator(req: AuthRequest) {
  await requireInstalled();
  if (req.user!.perfil_codigo === 'master') return;
  const p = await getPerms(req.user!.id);
  if (!p.configurar) fail('Somente o Master ou usuários autorizados podem configurar o módulo de Desenvolvimento', 403);
}
async function audit(c: any, userId: string, acao: string, antes: any, depois: any) {
  await c.query("INSERT INTO auditoria(usuario_id, acao, entidade, dados_anteriores, dados_novos) VALUES ($1,$2,'dev_configuracao',$3,$4)",
    [userId, acao, antes == null ? null : JSON.stringify(antes), depois == null ? null : JSON.stringify(depois)]);
}

router.get('/config', wrap(async (req, res) => {
  await configurator(req);
  const [grants, profiles, sectors, groups, team, options, matrix, notif] = await Promise.all([
    query('SELECT id, permissao, usuario_id, perfil_id, setor_id, grupo_id FROM dev_permissoes'),
    query('SELECT id, codigo, nome FROM perfis ORDER BY nome'),
    query('SELECT id, nome FROM setores WHERE ativo ORDER BY nome'),
    query('SELECT id, nome FROM equipes_atendimento WHERE ativo ORDER BY nome'),
    query('SELECT d.*, u.nome, s.nome AS setor FROM dev_equipe d JOIN usuarios u ON u.id=d.usuario_id LEFT JOIN setores s ON s.id=u.setor_id ORDER BY d.ativo DESC, u.nome'),
    query('SELECT o.*, (SELECT count(*) FROM dev_projetos p WHERE (o.grupo=\'origem\' AND p.origem=o.codigo) OR (o.grupo=\'tipo_projeto\' AND p.tipo=o.codigo) OR (o.grupo=\'complexidade\' AND p.complexidade=o.codigo))::int + (SELECT count(*) FROM dev_horas h WHERE o.grupo=\'tipo_atividade\' AND h.tipo_atividade=o.codigo)::int AS usos FROM dev_opcoes o ORDER BY grupo, ordem, nome'),
    query("SELECT valor FROM configuracoes WHERE chave='dev_prioridade_matriz'"),
    query("SELECT valor FROM configuracoes WHERE chave='dev_notificacoes'"),
  ]);
  const grantUsers = (await query('SELECT DISTINCT u.id, u.nome FROM dev_permissoes p JOIN usuarios u ON u.id=p.usuario_id ORDER BY u.nome')).rows;
  res.json({
    permissions: PERMISSOES_CONFIG, grants: grants.rows, profiles: profiles.rows, sectors: sectors.rows, groups: groups.rows, grantUsers,
    team: team.rows, options: options.rows, matrix: matrix.rows[0]?.valor, notifications: notif.rows[0]?.valor,
  });
}));

router.put('/config/permissions', wrap(async (req, res) => {
  await configurator(req);
  const list = req.body?.grants;
  if (!Array.isArray(list) || list.length > 10000) fail('Permissões inválidas');
  const grants = list.map((g: any) => {
    const permissao = oneOf(g.permissao, PERMISSOES_CONFIG, 'Permissão');
    const keys = ['usuario_id', 'perfil_id', 'setor_id', 'grupo_id'].filter((k) => g[k]);
    if (keys.length !== 1) fail('Cada permissão deve indicar exatamente um usuário, perfil, setor ou grupo');
    return { permissao, key: keys[0], value: id(g[keys[0]]) };
  });
  await tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext('dev_permissions'))");
    const before = (await c.query('SELECT permissao, usuario_id, perfil_id, setor_id, grupo_id FROM dev_permissoes')).rows;
    await c.query('DELETE FROM dev_permissoes');
    for (const g of grants) await c.query(`INSERT INTO dev_permissoes(permissao, ${g.key}) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [g.permissao, g.value]);
    await audit(c, req.user!.id, 'dev_permissoes_alteradas', before, grants);
  });
  res.json({ ok: true });
}));

router.put('/config/team', wrap(async (req, res) => {
  await configurator(req);
  const b = req.body || {};
  const usuario = id(b.usuario_id, 'Usuário');
  await tx(async (c) => {
    if (!(await c.query('SELECT 1 FROM usuarios WHERE id=$1', [usuario])).rowCount) fail('Usuário inválido');
    const before = (await c.query('SELECT * FROM dev_equipe WHERE usuario_id=$1', [usuario])).rows[0];
    await c.query(`INSERT INTO dev_equipe(usuario_id, funcao, ativo) VALUES ($1,$2,$3)
      ON CONFLICT (usuario_id) DO UPDATE SET funcao=EXCLUDED.funcao, ativo=EXCLUDED.ativo, updated_at=now()`, [usuario, text(b.funcao, { max: 100 }), b.ativo !== false]);
    await audit(c, req.user!.id, 'dev_equipe_alterada', before, { usuario_id: usuario, funcao: b.funcao, ativo: b.ativo !== false });
  });
  res.json({ ok: true });
}));

const GRUPOS = ['tipo_projeto', 'origem', 'complexidade', 'tipo_atividade'] as const;
router.post('/config/options', wrap(async (req, res) => {
  await configurator(req);
  const b = req.body || {};
  const grupo = oneOf(b.grupo, GRUPOS, 'Grupo');
  const nome = text(b.nome, { required: true, max: 120, label: 'Nome' })!;
  const codigo = (text(b.codigo, { max: 40 }) || nome).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  if (codigo.length < 2) fail('Código inválido');
  await tx(async (c) => {
    const ordem = (await c.query('SELECT COALESCE(max(ordem),0)+1 AS o FROM dev_opcoes WHERE grupo=$1', [grupo])).rows[0].o;
    await c.query('INSERT INTO dev_opcoes(grupo, codigo, nome, ordem) VALUES ($1,$2,$3,$4)', [grupo, codigo, nome, ordem]);
    await audit(c, req.user!.id, 'dev_opcao_criada', null, { grupo, codigo, nome });
  });
  res.status(201).json({ ok: true });
}));

// Opções nunca são excluídas fisicamente: apenas renomeadas, reordenadas ou desativadas
router.put('/config/options/:oid', wrap(async (req, res) => {
  await configurator(req);
  const b = req.body || {};
  await tx(async (c) => {
    const old = (await c.query('SELECT * FROM dev_opcoes WHERE id=$1 FOR UPDATE', [id(req.params.oid)])).rows[0];
    if (!old) fail('Opção não encontrada', 404);
    const ordem = b.ordem === undefined ? old.ordem : Number(b.ordem);
    if (!Number.isInteger(ordem)) fail('Ordem inválida');
    await c.query('UPDATE dev_opcoes SET nome=$2, ativo=$3, ordem=$4 WHERE id=$1', [old.id, text(b.nome, { required: true, max: 120, label: 'Nome' }), b.ativo !== false, ordem]);
    await audit(c, req.user!.id, 'dev_opcao_alterada', old, b);
  });
  res.json({ ok: true });
}));

router.put('/config/matrix', wrap(async (req, res) => {
  await configurator(req);
  const b = req.body || {};
  if (!Array.isArray(b.criterios) || !b.criterios.length || b.criterios.length > 20) fail('Informe os critérios da matriz');
  const seen = new Set<string>();
  const criterios = b.criterios.map((cr: any) => {
    const nome = text(cr.nome, { required: true, max: 80, label: 'Nome do critério' })!;
    const codigo = (text(cr.codigo, { max: 40 }) || nome).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (seen.has(codigo)) fail(`Critério duplicado: ${nome}`);
    seen.add(codigo);
    const peso = Number(cr.peso);
    if (!Number.isFinite(peso) || peso < 0 || peso > 100) fail(`Peso inválido para ${nome}`);
    return { codigo, nome, peso: Math.round(peso * 100) / 100, ativo: cr.ativo !== false };
  });
  const soma = Math.round(criterios.filter((c: any) => c.ativo).reduce((n: number, c: any) => n + c.peso, 0) * 100) / 100;
  if (soma !== 100) fail(`A soma dos pesos dos critérios ativos deve ser 100% (atual: ${soma}%)`);
  const f = b.faixas || {};
  const faixas = { media: Number(f.media), alta: Number(f.alta), critica: Number(f.critica) };
  if (![faixas.media, faixas.alta, faixas.critica].every((n) => Number.isFinite(n) && n > 0 && n <= 100) || !(faixas.media < faixas.alta && faixas.alta < faixas.critica)) {
    fail('Faixas inválidas: informe limites crescentes entre 0 e 100 (Média < Alta < Crítica)');
  }
  await tx(async (c) => {
    const before = (await c.query("SELECT valor FROM configuracoes WHERE chave='dev_prioridade_matriz' FOR UPDATE")).rows[0]?.valor;
    await c.query(`INSERT INTO configuracoes(chave, valor, descricao) VALUES ('dev_prioridade_matriz', $1, 'Matriz de priorização do módulo de Desenvolvimento')
      ON CONFLICT (chave) DO UPDATE SET valor=EXCLUDED.valor, updated_at=now()`, [JSON.stringify({ criterios, faixas })]);
    await audit(c, req.user!.id, 'dev_matriz_alterada', before, { criterios, faixas });
  });
  res.json({ ok: true });
}));

router.put('/config/notifications', wrap(async (req, res) => {
  await configurator(req);
  const b = req.body || {};
  const keys = ['nova_solicitacao', 'atribuicao', 'transferencia', 'nova_tarefa', 'etapa', 'aprovacao', 'reuniao', 'mensagem', 'prazo', 'entrega'];
  const valor: Record<string, any> = {};
  for (const k of keys) valor[k] = b[k] !== false;
  const dias = Number(b.dias_prazo_proximo ?? 3);
  if (!Number.isInteger(dias) || dias < 0 || dias > 60) fail('Dias de antecedência inválidos (0 a 60)');
  valor.dias_prazo_proximo = dias;
  await tx(async (c) => {
    const before = (await c.query("SELECT valor FROM configuracoes WHERE chave='dev_notificacoes'")).rows[0]?.valor;
    await c.query(`INSERT INTO configuracoes(chave, valor, descricao) VALUES ('dev_notificacoes', $1, 'Notificações do módulo de Desenvolvimento')
      ON CONFLICT (chave) DO UPDATE SET valor=EXCLUDED.valor, updated_at=now()`, [JSON.stringify(valor)]);
    await audit(c, req.user!.id, 'dev_notificacoes_alteradas', before, valor);
  });
  res.json({ ok: true });
}));

/** Reexecuta com segurança a integração dos chamados "Novo Software" (idempotente). */
router.post('/config/import-tickets', wrap(async (req, res) => {
  await configurator(req);
  const result = await importNovoSoftwareTickets(req.user!.id);
  res.json(result);
}));

export default router;
