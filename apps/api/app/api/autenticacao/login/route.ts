import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { logger } from '@/infraestrutura/logs/logger';
import { loginUseCase } from '@/modulos/autenticacao/interface/instancias';

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const body = await req.json();
    const resultado = await loginUseCase.executar(body);

    const res = NextResponse.json(resultado, { status: 200 });
    res.cookies.set('token', resultado.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err: any) {
    logger.warn('Falha no login', { erro: err?.message });
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}


