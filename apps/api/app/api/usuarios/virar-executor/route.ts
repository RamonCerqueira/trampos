import { NextRequest, NextResponse } from 'next/server';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function POST(req: NextRequest) {
  try {
    const token = obterUsuarioAutenticado(req);
    const usuario = await clientePrisma.usuario.findUnique({ where: { id: token.sub } });
    if (!usuario) {
      return NextResponse.json({ mensagem: 'Usuário não encontrado.' }, { status: 404 });
    }

    if (usuario.tipo === 'EXECUTOR' || usuario.tipo === 'ADMIN') {
      return NextResponse.json({ ok: true, tipo: usuario.tipo });
    }

    const atualizado = await clientePrisma.usuario.update({
      where: { id: usuario.id },
      data: { tipo: 'EXECUTOR' },
      select: { id: true, nome: true, tipo: true, verificado: true },
    });

    return NextResponse.json({ ok: true, usuario: atualizado });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao ativar perfil executor.' }, { status: 400 });
  }
}
