import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import {
  obterUsuarioAutenticado,
  ErroSemPermissao,
} from '@/middlewares/autenticacao';
import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
import { bloqueado } from '@/middlewares/contato';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
async function cliente(req: NextRequest) {
  aplicarRateLimit(req);
  const id = obterUsuarioAutenticado(req).sub;
  if (
    !(await db.usuario.findFirst({
      where: { id, ativo: true, tipo: 'CLIENTE' },
      select: { id: true },
    }))
  )
    throw new ErroSemPermissao();
  return id;
}
export async function GET(req: NextRequest) {
  try {
    const clienteId = await cliente(req);
    const registros = await db.agenteFavorito.findMany({
      where: { clienteId },
      orderBy: { criadoEm: 'desc' },
    });
    const ids = registros.map((r) => r.agenteId);
    const [usuarios, prefs, vetos] = await Promise.all([
      db.usuario.findMany({
        where: { id: { in: ids }, ativo: true, tipo: 'EXECUTOR' },
        select: { id: true, nome: true },
      }),
      db.preferenciaPublica.findMany({ where: { usuarioId: { in: ids } } }),
      db.bloqueio.findMany({
        where: { OR: [{ autorId: clienteId }, { alvoId: clienteId }] },
      }),
    ]);
    const lista = ids.flatMap((id) => {
      const u = usuarios.find((u) => u.id === id),
        p = prefs.find((p) => p.usuarioId === id);
      return u &&
        p?.visivel !== false &&
        !vetos.some((v) => v.autorId === id || v.alvoId === id)
        ? [
            {
              ...u,
              disponivel: p?.disponivel ?? true,
              especialidades: p?.especialidades || '',
            },
          ]
        : [];
    });
    return NextResponse.json(lista, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (e) {
    return responderErroConsulta(e);
  }
}
export async function PATCH(req: NextRequest) {
  try {
    const clienteId = await cliente(req);
    const { agenteId, salvar } = await req.json();
    if (
      typeof agenteId !== 'string' ||
      !agenteId ||
      typeof salvar !== 'boolean'
    )
      return NextResponse.json(
        { mensagem: 'Seleção inválida.' },
        { status: 400 },
      );
    const dados = { clienteId, agenteId };
    if (salvar) {
      if (
        !(await db.usuario.findFirst({
          where: { id: agenteId, ativo: true, tipo: 'EXECUTOR' },
          select: { id: true },
        })) ||
        (await bloqueado(clienteId, agenteId)) ||
        (
          await db.preferenciaPublica.findUnique({
            where: { usuarioId: agenteId },
          })
        )?.visivel === false
      )
        throw new ErroSemPermissao();
      await db.agenteFavorito.upsert({
        where: { clienteId_agenteId: dados },
        create: dados,
        update: {},
      });
    } else await db.agenteFavorito.deleteMany({ where: dados });
    return NextResponse.json({ salvar });
  } catch (e) {
    return responderErroConsulta(e);
  }
}
