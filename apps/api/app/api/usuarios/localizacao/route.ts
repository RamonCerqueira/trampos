import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

const schemaLocalizacao = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  raioTrabalhoKm: z.number().int().min(1).max(150).optional(),
  modoTransporte: z.enum(['MOTO_CARRO', 'BICICLETA', 'A_PE']).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 60, janelaMs: 60_000 });
    const token = obterUsuarioAutenticado(req);
    const body = await req.json();
    const dados = schemaLocalizacao.parse(body);

    const atualizado = await clientePrisma.usuario.update({
      where: { id: token.sub },
      data: {
        latitude: dados.latitude,
        longitude: dados.longitude,
        ultimaLocalizacaoEm: new Date(),
        ...(dados.raioTrabalhoKm !== undefined ? { raioTrabalhoKm: dados.raioTrabalhoKm } : {}),
        ...(dados.modoTransporte !== undefined ? { modoTransporte: dados.modoTransporte } : {}),
      },
      select: {
        id: true,
        latitude: true,
        longitude: true,
        raioTrabalhoKm: true,
        modoTransporte: true,
        ultimaLocalizacaoEm: true,
      },
    });

    return NextResponse.json(atualizado, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao atualizar localização.' }, { status: 400 });
  }
}
