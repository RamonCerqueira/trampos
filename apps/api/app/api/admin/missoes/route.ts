import { NextRequest, NextResponse } from 'next/server';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(req: NextRequest) {
  try {
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['ADMIN']);

    const url = new URL(req.url);
    const status = url.searchParams.get('status') || undefined;

    const missoes = await clientePrisma.missao.findMany({
      where: status && status !== 'TODAS' ? { status: status as any } : undefined,
      include: {
        cliente: { select: { id: true, nome: true, email: true } },
        executor: { select: { id: true, nome: true, email: true } },
        categoria: { select: { id: true, nome: true } },
        provas: { select: { id: true, url: true, tipo: true, latitude: true, longitude: true, capturadoEm: true } },
      },
      orderBy: { criadoEm: 'desc' },
      take: 100,
    });

    return NextResponse.json(missoes);
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Acesso negado.' }, { status: 403 });
  }
}
