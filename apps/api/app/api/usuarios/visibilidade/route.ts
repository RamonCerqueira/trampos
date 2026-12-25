import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
export async function GET(req: NextRequest) {
  try {
    const usuarioId = obterUsuarioAutenticado(req).sub;
    const pref = await db.preferenciaPublica.findUnique({
      where: { usuarioId },
    });
    const lista = await db.bloqueio.findMany({
      where: { autorId: usuarioId },
      select: { alvoId: true },
    });
    return NextResponse.json({
      tipo: obterUsuarioAutenticado(req).tipo,
      apelido: pref?.apelido ?? '',
      disponivel: pref?.disponivel ?? true,
      visivel: pref?.visivel ?? true,
      especialidades: pref?.especialidades ?? '',
      usuarioId,
      bloqueados: lista.map((x) => x.alvoId),
    });
  } catch (e) {
    return responderErroConsulta(e);
  }
}
export async function PATCH(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuarioId = obterUsuarioAutenticado(req).sub;
    const body = await req.json();
    if (body.alvoId) {
      const { alvoId, bloquear } = z
        .object({ alvoId: z.string().uuid(), bloquear: z.boolean() })
        .parse(body);
      if (alvoId === usuarioId)
        return NextResponse.json(
          { mensagem: 'Perfil inválido.' },
          { status: 400 },
        );
      const dados = { autorId: usuarioId, alvoId };
      if (bloquear)
        await db.bloqueio.upsert({
          where: { autorId_alvoId: dados },
          create: dados,
          update: {},
        });
      else await db.bloqueio.deleteMany({ where: dados });
      return NextResponse.json({ bloquear });
    }
    const dados = z
      .object({
        visivel: z.boolean(),
        disponivel: z.boolean().optional(),
        apelido: z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^(?:[a-z0-9][a-z0-9-]{1,28}[a-z0-9])?$/)
          .transform((x) => x || null)
          .optional(),
        especialidades: z.string().trim().max(180),
      })
      .parse(body);
    await db.preferenciaPublica.upsert({
      where: { usuarioId },
      update: dados,
      create: { usuarioId, ...dados },
    });
    return NextResponse.json(dados);
  } catch (e) {
    if ((e as any)?.code === 'P2002')
      return NextResponse.json(
        { mensagem: 'Endereço já utilizado.' },
        { status: 409 },
      );
    return e instanceof z.ZodError
      ? NextResponse.json({ mensagem: 'Dados inválidos.' }, { status: 400 })
      : responderErroConsulta(e);
  }
}
