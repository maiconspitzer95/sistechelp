import { Request, Response } from 'express';
import { query } from '../../config/database.js';
import { temIntegracaoAgendamento } from '../../utils/schemaFeatures.js';

export async function listCategories(req: Request, res: Response) {
  try {
    // Categorias de uso interno (ex.: "Suporte a reuniões", aberta só pela integração com o Agendamento de Salas)
    // não aparecem para abertura de chamados; filtros da fila e telas administrativas pedem incluir_internas=true.
    const incluirInternas = req.query.incluir_internas === 'true';
    const integracao = await temIntegracaoAgendamento();
    const catSql = `
      SELECT c.id, c.nome, c.slug, c.descricao, c.icone, c.sla_horas, c.ordem, c.ativo, c.grupo_atendimento_id${integracao ? ', c.uso_interno' : ''},
             s.id as setor_id, s.nome as setor_nome
      FROM categorias c
      LEFT JOIN setores s ON s.id = c.setor_responsavel_id
      WHERE c.ativo = true ${integracao && !incluirInternas ? 'AND c.uso_interno = false' : ''}
      ORDER BY c.ordem ASC, c.nome ASC
    `;
    const categories = (await query(catSql)).rows;

    // Buscar campos dos formulários vinculados
    for (const cat of categories) {
      const formRes = await query(
        `SELECT id, nome FROM formularios WHERE categoria_id = $1 AND ativo = true LIMIT 1`,
        [cat.id]
      );
      if (formRes.rows.length > 0) {
        const formId = formRes.rows[0].id;
        const fieldsRes = await query(
          `SELECT id, nome_campo, rotulo, tipo_campo, obrigatorio, placeholder, opcoes, ordem, largura, validacao
           FROM campos_formulario
           WHERE formulario_id = $1
           ORDER BY ordem ASC`,
          [formId]
        );
        cat.formulario = {
          id: formId,
          nome: formRes.rows[0].nome,
          campos: fieldsRes.rows,
        };
      }
    }

    return res.json({ categories });
  } catch (error) {
    console.error('Erro ao listar categorias:', error);
    return res.status(500).json({ error: 'Erro ao listar categorias' });
  }
}

export async function getCategoryBySlug(req: Request, res: Response) {
  try {
    const { slug } = req.params;
    const integracao = await temIntegracaoAgendamento();
    const catRes = await query(
      `SELECT c.id, c.nome, c.slug, c.descricao, c.icone, c.sla_horas, c.ativo, c.grupo_atendimento_id,
              s.id as setor_id, s.nome as setor_nome
       FROM categorias c
       LEFT JOIN setores s ON s.id = c.setor_responsavel_id
       WHERE c.slug = $1 AND c.ativo = true${integracao ? ' AND c.uso_interno = false' : ''}`,
      [slug]
    );

    if (catRes.rows.length === 0) {
      return res.status(404).json({ error: 'Categoria não encontrada' });
    }

    const cat = catRes.rows[0];
    const formRes = await query(
      `SELECT id, nome FROM formularios WHERE categoria_id = $1 AND ativo = true LIMIT 1`,
      [cat.id]
    );

    if (formRes.rows.length > 0) {
      const formId = formRes.rows[0].id;
      const fieldsRes = await query(
        `SELECT id, nome_campo, rotulo, tipo_campo, obrigatorio, placeholder, opcoes, ordem, largura, validacao
         FROM campos_formulario
         WHERE formulario_id = $1
         ORDER BY ordem ASC`,
        [formId]
      );
      cat.formulario = {
        id: formId,
        nome: formRes.rows[0].nome,
        campos: fieldsRes.rows,
      };
    }

    return res.json({ category: cat });
  } catch (error) {
    console.error('Erro ao buscar categoria:', error);
    return res.status(500).json({ error: 'Erro ao buscar categoria' });
  }
}
