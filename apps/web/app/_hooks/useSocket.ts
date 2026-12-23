'use client';

import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import Cookies from 'js-cookie';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3815';

export function useSocket(usuarioId?: string) {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!usuarioId) return;

    const token = Cookies.get('token');
    const novoSocket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
    });

    novoSocket.on('connect', () => {
      novoSocket.emit('entrar', usuarioId);
    });

    setSocket(novoSocket);

    return () => {
      novoSocket.disconnect();
    };
  }, [usuarioId]);

  return socket;
}
