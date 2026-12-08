import { Server as SocketIOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { env } from './env.js';
import { query } from './database.js';
import { getUserGroupPermissions } from '../modules/groups/groups.controller.js';

let io: SocketIOServer | null = null;

interface SocketUser {
  id: string;
  perfil_codigo: string;
  pode_atender: boolean;
  isMaster: boolean;
  groupIds: string[];
}

function isStaffUser(u: SocketUser): boolean {
  return u.perfil_codigo === 'master' || u.pode_atender || ['tecnico', 'desenvolvedor', 'gestor'].includes(u.perfil_codigo);
}

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*', // Permite rede interna e desenvolvimento
      methods: ['GET', 'POST'],
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        (typeof socket.handshake.auth?.token === 'string' && socket.handshake.auth.token) ||
        (typeof socket.handshake.query?.token === 'string' && socket.handshake.query.token) ||
        null;

      if (!token) {
        socket.data.user = null;
        return next();
      }

      const decoded = jwt.verify(token, env.JWT_SECRET) as { id: string };
      const res = await query(
        `SELECT u.id, u.pode_atender, u.ativo, p.codigo as perfil_codigo
         FROM usuarios u
         JOIN perfis p ON p.id = u.perfil_id
         WHERE u.id = $1`,
        [decoded.id]
      );

      if (res.rows.length === 0 || !res.rows[0].ativo) {
        socket.data.user = null;
        return next();
      }

      const row = res.rows[0];
      const perms = await getUserGroupPermissions(row.id, row.perfil_codigo);

      socket.data.user = {
        id: row.id,
        perfil_codigo: row.perfil_codigo,
        pode_atender: Boolean(row.pode_atender),
        isMaster: perms.isMaster,
        groupIds: perms.groupIds,
      } as SocketUser;

      return next();
    } catch {
      socket.data.user = null;
      return next();
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as SocketUser | null;

    if (user) {
      socket.join(`user_${user.id}`);
      if (user.isMaster) {
        socket.join('master_all');
      } else if (isStaffUser(user)) {
        for (const gid of user.groupIds) {
          socket.join(`group_${gid}`);
        }
      }
    }

    // Entrar na sala pública de um chamado (validando acesso)
    socket.on('join_ticket', async (ticketId: string) => {
      if (!user || !ticketId) return;
      try {
        const res = await query(
          'SELECT solicitante_id, tecnico_id, grupo_atendimento_id FROM chamados WHERE id::text = $1 OR protocolo = $1',
          [ticketId]
        );
        if (res.rows.length === 0) return;
        const t = res.rows[0];
        const allowed =
          user.isMaster ||
          t.solicitante_id === user.id ||
          (isStaffUser(user) &&
            (t.tecnico_id === user.id || (t.grupo_atendimento_id && user.groupIds.includes(t.grupo_atendimento_id))));
        if (allowed) {
          socket.join(`ticket_${ticketId}`);
        }
      } catch {
        // Ignora erro de consulta
      }
    });

    // Entrar na sala privada da equipe técnica de um chamado (apenas staff autorizado)
    socket.on('join_ticket_staff', async (ticketId: string) => {
      if (!user || !ticketId || !isStaffUser(user)) return;
      try {
        const res = await query(
          'SELECT tecnico_id, grupo_atendimento_id FROM chamados WHERE id::text = $1 OR protocolo = $1',
          [ticketId]
        );
        if (res.rows.length === 0) return;
        const t = res.rows[0];
        const allowed =
          user.isMaster ||
          t.tecnico_id === user.id ||
          (t.grupo_atendimento_id && user.groupIds.includes(t.grupo_atendimento_id));
        if (allowed) {
          socket.join(`ticket_${ticketId}_staff`);
        }
      } catch {
        // Ignora erro de consulta
      }
    });

    // Sair de uma sala
    socket.on('leave_ticket', (ticketId: string) => {
      socket.leave(`ticket_${ticketId}`);
      socket.leave(`ticket_${ticketId}_staff`);
    });

    socket.on('disconnect', () => {});
  });

  return io;
}

export function getSocketIO(): SocketIOServer | null {
  return io;
}

/**
 * Emite atualização de fila apenas para os usuários/grupos autorizados.
 */
export function emitQueueUpdated(
  payload: Record<string, any>,
  options: { grupoId?: string | null; userIds?: (string | null | undefined)[] }
) {
  if (!io) return;
  let emitter = io.to('master_all');
  if (options.grupoId) {
    emitter = emitter.to(`group_${options.grupoId}`);
  }
  if (options.userIds) {
    for (const uid of options.userIds) {
      if (uid) {
        emitter = emitter.to(`user_${uid}`);
      }
    }
  }
  emitter.emit('queue_updated', payload);
}
