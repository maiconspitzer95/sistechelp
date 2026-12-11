import { Request, Response } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { logAudit } from '../../utils/audit.js';

// Helper de verificação de permissões e grupos do usuário autenticado
export async function getUserGroupPermissions(
  userId: string,
  perfilCodigo: string,
  dbClient?: { query: (sql: string, params?: any[]) => Promise<any> }
): Promise<{
  isMaster: boolean;
  groupIds: string[];
  isManager: boolean;
  roles: Record<string, string>;
}> {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  if (perfilCodigo === 'master') {
    const allGroups = await exec('SELECT id FROM equipes_atendimento WHERE ativo = true');
    const ids = allGroups.rows.map((r: any) => r.id);
    return {
      isMaster: true,
      groupIds: ids,
      isManager: true,
      roles: {},
    };
  }

  const res = await exec(`
    SELECT ue.equipe_id, ue.papel, ea.gestor_id
    FROM usuarios_equipes ue
    JOIN equipes_atendimento ea ON ea.id = ue.equipe_id
    WHERE ue.usuario_id = $1 AND ue.ativo = true AND ea.ativo = true
  `, [userId]);

  const managed = await exec('SELECT id FROM equipes_atendimento WHERE gestor_id=$1 AND ativo=true',[userId]);
  const groupIds = [...new Set([...res.rows.map((r: any) => r.equipe_id),...managed.rows.map((r:any)=>r.id)])];
  const roles: Record<string, string> = {};
  res.rows.forEach((r: any) => {
    roles[r.equipe_id] = r.papel;
  });

  const isManager = res.rows.some((r: any) => r.papel === 'gestor' || r.gestor_id === userId) || perfilCodigo === 'gestor';

  return {
    isMaster: false,
    groupIds,
    isManager,
    roles,
  };
}

// 1. Listar todos os grupos de atendimento
export async function listGroups(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    const isMaster = user.perfil_codigo === 'master';

    const sql = `
      SELECT 
        ea.id, ea.nome, ea.slug, ea.descricao, ea.ativo, ea.created_at,
        ea.setor_id, s.nome as setor_nome, s.sigla as setor_sigla,
        ea.gestor_id, g.nome as gestor_nome, g.login as gestor_login,
        (SELECT COUNT(*) FROM usuarios_equipes ue WHERE ue.equipe_id = ea.id AND ue.ativo = true) as total_integrantes,
        (SELECT COUNT(*) FROM chamados c WHERE c.grupo_atendimento_id = ea.id) as total_chamados,
        (SELECT COUNT(*) FROM chamados c WHERE c.grupo_atendimento_id = ea.id AND c.status IN ('aberto', 'em_triagem')) as chamados_abertos,
        (
          SELECT COALESCE(json_agg(json_build_object('id', cat.id, 'nome', cat.nome, 'slug', cat.slug, 'icone', cat.icone, 'sla_horas', cat.sla_horas) ORDER BY cat.ordem), '[]'::json)
          FROM categorias cat
          WHERE cat.grupo_atendimento_id = ea.id AND cat.ativo = true
        ) as categorias
      FROM equipes_atendimento ea
      LEFT JOIN setores s ON s.id = ea.setor_id
      LEFT JOIN usuarios g ON g.id = ea.gestor_id
      WHERE 1=1 ${isMaster ? '' : 'AND ea.ativo = true'}
      ORDER BY ea.nome ASC
    `;

    const result = await query(sql);
    return res.json({ groups: result.rows });
  } catch (error) {
    console.error('Erro ao listar grupos de atendimento:', error);
    return res.status(500).json({ error: 'Erro ao listar grupos de atendimento' });
  }
}

