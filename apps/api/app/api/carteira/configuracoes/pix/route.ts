import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '@/infraestrutura/logs/logger';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';

const schemaPix = z.object({
  pixKey: z.string().trim().min(3, 'Chave PIX inválida.').max(140),
  saqueAutomatico: z.boolean().optional().default(false),
});

export async function PATCH(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 20, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const { pixKey, saqueAutomatico } = schemaPix.parse(await req.json());

    await prisma.carteiraUsuario.upsert({
      where: { usuarioId: usuario.sub },
      update: {
        chavePix: pixKey,
        saqueAutomatico,
      },
      create: {
        usuarioId: usuario.sub,
        saldo: 0,
        chavePix: pixKey,
        saqueAutomatico,
      },
    });

    logger.info('Configurações financeiras sincronizadas', { usuarioId: usuario.sub, saqueAutomatico });
    return NextResponse.json({ mensagem: 'Configurações sincronizadas com sucesso', chavePix: pixKey, saqueAutomatico });
  } catch (err: any) {
    logger.error('Erro ao salvar PIX', { erro: err?.message });
    const status = err instanceof z.ZodError ? 400 : err?.message?.includes('autenticado') || err?.message?.includes('Token') ? 401 : 500;
    return NextResponse.json({ mensagem: err?.message ?? 'Erro interno no servidor' }, { status });
  }
}
