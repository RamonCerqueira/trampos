import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { submeterDocumentoUseCase } from '@/modulos/usuarios/interface/instancias';

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 5, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const body = await req.json();

    const resultado = await submeterDocumentoUseCase.executar({
      ...body,
      usuarioId: usuario.sub,
    });

    return NextResponse.json(resultado, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}
