import path from 'path';
import { Router } from 'express';
import { query } from '../../config/database.js';
import { fail, wrap, tx, id, optId, text, date, oneOf, ids, requirePerm, seesAll } from './dev.common.js';
import { devUpload, bodyData, cleanupFiles } from './dev.uploads.js';
import { assertActiveUser, projectFilters, PROJECT_SELECT } from './dev.projects.js';

const router = Router();
const SITUACOES = ['em_planejamento', 'em_desenvolvimento', 'em_homologacao', 'em_producao', 'em_manutencao', 'descontinuado'] as const;

/** Bloqueia credenciais embutidas em URLs (ex.: https://usuario:token@servidor). */
function safeUrl(v: unknown, label: string): string | null {
  const t = text(v, { max: 500, label });
  if (!t) return null;
  if (/:\/\/[^/@\s]+@/.test(t) || /(password|senha|token|secret)=/i.test(t)) fail(`${label}: não informe usuário, senha ou token no endereço. Credenciais devem ficar fora do SIC.`);
  return t;
}

router.get('/systems', wrap(async (req, res) => {
  await requirePerm(req);
  const rows = (await query(`SELECT s.*, u.nome AS responsavel_nome,
      (SELECT string_agg(st.nome, ', ' ORDER BY st.nome) FROM dev_sistema_setores ss JOIN setores st ON st.id=ss.setor_id WHERE ss.sistema_id=s.id) AS setores_nomes,
      (SELECT count(*) FROM dev_projetos p WHERE p.sistema_id=s.id)::int AS projetos,
      (SELECT count(*) FROM dev_projetos p WHERE p.sistema_id=s.id AND p.etapa<>'entregue' AND p.situacao NOT IN ('reprovado','cancelado'))::int AS em_andamento
    FROM dev_sistemas s LEFT JOIN usuarios u ON u.id=s.responsavel_id ORDER BY s.nome`)).rows;
  res.json({ systems: rows });
}));

router.get('/systems/:id', wrap(async (req, res) => {
  const perms = await requirePerm(req);
  const s = (await query(`SELECT s.*, u.nome AS responsavel_nome FROM dev_sistemas s LEFT JOIN usuarios u ON u.id=s.responsavel_id WHERE s.id=$1`, [id(req.params.id, 'Sistema')])).rows[0];
  if (!s) fail('Sistema não encontrado', 404);
  const setores = (await query('SELECT st.id, st.nome FROM dev_sistema_setores ss JOIN setores st ON st.id=ss.setor_id WHERE ss.sistema_id=$1 ORDER BY st.nome', [s.id])).rows;
  const participantes = (await query('SELECT u.id, u.nome FROM dev_sistema_participantes sp JOIN usuarios u ON u.id=sp.usuario_id WHERE sp.sistema_id=$1 ORDER BY u.nome', [s.id])).rows;
  // Projetos respeitam a visibilidade do usuário
  const f = projectFilters({ sistema: s.id }, req.user!.id, perms);
  const projects = (await query(`${PROJECT_SELECT} ${f.where} ORDER BY p.created_at DESC`, f.params)).rows;
  const versions = (await query(`SELECT v.*, u.nome AS usuario_nome, p.protocolo FROM dev_sistema_versoes v LEFT JOIN usuarios u ON u.id=v.usuario_id LEFT JOIN dev_projetos p ON p.id=v.projeto_id WHERE v.sistema_id=$1 ORDER BY v.data DESC, v.created_at DESC`, [s.id])).rows;
  const visibleIds = projects.map((p: any) => p.id);
  const deliveries = visibleIds.length ? (await query(`SELECT d.*, p.protocolo, p.titulo AS projeto_titulo, u.nome AS responsavel_nome FROM dev_entregas d JOIN dev_projetos p ON p.id=d.projeto_id
      LEFT JOIN usuarios u ON u.id=d.responsavel_id WHERE d.projeto_id = ANY($1::uuid[]) ORDER BY d.data DESC`, [visibleIds])).rows : [];
  const attachments = (await query(`SELECT x.id, x.nome_original, x.descricao, x.categoria, x.created_at, u.nome AS enviado_por_nome FROM dev_anexos x LEFT JOIN usuarios u ON u.id=x.enviado_por_id
      WHERE x.sistema_id=$1 AND x.ativo ORDER BY x.created_at DESC`, [s.id])).rows;
  res.json({ system: s, setores, participantes, projects, versions, deliveries, attachments, canManage: perms.catalogo, seesAll: seesAll(perms) });
}));

