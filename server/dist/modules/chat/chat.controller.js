"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMessages = listMessages;
exports.sendMessage = sendMessage;
const database_js_1 = require("../../config/database.js");
const socket_js_1 = require("../../config/socket.js");
const groups_controller_js_1 = require("../groups/groups.controller.js");
const sla_service_js_1 = require("../tickets/sla.service.js");
async function listMessages(req, res) {
    try {
        const { chamadoId } = req.params;
        const user = req.user;
        // Validar se o chamado existe e verificar acesso do usuário
        const ticketRes = await (0, database_js_1.query)('SELECT id, solicitante_id, tecnico_id, grupo_atendimento_id FROM chamados WHERE id = $1', [chamadoId]);
        if (ticketRes.rows.length === 0) {
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        const isStaff = user.perfil_codigo === 'master' || Boolean(user.pode_atender) || ['tecnico', 'desenvolvedor', 'gestor'].includes(user.perfil_codigo);
        // Regra 1: Colaborador comum só pode ver mensagens dos seus próprios chamados
        if (!isStaff && ticket.solicitante_id !== user.id) {
            return res.status(403).json({ error: 'Acesso negado a este chamado' });
        }
        // Regra 2: Atendentes só podem ver chamados do seu grupo ou atribuídos a eles
        if (isStaff && ticket.solicitante_id !== user.id && user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                return res.status(403).json({ error: 'Acesso negado: este chamado pertence a outro grupo de atendimento' });
            }
        }
        // Se for colaborador comum, NUNCA carregar notas internas
        let sql = `
      SELECT m.id, m.chamado_id, m.conteudo, m.tipo, m.eh_nota_interna, m.lida, m.created_at,
             u.id as autor_id, u.nome as autor_nome, u.cargo as autor_cargo,
             p.codigo as autor_perfil_codigo, p.nome as autor_perfil_nome
      FROM mensagens_chamados m
      JOIN usuarios u ON u.id = m.autor_id
      JOIN perfis p ON p.id = u.perfil_id
      WHERE m.chamado_id = $1
    `;
        const params = [chamadoId];
        if (!isStaff) {
            sql += ' AND m.eh_nota_interna = false';
        }
        sql += ' ORDER BY m.created_at ASC';
        const result = await (0, database_js_1.query)(sql, params);
        // Marcar mensagens recebidas como lidas
        await (0, database_js_1.query)(`UPDATE mensagens_chamados
       SET lida = true
       WHERE chamado_id = $1 AND autor_id != $2 AND lida = false`, [chamadoId, user.id]);
        return res.json({ messages: result.rows });
    }
    catch (error) {
        console.error('Erro ao listar mensagens:', error);
        return res.status(500).json({ error: 'Erro ao listar mensagens' });
    }
}
async function sendMessage(req, res) {
    const { chamadoId } = req.params;
    const { conteudo, eh_nota_interna, solicitar_info, acao_resposta } = req.body;
    const user = req.user;
    if (!conteudo || conteudo.trim().length === 0) {
        return res.status(400).json({ error: 'A mensagem não pode ser vazia' });
    }
    const isStaff = user.perfil_codigo === 'master' || Boolean(user.pode_atender) || ['tecnico', 'desenvolvedor', 'gestor'].includes(user.perfil_codigo);
    const isNota = Boolean(eh_nota_interna);
    if (isNota && !isStaff) {
        return res.status(403).json({ error: 'Colaboradores não têm permissão para criar notas internas' });
    }
    const deveAguardarSolicitante = !isNota &&
        isStaff &&
        (acao_resposta === 'aguardar_solicitante' || (Boolean(solicitar_info) && acao_resposta !== 'continuar_atendimento'));
    const client = await database_js_1.pool.connect();
    try {
        await client.query('BEGIN');
        const ticketRes = await client.query(`SELECT c.*, sol.nome as sol_nome, tec.nome as tec_nome
       FROM chamados c
       JOIN usuarios sol ON sol.id = c.solicitante_id
       LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
       WHERE c.id = $1
       FOR UPDATE OF c`, [chamadoId]);
        if (ticketRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Chamado não encontrado' });
        }
        const ticket = ticketRes.rows[0];
        // Validação de acesso por grupo
        if (!isStaff && ticket.solicitante_id !== user.id) {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: 'Acesso negado a este chamado' });
        }
        if (isStaff && ticket.solicitante_id !== user.id && user.perfil_codigo !== 'master') {
            const perms = await (0, groups_controller_js_1.getUserGroupPermissions)(user.id, user.perfil_codigo, client);
            const isAssigned = ticket.tecnico_id === user.id;
            const inGroup = ticket.grupo_atendimento_id && perms.groupIds.includes(ticket.grupo_atendimento_id);
            if (!isAssigned && !inGroup) {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Acesso negado: este chamado pertence a outro grupo de atendimento' });
            }
        }
        if (deveAguardarSolicitante && ['concluido', 'cancelado'].includes(ticket.status)) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Não é possível aguardar solicitante em um chamado já concluído ou cancelado.' });
        }
        // Inserir mensagem no banco
        const msgInsert = await client.query(`INSERT INTO mensagens_chamados (chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida)
       VALUES ($1, $2, $3, $4, $5, false)
       RETURNING id, chamado_id, conteudo, tipo, eh_nota_interna, lida, created_at`, [
            chamadoId,
            user.id,
            conteudo.trim(),
            deveAguardarSolicitante ? 'solicitacao_info' : 'texto',
            isNota,
        ]);
        const message = {
            ...msgInsert.rows[0],
            autor_id: user.id,
            autor_nome: user.nome,
            autor_cargo: user.setor_nome || 'Santa Casa',
            autor_perfil_codigo: user.perfil_codigo,
            autor_perfil_nome: user.perfil_nome,
        };
        let updatedTicketStatus = ticket.status;
        // Notas internas NUNCA alteram automaticamente o status ou a contabilização dos tempos
        if (!isNota) {
            // 1. Técnico respondeu solicitando retorno do solicitante -> Pausa tempo técnico e muda para 'aguardando_usuario'
            if (deveAguardarSolicitante) {
                updatedTicketStatus = 'aguardando_usuario';
                await client.query(`UPDATE chamados SET status = 'aguardando_usuario', destaque_tecnico = false, updated_at = NOW() WHERE id = $1`, [chamadoId]);
                if (ticket.status !== 'aguardando_usuario') {
                    await (0, sla_service_js_1.transitionSlaOnWaitRequester)(client, ticket);
                }
                await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
           VALUES ($1, $2, 'pausa_aguardando_solicitante', 'Atendente respondeu e pausou o atendimento aguardando retorno do solicitante', $3, 'aguardando_usuario')`, [chamadoId, user.id, ticket.status]);
                if (ticket.solicitante_id !== user.id) {
                    await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
             VALUES ($1, $2::uuid, 'Aguardando sua resposta no chamado', $3 || ' solicitou seu retorno no chamado ' || $4, 'mensagem_recebida', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, chamadoId, user.nome, ticket.protocolo]);
                }
            }
            // 2. Solicitante respondeu e chamado estava aguardando sua resposta -> Retoma atendimento ou retorna para fila
            else if (user.id === ticket.solicitante_id && ticket.status === 'aguardando_usuario') {
                const hasAssignedTech = Boolean(ticket.tecnico_id);
                updatedTicketStatus = hasAssignedTech ? 'em_atendimento' : 'aberto';
                await client.query(`UPDATE chamados
           SET status = $1,
               destaque_tecnico = $2,
               ultima_resposta_solicitante_em = NOW(),
               updated_at = NOW()
           WHERE id = $3`, [updatedTicketStatus, hasAssignedTech, chamadoId]);
                await (0, sla_service_js_1.transitionSlaOnRequesterReply)(client, ticket);
                await client.query(`INSERT INTO historico_chamados (chamado_id, usuario_id, acao, descricao, status_anterior, status_novo)
           VALUES ($1, $2, 'resposta_solicitante', $3, 'aguardando_usuario', $4)`, [
                    chamadoId,
                    user.id,
                    hasAssignedTech
                        ? 'Solicitante respondeu. Atendimento retomado automaticamente para o técnico responsável.'
                        : 'Solicitante respondeu. Chamado retornado para a fila geral.',
                    updatedTicketStatus,
                ]);
                if (ticket.tecnico_id) {
                    await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
             VALUES ($1, $2::uuid, 'Resposta do solicitante recebida', 'O solicitante ' || $3 || ' respondeu no chamado ' || $4 || '. O atendimento foi retomado.', 'mensagem_recebida', '/technician/tickets/' || $2::text)`, [ticket.tecnico_id, chamadoId, user.nome, ticket.protocolo]);
                }
                else if (ticket.grupo_atendimento_id) {
                    await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
             SELECT ue.usuario_id, $1::uuid, 'Resposta do solicitante na fila', 'O solicitante ' || $2 || ' respondeu no chamado ' || $3, 'mensagem_recebida', '/technician/tickets/' || $1::text
             FROM usuarios_equipes ue
             WHERE ue.equipe_id = $4 AND ue.ativo = true`, [chamadoId, user.nome, ticket.protocolo, ticket.grupo_atendimento_id]);
                }
            }
            // 3. Técnico enviou atualização ("Responder e continuar atendimento") -> mantém status e tempo técnico
            else if (user.id !== ticket.solicitante_id) {
                if (ticket.destaque_tecnico) {
                    await client.query(`UPDATE chamados SET destaque_tecnico = false, updated_at = NOW() WHERE id = $1`, [chamadoId]);
                }
                await client.query(`INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem, tipo, link)
           VALUES ($1, $2::uuid, 'Nova mensagem no seu chamado', $3 || ' enviou uma resposta no chamado ' || $4, 'mensagem_recebida', '/collaborator/tickets/' || $2::text)`, [ticket.solicitante_id, chamadoId, user.nome, ticket.protocolo]);
            }
        }
        await client.query('COMMIT');
        // Transmissão via Socket.IO
        const io = (0, socket_js_1.getSocketIO)();
        if (io) {
            if (isNota) {
                io.to(`ticket_${chamadoId}_staff`).emit('new_internal_note', message);
            }
            else {
                io.to(`ticket_${chamadoId}`).emit('new_message', message);
            }
            io.emit('new_message_global', {
                chamado_id: chamadoId,
                autor_id: user.id,
                tecnico_id: ticket.tecnico_id,
                status: updatedTicketStatus,
                eh_nota_interna: isNota,
                grupo_id: ticket.grupo_atendimento_id,
            });
            if (updatedTicketStatus !== ticket.status) {
                io.emit('queue_updated', {
                    action: 'status_change',
                    ticketId: chamadoId,
                    status: updatedTicketStatus,
                    tecnico_id: ticket.tecnico_id,
                    grupo_id: ticket.grupo_atendimento_id,
                });
            }
        }
        return res.status(201).json({ message, status: updatedTicketStatus });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Erro ao enviar mensagem:', error);
        return res.status(500).json({ error: 'Erro ao enviar mensagem' });
    }
    finally {
        client.release();
    }
}
