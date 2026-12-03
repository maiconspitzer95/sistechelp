import { io, Socket } from 'socket.io-client';

// Se VITE_SOCKET_URL não for definido, o Socket.IO conecta na mesma origem (IP + porta) da aplicação
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;

let socket: Socket | null = null;
let lastToken: string | null = null;

function createSocket(): Socket {
  const token = localStorage.getItem('sistech_token') || '';
  lastToken = token;
  const options = {
    autoConnect: true,
    transports: ['websocket', 'polling'],
    auth: { token },
  };
  return SOCKET_URL ? io(SOCKET_URL, options) : io(options);
}

export function getSocket(): Socket {
  const currentToken = localStorage.getItem('sistech_token') || '';
  if (!socket) {
    socket = createSocket();
  } else if (currentToken !== lastToken) {
    socket.auth = { token: currentToken };
    lastToken = currentToken;
    socket.disconnect().connect();
  }
  return socket;
}

export function resetSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastToken = null;
  }
}

export function joinTicketRoom(ticketId: string, isStaff = false) {
  const s = getSocket();
  s.emit('join_ticket', ticketId);
  if (isStaff) {
    s.emit('join_ticket_staff', ticketId);
  }
}

export function leaveTicketRoom(ticketId: string) {
  const s = getSocket();
  s.emit('leave_ticket', ticketId);
}
