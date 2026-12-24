import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const usuario = await clientePrisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        tipo: true,
        reputacao: true,
        nivel: true,
        verificado: true,
        criadoEm: true,
        perfil: {
          select: {
            bio: true,
            fotoUrl: true,
            bannerUrl: true,
            cidade: true,
            estado: true,
          },
        },
        avaliacoesRecebidas: {
          select: {
            id: true,
            nota: true,
            comentario: true,
            criadoEm: true,
            avaliador: { select: { id: true, nome: true } },
          },
          orderBy: { criadoEm: 'desc' },
          take: 20,
        },
      },
    });

    if (!usuario) {
      return NextResponse.json({ mensagem: 'Usuário não encontrado.' }, { status: 404 });
    }

    const [missoesConcluidas, missoesPublicadas] = await Promise.all([
      clientePrisma.missao.count({
        where: { executorId: id, status: 'CONCLUIDA' },
      }),
      clientePrisma.missao.count({
        where: { clienteId: id },
      }),
    ]);

    return NextResponse.json({
      id: usuario.id,
      nome: usuario.nome,
      tipo: usuario.tipo,
      reputacao: usuario.reputacao,
      nivel: usuario.nivel,
      verificado: usuario.verificado,
      criadoEm: usuario.criadoEm,
      bio: usuario.perfil?.bio || '',
      fotoUrl: usuario.perfil?.fotoUrl || '',
      cidade: usuario.perfil?.cidade || '',
      estado: usuario.perfil?.estado || '',
      stats: {
        missoesConcluidas,
        missoesPublicadas,
        totalAvaliacoes: usuario.avaliacoesRecebidas.length,
      },
      avaliacoes: usuario.avaliacoesRecebidas,
    });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao carregar perfil.' }, { status: 400 });
  }
}
