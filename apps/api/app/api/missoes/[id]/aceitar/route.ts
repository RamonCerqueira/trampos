import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { configurarEventos } from '@/eventos/configurarEventos';
import { aceitarMissaoUseCase } from '@/modulos/missoes/interface/instancias';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    configurarEventos();
    aplicarRateLimit(req, { maximo: 60, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['EXECUTOR', 'ADMIN']);
    const { id } = await ctx.params;

    await aceitarMissaoUseCase.executar({ missaoId: id, executorId: usuario.sub });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}
