import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);
    const carteira = await clientePrisma.carteiraUsuario.findUnique({ where: { usuarioId: usuario.sub } });
    if (!carteira) return NextResponse.json([], { status: 200 });

    const transacoes = await clientePrisma.transacaoCarteira.findMany({
      where: { carteiraId: carteira.id },
      orderBy: { criadoEm: 'desc' },
      take: 50,
    });
    return NextResponse.json(transacoes, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}


