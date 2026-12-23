import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { repositorioUsuarios } from '@/modulos/usuarios/interface/instancias';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['ADMIN']);

    const { id } = await ctx.params;
    await repositorioUsuarios.definirAtivo(id, false);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

