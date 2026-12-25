import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);
    const apenasNaoLidas = new URL(req.url).searchParams.get('naoLidas') === 'true';

    const notificacoes = await clientePrisma.notificacao.findMany({
      where: { usuarioId: usuario.sub, lida: apenasNaoLidas ? false : undefined },
      orderBy: { criadoEm: 'desc' },
      take: 50,
    });

    return NextResponse.json(notificacoes, { status: 200 });
  } catch (err) {
    return responderErroConsulta(err);
  }
}


