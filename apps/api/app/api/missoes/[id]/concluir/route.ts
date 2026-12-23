import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { configurarEventos } from '@/eventos/configurarEventos';
import { concluirMissaoUseCase } from '@/modulos/missoes/interface/instancias';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    configurarEventos();
    aplicarRateLimit(req, { maximo: 60, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const { id } = await ctx.params;
    await concluirMissaoUseCase.executar({ missaoId: id, usuarioId: usuario.sub });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}
