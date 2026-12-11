import { Response } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { logAudit } from '../../utils/audit.js';

// 1. Listar opções de campos de formulário (Software, Hardware e Rede, etc.)
export async function listFormOptions(req: AuthRequest, res: Response) {
  try {
    const { category, field, campo_id, all } = req.query;
    const user = req.user;

    const isMaster = user?.perfil_codigo === 'master';
    const showAll = isMaster && all === 'true';

    let sql = `
      SELECT o.id, o.campo_id, o.nome, o.ordem, o.ativo, o.created_at, o.updated_at,
             cf.nome_campo, cf.rotulo as campo_rotulo,
             c.slug as categoria_slug, c.nome as categoria_nome,
             (
               SELECT count(DISTINCT src.chamado_id)::int
               FROM (
                 SELECT rf.chamado_id
                 FROM respostas_formulario rf
                 WHERE rf.dados->>cf.nome_campo = o.nome
                 UNION ALL
                 SELECT ch.id AS chamado_id
                 FROM chamados ch
                 WHERE cf.nome_campo = 'area_manutencao'
                   AND ch.area_manutencao = o.nome
               ) src
             ) as total_chamados_vinculados
      FROM opcoes_campo_formulario o
      JOIN campos_formulario cf ON cf.id = o.campo_id
      JOIN formularios f ON f.id = cf.formulario_id
      JOIN categorias c ON c.id = f.categoria_id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (category) {
      params.push(String(category).toLowerCase());
      sql += ` AND LOWER(c.slug) = $${params.length}`;
    }

    if (field) {
      params.push(String(field).toLowerCase());
      sql += ` AND LOWER(cf.nome_campo) = $${params.length}`;
    }

    if (campo_id) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(campo_id));
      if (isUuid) {
        params.push(campo_id);
        sql += ` AND o.campo_id = $${params.length}`;
      } else {
        params.push(String(campo_id).toLowerCase());
        sql += ` AND LOWER(cf.nome_campo) = $${params.length}`;
      }
    }

    if (!showAll) {
      sql += ` AND o.ativo = true`;
    }

    sql += ` ORDER BY o.ordem ASC, o.nome ASC`;

    const result = await query(sql, params);
    return res.json({ options: result.rows, data: result.rows });
  } catch (error) {
    console.error('Erro ao listar opções do formulário:', error);
    return res.status(500).json({ error: 'Erro ao listar opções do formulário' });
  }
}

// 2. Criar nova opção de formulário (Apenas Master)
export async function createFormOption(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    let { campo_id, categoria_slug, nome_campo, nome, ordem, ativo } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ error: 'O nome da opção é obrigatório' });
    }
    const nomeLimpo = nome.trim();

    // Se campo_id não veio direto, ou veio como nome do campo (não UUID), buscar por campos_formulario
    const isUuid = campo_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(campo_id));
    if (campo_id && !isUuid) {
      const fieldRes = await query(
        `SELECT id FROM campos_formulario WHERE LOWER(nome_campo) = LOWER($1) LIMIT 1`,
        [campo_id]
      );
      if (fieldRes.rows.length > 0) {
        campo_id = fieldRes.rows[0].id;
      }
    }

    if (!campo_id && categoria_slug && nome_campo) {
      const fieldRes = await query(
        `SELECT cf.id 
         FROM campos_formulario cf
         JOIN formularios f ON f.id = cf.formulario_id
         JOIN categorias c ON c.id = f.categoria_id
         WHERE c.slug = $1 AND cf.nome_campo = $2
         LIMIT 1`,
        [categoria_slug, nome_campo]
      );
      if (fieldRes.rows.length === 0) {
        return res.status(400).json({ error: 'Campo de formulário não encontrado' });
      }
      campo_id = fieldRes.rows[0].id;
    }

    if (!campo_id) {
      return res.status(400).json({ error: 'Identificador do campo é obrigatório' });
    }

    // Verificar unicidade (case-insensitive) no mesmo campo
    const dupCheck = await query(
      `SELECT id FROM opcoes_campo_formulario 
       WHERE campo_id = $1 AND LOWER(TRIM(nome)) = LOWER(TRIM($2))`,
      [campo_id, nomeLimpo]
    );

    if (dupCheck.rows.length > 0) {
      return res.status(400).json({ error: `Já existe uma opção cadastrada com o nome "${nomeLimpo}" para este campo.` });
    }

    // Ordem padrão se não fornecida
    if (ordem === undefined || ordem === null || isNaN(Number(ordem))) {
      const maxRes = await query(
        `SELECT COALESCE(MAX(ordem), 0) + 1 as proxima_ordem 
         FROM opcoes_campo_formulario 
         WHERE campo_id = $1`,
        [campo_id]
      );
      ordem = maxRes.rows[0].proxima_ordem;
    }

    const ativoFinal = ativo !== undefined ? Boolean(ativo) : true;

    const insertRes = await query(
      `INSERT INTO opcoes_campo_formulario (campo_id, nome, ordem, ativo)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [campo_id, nomeLimpo, Number(ordem), ativoFinal]
    );

    const novaOpcao = insertRes.rows[0];

    await logAudit(req, user.id, 'criacao_opcao_formulario', 'opcoes_campo_formulario', novaOpcao.id, null, {
      nome: novaOpcao.nome,
      campo_id: novaOpcao.campo_id,
      ordem: novaOpcao.ordem,
      ativo: novaOpcao.ativo,
    });

    return res.status(201).json({ option: novaOpcao, data: novaOpcao });
  } catch (error) {
    console.error('Erro ao cadastrar opção de formulário:', error);
    return res.status(500).json({ error: 'Erro ao cadastrar opção de formulário' });
  }
}

