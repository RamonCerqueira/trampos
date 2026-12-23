import { Server } from 'socket.io';
import { logger } from '../logs/logger';
import { validarToken } from '../seguranca/jwt';

let io: Server;

export function inicializarSocket(server: any) {
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:3816', 'http://127.0.0.1:3816'];

  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie ?? '';
      const cookieMatch = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
      const tokenCookie = cookieMatch ? decodeURIComponent(cookieMatch[1]) : undefined;

      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '') ||
        tokenCookie;

      if (!token) {
        return next(new Error('Token de autenticação ausente no WebSocket.'));
      }

      const payload = validarToken(token);
      socket.data.usuarioId = payload.sub;
      socket.data.tipo = payload.tipo;
      return next();
    } catch {
      return next(new Error('Token inválido ou expirado no WebSocket.'));
    }
  });

  io.on('connection', (socket) => {
    const usuarioId = socket.data.usuarioId as string;
    socket.join(usuarioId);
    logger.info('Cliente autenticado conectado via WebSocket', { usuarioId, socketId: socket.id });

    // Mantém compatibilidade com evento legado, mas garante que só entra na própria sala
    socket.on('entrar', () => {
      socket.join(usuarioId);
    });

    socket.on('entrar_chat', (chatId: string) => {
      if (typeof chatId === 'string' && chatId.length > 0) {
        socket.join(`chat:${chatId}`);
      }
    });

    socket.on('disconnect', () => {
      logger.info('Cliente desconectado', { usuarioId, socketId: socket.id });
    });
  });

  return io;
}

export function obterIO() {
  if (!io) {
    throw new Error('Socket.io não foi inicializado');
  }
  return io;
}

export function enviarNotificacao(usuarioId: string, dados: any) {
  const ioInstance = obterIO();
  ioInstance.to(usuarioId).emit('notificacao', dados);
}

export function enviarMensagemChat(chatId: string, dados: any, destinatariosIds?: string[]) {
  const ioInstance = obterIO();
  if (destinatariosIds && destinatariosIds.length > 0) {
    destinatariosIds.forEach((uid) => {
      ioInstance.to(uid).emit(`chat:${chatId}`, dados);
    });
    return;
  }
  ioInstance.to(`chat:${chatId}`).emit(`chat:${chatId}`, dados);
}
