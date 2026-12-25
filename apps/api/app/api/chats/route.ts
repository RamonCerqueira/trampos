import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);

    const chats = await clientePrisma.chat.findMany({
      where: {
        OR: [{ clienteId: usuario.sub }, { executorId: usuario.sub }],
      },
      orderBy: { criadoEm: 'desc' },
      include: {
        missao: { select: { id: true, titulo: true, status: true } },
        cliente: { select: { id: true, nome: true } },
        executor: { select: { id: true, nome: true } },
        mensagens: {
          orderBy: { criadoEm: 'desc' },
          take: 1,
        }
      },
      take: 50,
    });

    return NextResponse.json(chats, { status: 200 });
  } catch (err) {
    return responderErroConsulta(err);
  }
}

