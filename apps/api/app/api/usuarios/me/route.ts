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

    const [perfil, usuarioDb] = await Promise.all([
      prisma.perfilUsuario.findUnique({ where: { usuarioId: usuario.id } }),
      prisma.usuario.findUnique({
        where: { id: usuario.id },
        select: {
          latitude: true,
          longitude: true,
          raioTrabalhoKm: true,
          modoTransporte: true,
          ultimaLocalizacaoEm: true,
          verificacaoStatus: true,
        },
      }),
    ]);

    return NextResponse.json(
      {
        id: usuario.id,
        nome: usuario.props.nome,
        email: usuario.props.email,
        tipo: usuario.props.tipo,
        reputacao: usuario.props.reputacao,
        nivel: usuario.props.nivel,
        verificado: usuario.props.verificado,
        verificacaoStatus: usuarioDb?.verificacaoStatus ?? 'IDLE',
        ativo: usuario.props.ativo,
        bio: perfil?.bio || '',
        fotoUrl: perfil?.fotoUrl || '',
        bannerUrl: perfil?.bannerUrl || '',
        endereco: perfil?.endereco || '',
        latitude: usuarioDb?.latitude ?? null,
        longitude: usuarioDb?.longitude ?? null,
        raioTrabalhoKm: usuarioDb?.raioTrabalhoKm ?? 15,
        modoTransporte: usuarioDb?.modoTransporte ?? 'MOTO_CARRO',
        ultimaLocalizacaoEm: usuarioDb?.ultimaLocalizacaoEm ?? null,
        stats: {
          missoesConcluidas: 0,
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

