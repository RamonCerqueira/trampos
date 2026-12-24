import express from 'express';
import { createServer } from 'http';
import next from 'next';
import { inicializarSocket } from './infraestrutura/websocket/servidorSocket';
import { configurarEventos } from './eventos/configurarEventos';
import { logger } from './infraestrutura/logs/logger';

const port = parseInt(process.env.API_PORT || '3815', 10);
const dev = process.env.NODE_ENV !== 'production';

console.log('🚀 Iniciando Servidor API...');
console.log('Porta:', port);
console.log('Modo Dev:', dev);

const app = next({ dev, dir: '.' });
const handle = app.getRequestHandler();

console.log('⏳ Preparando Next.js...');
app.prepare().then(() => {
  console.log('✅ Next.js Preparado. Configurando Express...');
  const server = express();
  const httpServer = createServer(server);

  // Middlewares
  const cors = require('cors');
  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  server.use(cors({
    origin: (origin: string | undefined, callback: any) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.match(/^http:\/\/192\.168\./)
      ) {
        callback(null, true);
      } else {
        logger.warn('Origem bloqueada pelo CORS', { origin, allowedOrigins });
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true
  }));

  // Inicializar WebSocket e Eventos
  inicializarSocket(httpServer);
  configurarEventos();

  // Next.js request handling
  server.use((req, res) => {
    return handle(req, res);
  });

  console.log(`📡 Tentando ouvir na porta ${port}...`);
  httpServer.listen(port, () => {
    console.log(`✅ Servidor API ONLINE em http://localhost:${port}`);
    logger.info(`> API e WebSocket prontos em http://localhost:${port}`);
  });
}).catch((err) => {
  console.error('❌ Erro Fatal ao iniciar API:', err);
  process.exit(1);
});
