import { NextRequest } from 'next/server';

type Bucket = {
  janelaInicioMs: number;
  contagem: number;
};

const buckets = new Map<string, Bucket>();

export class ErroRateLimit extends Error {
  constructor() {
    super('Muitas requisições. Tente novamente em instantes.');
  }
}

export function aplicarRateLimit(req: NextRequest, opts?: { maximo?: number; janelaMs?: number }) {
  const maximo = opts?.maximo ?? 60;
  const janelaMs = opts?.janelaMs ?? 60_000;

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'desconhecido';

  const chave = `${ip}:${req.nextUrl.pathname}`;
  const agora = Date.now();

  const existente = buckets.get(chave);
  if (!existente || agora - existente.janelaInicioMs >= janelaMs) {
    buckets.set(chave, { janelaInicioMs: agora, contagem: 1 });
    return;
  }

  existente.contagem += 1;
  if (existente.contagem > maximo) {
    throw new ErroRateLimit();
  }
}

