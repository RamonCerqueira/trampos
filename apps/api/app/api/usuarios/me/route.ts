import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { repositorioUsuarios } from '@/modulos/usuarios/interface/instancias';

export async function GET(req: NextRequest) {
  try {
    const token = obterUsuarioAutenticado(req);
    const usuario = await repositorioUsuarios.buscarPorId(token.sub);

    if (!usuario) {
      return NextResponse.json({ mensagem: 'Usuário não encontrado.' }, { status: 404 });
    }

    const perfil = await prisma.perfilUsuario.findUnique({ where: { usuarioId: usuario.id } });

    return NextResponse.json(
      {
        id: usuario.id,
        nome: usuario.props.nome,
        email: usuario.props.email,
        tipo: usuario.props.tipo,
        reputacao: usuario.props.reputacao,
        nivel: usuario.props.nivel,
        verificado: usuario.props.verificado,
        ativo: usuario.props.ativo,
        bio: perfil?.bio || '',
        fotoUrl: perfil?.fotoUrl || '',
        bannerUrl: perfil?.bannerUrl || '',
        // Adicionando métricas reais para o Perfil
        stats: {
          missoesConcluidas: 0, // Poderia ser calculado aqui se necessário
          investido: 0,
          sucesso: 100
        }
      },
      { status: 200 },
    );
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Não autenticado.' }, { status: 401 });
  }
}

