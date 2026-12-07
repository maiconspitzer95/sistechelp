import { tx, history, syncIntervals, nextProtocol } from './dev.common.js';

/**
 * Integra os chamados da categoria "Novo Software" (slug novo-programa) ao módulo de Desenvolvimento.
 * - Idempotente: um chamado gera no máximo um projeto (dev_projetos.chamado_id é UNIQUE);
 *   mensagens, anexos e históricos copiados possuem chave de origem única.
 * - O chamado original NÃO é alterado nem excluído (indicadores de atendimento preservados).
 * - Chamados concluídos não viram projetos entregues; quando a etapa não pode ser
 *   determinada com segurança, o projeto é sinalizado para revisão da equipe.
 * - Não cria intervalos de tempo retroativos, exceto o período real desde a abertura
 *   para chamados ainda "abertos" (a solicitação está de fato recebida desde então).
 */
export async function importNovoSoftwareTickets(userId: string | null, runner?: (fn: (c: any) => Promise<any>) => Promise<any>) {
  const run = runner ?? tx;
  return run(async (c: any) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext('dev_import_novo_software'))");
    const tickets = (await c.query(`
      SELECT ch.* FROM chamados ch JOIN categorias k ON k.id=ch.categoria_id
      WHERE k.slug='novo-programa' AND NOT EXISTS (SELECT 1 FROM dev_projetos p WHERE p.chamado_id=ch.id)
      ORDER BY ch.created_at`)).rows;
    const created: { protocolo: string; chamado: string; revisao: boolean }[] = [];
    for (const t of tickets) {
      const status: string = t.status;
      let etapa = 'analise_inicial';
      let revisao = true;
      let motivo: string | null = `Chamado de origem com situação "${status}": a etapa de desenvolvimento não pode ser determinada automaticamente. Revise etapa, responsável e situação.`;
      if (status === 'aberto') { etapa = 'solicitacao_recebida'; revisao = false; motivo = null; }
      else if (status === 'em_triagem') { etapa = 'analise_inicial'; revisao = false; motivo = null; }
      if (['concluido', 'resolvido'].includes(status)) motivo += ' A conclusão do chamado não comprova a entrega do software.';
      const prioridade = ({ baixa: 'baixa', media: 'media', alta: 'alta', urgente: 'critica' } as Record<string, string>)[t.prioridade] || 'media';
      const protocolo = await nextProtocol(c);
      const p = (await c.query(`INSERT INTO dev_projetos(protocolo, titulo, descricao, origem, tipo, setor_solicitante_id, solicitante_id, responsavel_id, etapa, situacao,
          prioridade, canal, revisao_pendente, revisao_motivo, chamado_id, chamado_status_original, created_by, created_at, updated_at)
        VALUES ($1,$2,$3,'solicitacao_colaborador','novo_software',$4,$5,$6,$7,'ativo',$8,'migracao',$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (chamado_id) DO NOTHING RETURNING *`,
        [protocolo, String(t.titulo).slice(0, 255), t.descricao, t.setor_solicitante_id, t.solicitante_id, t.tecnico_id, etapa, prioridade, revisao, motivo, t.id, status, userId, t.created_at, t.updated_at || t.created_at])).rows[0];
      if (!p) continue;
      if (t.setor_solicitante_id) await c.query('INSERT INTO dev_projeto_setores(projeto_id, setor_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [p.id, t.setor_solicitante_id]);
      await c.query(`INSERT INTO dev_mensagens(projeto_id, autor_id, conteudo, interna, origem_mensagem_chamado_id, created_at)
        SELECT $1, m.autor_id, m.conteudo, COALESCE(m.eh_nota_interna,false), m.id, m.created_at FROM mensagens_chamados m
        WHERE m.chamado_id=$2 AND length(trim(m.conteudo)) > 0 ON CONFLICT (origem_mensagem_chamado_id) DO NOTHING`, [p.id, t.id]);
      await c.query(`INSERT INTO dev_anexos(projeto_id, entidade, entidade_id, categoria, descricao, nome_original, caminho, mime_type, tamanho_bytes, interno, origem_anexo_chamado_id, enviado_por_id, created_at)
        SELECT $1, 'chamado', $2, 'imagens', 'Anexo do chamado ' || $3, a.nome_original, a.caminho, a.mime_type, a.tamanho_bytes,
          COALESCE((SELECT m.eh_nota_interna FROM mensagens_chamados m WHERE m.id=a.mensagem_id), false), a.id, a.enviado_por_id, a.created_at
        FROM anexos a WHERE a.chamado_id=$2 ON CONFLICT (origem_anexo_chamado_id) DO NOTHING`, [p.id, t.id, t.protocolo]);
      await c.query(`INSERT INTO dev_historico(projeto_id, usuario_id, tipo, descricao, dados, origem_chamado_historico_id, created_at)
        SELECT $1, h.usuario_id, 'chamado_historico', '[Chamado ' || $3 || '] ' || h.descricao,
          jsonb_build_object('acao', h.acao, 'status_anterior', h.status_anterior, 'status_novo', h.status_novo), h.id, h.created_at
        FROM historico_chamados h WHERE h.chamado_id=$2 ON CONFLICT (origem_chamado_historico_id) DO NOTHING`, [p.id, t.id, t.protocolo]);
      await history(c, p.id, userId, 'integracao',
        `Solicitação integrada a partir do chamado ${t.protocolo} (situação original: ${status}). O chamado original foi preservado e permanece vinculado.`,
        { etapa_nova: etapa, situacao_nova: 'ativo', dados: { chamado_id: t.id, protocolo: t.protocolo, status_original: status, revisao } });
      // Tempo real desde a abertura somente quando o chamado ainda está "aberto"; nos demais casos, a partir de agora.
      await syncIntervals(c, p.id, status === 'aberto' ? t.created_at : new Date());
      created.push({ protocolo: p.protocolo, chamado: t.protocolo, revisao });
    }
    const total = (await c.query("SELECT count(*)::int AS n FROM dev_projetos WHERE chamado_id IS NOT NULL")).rows[0].n;
    return { integrados: created.length, criados: created, total_vinculados: total };
  });
}