// 3. Atualizar opção existente (Apenas Master)
export async function updateFormOption(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const { id } = req.params;
    const { nome, ordem, ativo } = req.body;

    const existingRes = await query(
      `SELECT * FROM opcoes_campo_formulario WHERE id = $1`,
      [id]
    );

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Opção de formulário não encontrada' });
    }

    const atual = existingRes.rows[0];
    const novoNome = nome !== undefined ? nome.trim() : atual.nome;
    const novaOrdem = ordem !== undefined && !isNaN(Number(ordem)) ? Number(ordem) : atual.ordem;
    const novoAtivo = ativo !== undefined ? Boolean(ativo) : atual.ativo;

    if (!novoNome) {
      return res.status(400).json({ error: 'O nome da opção não pode ficar vazio' });
    }

    // Verificar se o novo nome colide com outra opção no mesmo campo
    if (novoNome.toLowerCase() !== atual.nome.toLowerCase()) {
      const dupCheck = await query(
        `SELECT id FROM opcoes_campo_formulario 
         WHERE campo_id = $1 AND LOWER(TRIM(nome)) = LOWER(TRIM($2)) AND id != $3`,
        [atual.campo_id, novoNome, id]
      );
      if (dupCheck.rows.length > 0) {
        return res.status(400).json({ error: `Já existe outra opção cadastrada com o nome "${novoNome}" para este campo.` });
      }
    }

    const updateRes = await query(
      `UPDATE opcoes_campo_formulario
       SET nome = $1, ordem = $2, ativo = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [novoNome, novaOrdem, novoAtivo, id]
    );

    const atualizado = updateRes.rows[0];

    await logAudit(req, user.id, 'atualizacao_opcao_formulario', 'opcoes_campo_formulario', id, atual, atualizado);

    return res.json({ option: atualizado, data: atualizado });
  } catch (error) {
    console.error('Erro ao atualizar opção de formulário:', error);
    return res.status(500).json({ error: 'Erro ao atualizar opção de formulário' });
  }
}

// 4. Excluir opção (Apenas Master, e somente se sem vínculos históricos)
export async function deleteFormOption(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const { id } = req.params;

    const optRes = await query(
      `SELECT o.*, cf.nome_campo 
       FROM opcoes_campo_formulario o
       JOIN campos_formulario cf ON cf.id = o.campo_id
       WHERE o.id = $1`,
      [id]
    );

    if (optRes.rows.length === 0) {
      return res.status(404).json({ error: 'Opção não encontrada' });
    }

    const opcao = optRes.rows[0];

    // Verificar se existem chamados históricos que utilizaram esta opção
    const checkVinculos = await query(
      `SELECT count(DISTINCT src.chamado_id)::int as total
       FROM (
         SELECT rf.chamado_id
         FROM respostas_formulario rf
         WHERE rf.dados->>$1 = $2
         UNION ALL
         SELECT ch.id AS chamado_id
         FROM chamados ch
         WHERE $1 = 'area_manutencao'
           AND ch.area_manutencao = $2
       ) src`,
      [opcao.nome_campo, opcao.nome]
    );

    const totalVinculos = checkVinculos.rows[0].total || 0;

    if (totalVinculos > 0) {
      return res.status(400).json({
        error: `Esta opção não pode ser excluída pois está vinculada a ${totalVinculos} chamado(s) histórico(s). Para ocultá-la de novas solicitações sem apagar informações passadas, desative a opção.`,
      });
    }

    await query(`DELETE FROM opcoes_campo_formulario WHERE id = $1`, [id]);

    await logAudit(req, user.id, 'exclusao_opcao_formulario', 'opcoes_campo_formulario', id, opcao, null);

    return res.json({ message: 'Opção excluída com sucesso' });
  } catch (error) {
    console.error('Erro ao excluir opção de formulário:', error);
    return res.status(500).json({ error: 'Erro ao excluir opção de formulário' });
  }
}