// 2. Detalhes de um grupo específico
export async function getGroupById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const groupSql = `
      SELECT 
        ea.id, ea.nome, ea.slug, ea.descricao, ea.ativo, ea.created_at,
        ea.setor_id, s.nome as setor_nome, s.sigla as setor_sigla,
        ea.gestor_id, g.nome as gestor_nome, g.login as gestor_login
      FROM equipes_atendimento ea
      LEFT JOIN setores s ON s.id = ea.setor_id
      LEFT JOIN usuarios g ON g.id = ea.gestor_id
      WHERE ea.id = $1
    `;
    const groupRes = await query(groupSql, [id]);
    if (groupRes.rows.length === 0) {
      return res.status(404).json({ error: 'Grupo de atendimento não encontrado' });
    }

    const group = groupRes.rows[0];

    // Buscar integrantes do grupo
    const membersSql = `
      SELECT 
        ue.id as relacao_id, ue.papel, ue.ativo, ue.created_at as vinculado_em,
        u.id as usuario_id, u.nome, u.login, u.re, u.email, u.cargo, u.pode_atender,
        p.codigo as perfil_codigo, p.nome as perfil_nome,
        (SELECT COUNT(*) FROM chamados c WHERE c.tecnico_id = u.id AND c.status = 'em_atendimento') as chamados_em_andamento
      FROM usuarios_equipes ue
      JOIN usuarios u ON u.id = ue.usuario_id
      JOIN perfis p ON p.id = u.perfil_id
      WHERE ue.equipe_id = $1
      ORDER BY ue.papel DESC, u.nome ASC
    `;
    const membersRes = await query(membersSql, [id]);
    group.integrantes = membersRes.rows;

    // Buscar categorias vinculadas
    const catSql = `
      SELECT id, nome, slug, icone, sla_horas, ordem, ativo
      FROM categorias
      WHERE grupo_atendimento_id = $1
      ORDER BY ordem ASC
    `;
    const catRes = await query(catSql, [id]);
    group.categorias = catRes.rows;

    // Contadores de chamados por status
    const statsSql = `
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'aberto') as abertos,
        COUNT(*) FILTER (WHERE status = 'em_triagem') as em_triagem,
        COUNT(*) FILTER (WHERE status = 'em_atendimento') as em_atendimento,
        COUNT(*) FILTER (WHERE status = 'aguardando_usuario') as aguardando_usuario,
        COUNT(*) FILTER (WHERE status = 'resolvido') as resolvidos,
        COUNT(*) FILTER (WHERE status = 'concluido') as concluidos
      FROM chamados
      WHERE grupo_atendimento_id = $1
    `;
    const statsRes = await query(statsSql, [id]);
    group.estatisticas = statsRes.rows[0];

    return res.json({ group });
  } catch (error) {
    console.error('Erro ao buscar detalhes do grupo:', error);
    return res.status(500).json({ error: 'Erro ao buscar detalhes do grupo' });
  }
}

// 3. Atualizar dados do grupo (Nome, Setor, Gestor, Descrição, Ativo)
export async function updateGroup(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { nome, setor_id, gestor_id, descricao, ativo } = req.body;
    const user = req.user!;

    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Apenas administradores Master podem editar grupos de atendimento' });
    }

    const currentRes = await query('SELECT * FROM equipes_atendimento WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) {
      return res.status(404).json({ error: 'Grupo não encontrado' });
    }
    const current = currentRes.rows[0];

    const updated = await query(`
      UPDATE equipes_atendimento
      SET nome = COALESCE($1, nome),
          setor_id = COALESCE($2, setor_id),
          gestor_id = $3,
          descricao = COALESCE($4, descricao),
          ativo = COALESCE($5, ativo)
      WHERE id = $6
      RETURNING *
    `, [
      nome ? nome.trim() : null,
      setor_id || null,
      gestor_id !== undefined ? (gestor_id || null) : current.gestor_id,
      descricao !== undefined ? (descricao ? descricao.trim() : null) : null,
      ativo !== undefined ? Boolean(ativo) : null,
      id,
    ]);

    // Se um gestor foi definido, garantir que ele esteja em usuarios_equipes com papel 'gestor'
    if (gestor_id) {
      await query(`
        INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo)
        VALUES ($1, $2, 'gestor', true)
        ON CONFLICT (usuario_id, equipe_id) DO UPDATE
        SET papel = 'gestor', ativo = true
      `, [gestor_id, id]);

      // Garantir pode_atender = true para o gestor
      await query(`UPDATE usuarios SET pode_atender = true WHERE id = $1`, [gestor_id]);
    }

    await logAudit(req, user.id, 'atualizar_grupo', 'equipes_atendimento', id, current, updated.rows[0]);

    return res.json({ group: updated.rows[0] });
  } catch (error) {
    console.error('Erro ao atualizar grupo:', error);
    return res.status(500).json({ error: 'Erro ao atualizar grupo' });
  }
}

