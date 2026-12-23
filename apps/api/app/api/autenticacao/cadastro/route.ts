import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { logger } from '@/infraestrutura/logs/logger';
import { cadastrarUsuarioUseCase } from '@/modulos/autenticacao/interface/instancias';

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 20, janelaMs: 60_000 });
    const body = await req.json();
    const resultado = await cadastrarUsuarioUseCase.executar(body);
    return NextResponse.json(resultado, { status: 201 });
  } catch (err: any) {
    logger.warn('Falha no cadastro', { erro: err?.message });
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}


