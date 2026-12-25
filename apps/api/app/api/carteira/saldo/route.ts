import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);
    const carteira = await clientePrisma.carteiraUsuario.findUnique({ where: { usuarioId: usuario.sub } });
    return NextResponse.json(
      {
        saldo: carteira?.saldo ?? 0,
        chavePix: carteira?.chavePix ?? '',
        saqueAutomatico: carteira?.saqueAutomatico ?? false,
      },
      { status: 200 }
    );
  } catch (err) {
    return responderErroConsulta(err);
  }
}


