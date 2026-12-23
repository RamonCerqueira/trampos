import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';

// GET /api/admin/verificacoes - Listar usuários aguardando verificação
export async function GET(req: NextRequest) {
  try {
    const auth = obterUsuarioAutenticado(req);
    // Verificar se é ADMIN (idealmente via middleware, mas aqui fazemos o check manual p/ segurança extra)
    const admin = await prisma.usuario.findUnique({ where: { id: auth.sub } });
    if (!admin || admin.tipo !== 'ADMIN') {
      return NextResponse.json({ mensagem: 'Acesso restrito a administradores.' }, { status: 403 });
    }

    const pendentes = await prisma.usuario.findMany({
      where: { verificacaoStatus: 'PENDING' },
      select: {
        id: true,
        nome: true,
        email: true,
        documentoUrl: true,
        selfieUrl: true,
        criadoEm: true,
        tipo: true,
        verificacaoStatus: true
      },
      orderBy: { criadoEm: 'asc' }
    });

    return NextResponse.json(pendentes);
  } catch (err: any) {
    return NextResponse.json({ mensagem: err.message }, { status: 500 });
  }
}
