import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { cancelarMissaoUseCase } from '@/modulos/missoes/interface/instancias';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req, { maximo: 60, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const { id } = await ctx.params;
    await cancelarMissaoUseCase.executar({ missaoId: id, usuarioId: usuario.sub, tipoUsuario: usuario.tipo });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