// 4. Adicionar integrante ao grupo
export async function addMember(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { usuario_id, papel = 'atendente' } = req.body;
    const user = req.user!;

    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Apenas administradores Master podem adicionar membros ao grupo' });
    }

    if (!usuario_id) {
      return res.status(400).json({ error: 'Selecione um usuário para adicionar' });
    }

    const inserted = await query(`
      INSERT INTO usuarios_equipes (usuario_id, equipe_id, papel, ativo)
      VALUES ($1, $2, $3, true)
      ON CONFLICT (usuario_id, equipe_id) DO UPDATE
      SET papel = EXCLUDED.papel, ativo = true
      RETURNING *
    `, [usuario_id, id, papel]);

    // Atualizar pode_atender para true para garantir permissão operacional
    await query(`UPDATE usuarios SET pode_atender = true WHERE id = $1`, [usuario_id]);

    await logAudit(req, user.id, 'adicionar_membro_grupo', 'usuarios_equipes', inserted.rows[0].id, null, {
      equipe_id: id,
      usuario_id,
      papel,
    });

    return res.status(201).json({ member: inserted.rows[0] });
  } catch (error) {
    console.error('Erro ao adicionar integrante ao grupo:', error);
    return res.status(500).json({ error: 'Erro ao adicionar integrante ao grupo' });
  }
}

// 5. Atualizar integrante (Papel ou Ativo/Inativo)
export async function updateMember(req: AuthRequest, res: Response) {
  try {
    const { id, userId } = req.params;
    const { papel, ativo } = req.body;
    const user = req.user!;

    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const updated = await query(`
      UPDATE usuarios_equipes
      SET papel = COALESCE($1, papel),
          ativo = COALESCE($2, ativo)
      WHERE equipe_id = $3 AND usuario_id = $4
      RETURNING *
    `, [papel || null, ativo !== undefined ? Boolean(ativo) : null, id, userId]);

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Integrante não encontrado no grupo' });
    }

    await logAudit(req, user.id, 'atualizar_membro_grupo', 'usuarios_equipes', updated.rows[0].id, null, {
      equipe_id: id,
      usuario_id: userId,
      papel,
      ativo,
    });

    return res.json({ member: updated.rows[0] });
  } catch (error) {
    console.error('Erro ao atualizar integrante do grupo:', error);
    return res.status(500).json({ error: 'Erro ao atualizar integrante do grupo' });
  }
}

// 6. Remover integrante do grupo
export async function removeMember(req: AuthRequest, res: Response) {
  try {
    const { id, userId } = req.params;
    const user = req.user!;

    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    // Se o usuário for o gestor configurado na equipe, desmarcar
    await query(`UPDATE equipes_atendimento SET gestor_id = NULL WHERE id = $1 AND gestor_id = $2`, [id, userId]);

    await query(`DELETE FROM usuarios_equipes WHERE equipe_id = $1 AND usuario_id = $2`, [id, userId]);

    await logAudit(req, user.id, 'remover_membro_grupo', 'usuarios_equipes', null, { equipe_id: id, usuario_id: userId }, null);

    return res.json({ message: 'Integrante removido do grupo com sucesso' });
  } catch (error) {
    console.error('Erro ao remover integrante do grupo:', error);
    return res.status(500).json({ error: 'Erro ao remover integrante do grupo' });
  }
}

// 7. Vincular categorias a este grupo
export async function linkCategories(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { categoria_ids } = req.body;
    const user = req.user!;

    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Apenas administradores Master podem vincular categorias' });
    }

    if (!Array.isArray(categoria_ids)) {
      return res.status(400).json({ error: 'Lista de IDs de categorias inválida' });
    }

    // Obter setor do grupo para manter alinhado
    const groupRes = await query('SELECT setor_id FROM equipes_atendimento WHERE id = $1', [id]);
    if (groupRes.rows.length === 0) {
      return res.status(404).json({ error: 'Grupo não encontrado' });
    }
    const setorId = groupRes.rows[0].setor_id;

    // Vincular as categorias selecionadas ao grupo
    if (categoria_ids.length > 0) {
      await query(`
        UPDATE categorias
        SET grupo_atendimento_id = $1,
            setor_responsavel_id = COALESCE($2, setor_responsavel_id)
        WHERE id = ANY($3::uuid[])
      `, [id, setorId, categoria_ids]);
    }

    await logAudit(req, user.id, 'vincular_categorias_grupo', 'categorias', id, null, { categoria_ids });

    return res.json({ message: 'Categorias vinculadas com sucesso' });
  } catch (error) {
    console.error('Erro ao vincular categorias ao grupo:', error);
    return res.status(500).json({ error: 'Erro ao vincular categorias ao grupo' });
  }
}
