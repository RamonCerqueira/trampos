import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { repositorioMissoes } from '@/modulos/missoes/interface/instancias';

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req);
    const { id } = await ctx.params;
    const missao = await repositorioMissoes.buscarPorId(id);
    if (!missao) {
      return NextResponse.json({ mensagem: 'Missão não encontrada.' }, { status: 404 });
    }

    return NextResponse.json(missao, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

