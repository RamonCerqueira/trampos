import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { criarAvaliacaoUseCase } from '@/modulos/avaliacoes/interface/instancias';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { configurarEventos } from '@/eventos/configurarEventos';

export async function POST(req: NextRequest) {
  try {
    configurarEventos();
    aplicarRateLimit(req, { maximo: 20, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const body = await req.json();

    const resultado = await criarAvaliacaoUseCase.executar({
      ...body,
      avaliadorId: usuario.sub,
    });

    await publicarEvento({
      nome: EVENTOS.usuarioAvaliado,
      ocorridoEm: new Date(),
      dados: { 
        avaliadoId: body.avaliadoId, 
        avaliadorId: usuario.sub, 
        missaoId: body.missaoId,
        nota: body.nota
      },
    });

    return NextResponse.json(resultado, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