async function saveSystem(c: any, b: any, userId: string, existing?: any) {
  const f = {
    nome: text(b.nome, { required: true, max: 150, label: 'Nome' }), sigla: text(b.sigla, { max: 30 }), descricao: text(b.descricao), finalidade: text(b.finalidade),
    responsavel_id: optId(b.responsavel_id, 'Responsável técnico'), endereco_acesso: safeUrl(b.endereco_acesso, 'Endereço de acesso'),
    repositorio_git: safeUrl(b.repositorio_git, 'Repositório Git'), tecnologias: text(b.tecnologias, { max: 1000 }), versao_atual: text(b.versao_atual, { max: 50 }),
    data_implantacao: date(b.data_implantacao, 'Data de implantação'), documentacao: text(b.documentacao),
    situacao: oneOf(b.situacao, SITUACOES, 'Situação', 'em_planejamento'),
  };
  if (f.responsavel_id) await assertActiveUser(c, f.responsavel_id, 'Responsável técnico');
  let s: any;
  if (existing) {
    if (b.versao !== undefined && Number(b.versao) !== Number(existing.versao)) fail('O sistema foi alterado por outro usuário. Recarregue a página.', 409);
    s = (await c.query(`UPDATE dev_sistemas SET nome=$2, sigla=$3, descricao=$4, finalidade=$5, responsavel_id=$6, endereco_acesso=$7, repositorio_git=$8, tecnologias=$9,
      versao_atual=$10, data_implantacao=$11, documentacao=$12, situacao=$13, versao=versao+1, updated_at=now() WHERE id=$1 RETURNING *`,
      [existing.id, f.nome, f.sigla, f.descricao, f.finalidade, f.responsavel_id, f.endereco_acesso, f.repositorio_git, f.tecnologias, f.versao_atual, f.data_implantacao, f.documentacao, f.situacao])).rows[0];
    if (f.versao_atual && f.versao_atual !== existing.versao_atual) {
      await c.query('INSERT INTO dev_sistema_versoes(sistema_id, versao, data, descricao, usuario_id) VALUES ($1,$2,CURRENT_DATE,$3,$4)', [s.id, f.versao_atual, text(b.descricao_versao) || 'Versão atual atualizada no catálogo', userId]);
    }
  } else {
    s = (await c.query(`INSERT INTO dev_sistemas(nome, sigla, descricao, finalidade, responsavel_id, endereco_acesso, repositorio_git, tecnologias, versao_atual, data_implantacao, documentacao, situacao, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [f.nome, f.sigla, f.descricao, f.finalidade, f.responsavel_id, f.endereco_acesso, f.repositorio_git, f.tecnologias, f.versao_atual, f.data_implantacao, f.documentacao, f.situacao, userId])).rows[0];
    if (f.versao_atual) await c.query('INSERT INTO dev_sistema_versoes(sistema_id, versao, data, descricao, usuario_id) VALUES ($1,$2,COALESCE($3::date, CURRENT_DATE),$4,$5)', [s.id, f.versao_atual, f.data_implantacao, 'Versão informada no cadastro do sistema', userId]);
  }
  if (Array.isArray(b.setores)) {
    const want = ids(b.setores, 'Setores usuários');
    await c.query('DELETE FROM dev_sistema_setores WHERE sistema_id=$1', [s.id]);
    for (const x of want) await c.query('INSERT INTO dev_sistema_setores(sistema_id, setor_id) VALUES ($1,$2)', [s.id, x]);
  }
  if (Array.isArray(b.participantes)) {
    const want = ids(b.participantes, 'Participantes');
    await c.query('DELETE FROM dev_sistema_participantes WHERE sistema_id=$1', [s.id]);
    for (const x of want) { await assertActiveUser(c, x, 'Participante'); await c.query('INSERT INTO dev_sistema_participantes(sistema_id, usuario_id) VALUES ($1,$2)', [s.id, x]); }
  }
  await c.query(`INSERT INTO auditoria(usuario_id, acao, entidade, entidade_id, dados_anteriores, dados_novos) VALUES ($1,$2,'dev_sistemas',$3,$4,$5)`,
    [userId, existing ? 'dev_sistema_editado' : 'dev_sistema_criado', s.id, existing ? JSON.stringify(existing) : null, JSON.stringify(s)]);
  return s;
}

async function storeSystemFiles(c: any, files: Express.Multer.File[], sistemaId: string, userId: string, descricao: string | null, categoria: string) {
  const out: string[] = [];
  for (const f of files) {
    out.push((await c.query(`INSERT INTO dev_anexos(sistema_id, entidade, entidade_id, categoria, descricao, nome_original, caminho, mime_type, tamanho_bytes, interno, enviado_por_id)
      VALUES ($1,'sistema',$1,$2,$3,$4,$5,$6,$7,true,$8) RETURNING id`, [sistemaId, categoria, descricao, f.originalname.slice(0, 255), path.relative(process.cwd(), f.path), f.mimetype, f.size, userId])).rows[0].id);
  }
  return out;
}

router.post('/systems', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    await requirePerm(req, 'catalogo');
    const b = bodyData(req);
    const s = await tx(async (c) => {
      const s = await saveSystem(c, b, req.user!.id);
      const stored = await storeSystemFiles(c, files, s.id, req.user!.id, null, b.anexo_icone ? 'imagens' : 'documentos');
      if (b.anexo_icone && stored[0]) await c.query('UPDATE dev_sistemas SET icone_anexo_id=$2 WHERE id=$1', [s.id, stored[0]]);
      return s;
    });
    res.status(201).json({ system: s });
  } catch (e) { cleanupFiles(files); throw e; }
}));

router.put('/systems/:id', wrap(async (req, res) => {
  await requirePerm(req, 'catalogo');
  const s = await tx(async (c) => {
    const old = (await c.query('SELECT * FROM dev_sistemas WHERE id=$1 FOR UPDATE', [id(req.params.id, 'Sistema')])).rows[0];
    if (!old) fail('Sistema não encontrado', 404);
    return saveSystem(c, req.body || {}, req.user!.id, old);
  });
  res.json({ system: s });
}));

router.post('/systems/:id/attachments', devUpload, wrap(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  try {
    await requirePerm(req, 'catalogo');
    if (!files.length) fail('Selecione ao menos um arquivo');
    const b = bodyData(req);
    await tx(async (c) => {
      const s = (await c.query('SELECT id FROM dev_sistemas WHERE id=$1', [id(req.params.id, 'Sistema')])).rows[0];
      if (!s) fail('Sistema não encontrado', 404);
      const stored = await storeSystemFiles(c, files, s.id, req.user!.id, text(b.descricao, { max: 1000 }), b.icone ? 'imagens' : 'documentos');
      if (b.icone && stored[0]) {
        if (!/^image\//.test(files[0].mimetype)) fail('O ícone deve ser uma imagem');
        await c.query('UPDATE dev_sistemas SET icone_anexo_id=$2, updated_at=now() WHERE id=$1', [s.id, stored[0]]);
      }
    });
    res.status(201).json({ ok: true });
  } catch (e) { cleanupFiles(files); throw e; }
}));

router.post('/systems/:id/versions', wrap(async (req, res) => {
  await requirePerm(req, 'catalogo');
  const b = req.body || {};
  await tx(async (c) => {
    const s = (await c.query('SELECT * FROM dev_sistemas WHERE id=$1 FOR UPDATE', [id(req.params.id, 'Sistema')])).rows[0];
    if (!s) fail('Sistema não encontrado', 404);
    const versao = text(b.versao, { required: true, max: 50, label: 'Versão' });
    await c.query('INSERT INTO dev_sistema_versoes(sistema_id, versao, data, descricao, usuario_id) VALUES ($1,$2,$3,$4,$5)', [s.id, versao, date(b.data, 'Data', true), text(b.descricao), req.user!.id]);
    if (b.tornar_atual !== false) await c.query('UPDATE dev_sistemas SET versao_atual=$2, versao=versao+1, updated_at=now() WHERE id=$1', [s.id, versao]);
  });
  res.status(201).json({ ok: true });
}));

export default router;
