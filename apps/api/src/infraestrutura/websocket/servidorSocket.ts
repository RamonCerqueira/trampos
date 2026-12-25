import { Server } from 'socket.io';
import { logger } from '../logs/logger';
import { validarToken } from '../seguranca/jwt';
import { clientePrisma } from '../bancoDeDados/clientePrisma';

const runtime = globalThis as typeof globalThis & { tramposIO?: Server };
const ultimoEnvioPosicao = new Map<string, number>();
const THROTTLE_POSICAO_MS = 3500;

export function inicializarSocket(server: any) {
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:3816', 'http://127.0.0.1:3816'];

  const io = runtime.tramposIO = new Server(server, {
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
    const tipo = socket.data.tipo as string;
    socket.join(usuarioId);
    logger.info('Cliente autenticado conectado via WebSocket', { usuarioId, socketId: socket.id });

    // Mantém compatibilidade com evento legado, mas garante que só entra na própria sala
    socket.on('entrar', () => {
      socket.join(usuarioId);
    });

    socket.on('entrar_chat', async (chatId: string) => {
      if (typeof chatId === 'string' && chatId.length > 0) {
        const chat=await clientePrisma.chat.findFirst({where:{id:chatId,OR:[{executorId:usuarioId},{clienteId:usuarioId}]},select:{id:true}}).catch(()=>null);
        if(!chat)return;
        socket.join(`chat:${chatId}`);
      }
    });

    // Sala privada de rastreamento GPS de uma missão
    socket.on('entrar_missao', async (missaoId: string) => {
      if (typeof missaoId !== 'string' || !missaoId) return;
      try {
        const missao = await clientePrisma.missao.findUnique({
          where: { id: missaoId },
          select: { clienteId: true, executorId: true },
        });
        if (!missao) return;
        const permitido =
          tipo === 'ADMIN' || missao.clienteId === usuarioId || missao.executorId === usuarioId;
        if (permitido) {
          socket.join(`missao:${missaoId}`);
        }
      } catch (err: any) {
        logger.warn('Erro ao entrar na sala da missão', { missaoId, erro: err?.message });
      }
    });

    socket.on('sair_missao', (missaoId: string) => {
      if (typeof missaoId === 'string' && missaoId) {
        socket.leave(`missao:${missaoId}`);
      }
    });

    // Atualização de posição GPS em tempo real do executor
    socket.on(
      'atualizar_posicao_missao',
      async (dados: { missaoId?: string; latitude?: number; longitude?: number }) => {
        const { missaoId, latitude, longitude } = dados || {};
        if (
          typeof missaoId !== 'string' ||
          typeof latitude !== 'number' ||
          typeof longitude !== 'number' ||
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          return;
        }

        const chaveThrottle = `${missaoId}:${usuarioId}`;
        const agora = Date.now();
        const ultimo = ultimoEnvioPosicao.get(chaveThrottle) ?? 0;
        if (agora - ultimo < THROTTLE_POSICAO_MS) return;
        ultimoEnvioPosicao.set(chaveThrottle, agora);

        try {
          const missao = await clientePrisma.missao.findUnique({
            where: { id: missaoId },
            select: { executorId: true, status: true },
          });
          if (!missao) return;
          if (missao.executorId !== usuarioId) return;
          if (!['ACEITA', 'EM_EXECUCAO'].includes(missao.status)) return;

          io.to(`missao:${missaoId}`).emit('posicao_executor', {
            missaoId,
            latitude,
            longitude,
            timestamp: new Date().toISOString(),
          });

          // Persiste a última posição conhecida do executor de forma silenciosa
          clientePrisma.usuario
            .update({
              where: { id: usuarioId },
              data: { latitude, longitude, ultimaLocalizacaoEm: new Date() },
            })
            .catch(() => {});
        } catch (err: any) {
          logger.warn('Erro ao transmitir posição GPS', { missaoId, erro: err?.message });
        }
      }
    );

    socket.on('disconnect', () => {
      logger.info('Cliente desconectado', { usuarioId, socketId: socket.id });
    });
  });

  return io;
}

export function obterIO() {
  const io = runtime.tramposIO;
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

export function emitirParaMissao(missaoId: string, evento: string, dados: any) {
  const io = runtime.tramposIO;
  if (!io) return;
  io.to(`missao:${missaoId}`).emit(evento, dados);
}

export function emitirMapaGlobal(evento: string, dados: any) {
  const io = runtime.tramposIO;
  if (!io) return;
  io.emit(evento, dados);
}
