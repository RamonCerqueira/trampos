import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { repositorioUsuarios } from '@/modulos/usuarios/interface/instancias';

const schemaAtualizarPerfil = z.object({
  nome: z.string().min(2).max(120).optional(),
  telefone: z.string().max(30).optional().nullable(),
  bio: z.string().max(600).optional().nullable(),
  fotoUrl: z.string().max(500).optional().nullable(),
  bannerUrl: z.string().max(500).optional().nullable(),
  endereco: z.string().max(255).optional().nullable(),
  cidade: z.string().max(120).optional().nullable(),
  estado: z.string().max(60).optional().nullable(),
  cep: z.string().max(15).optional().nullable(),
  raioTrabalhoKm: z.number().int().min(1).max(150).optional(),
  modoTransporte: z.enum(['MOTO_CARRO', 'BICICLETA', 'A_PE']).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const token = obterUsuarioAutenticado(req);
    const usuario = await repositorioUsuarios.buscarPorId(token.sub);

    if (!usuario) {
      return NextResponse.json({ mensagem: 'Usuário não encontrado.' }, { status: 404 });
    }

    const [concluidas,publicadas,avaliacoes]=await Promise.all([
    prisma.missao.count({where:{executorId:usuario.id,status:'CONCLUIDA'}}),
    prisma.missao.count({where:{clienteId:usuario.id}}),
    prisma.avaliacao.aggregate({where:{avaliadoId:usuario.id},_avg:{nota:true},_count:true})
    ]);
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
        reputacao: avaliacoes._avg.nota??0,
        nivel: usuario.props.nivel,
        verificado: usuario.props.verificado,
        verificacaoStatus: usuarioDb?.verificacaoStatus ?? 'IDLE',
        ativo: usuario.props.ativo,
        bio: perfil?.bio || '',
        fotoUrl: perfil?.fotoUrl || '',
        bannerUrl: perfil?.bannerUrl || '',
        endereco: perfil?.endereco || '',
        cidade: perfil?.cidade || '',
        estado: perfil?.estado || '',
        cep: perfil?.cep || '',
        telefone: usuario.props.telefone || '',
        latitude: usuarioDb?.latitude ?? null,
        longitude: usuarioDb?.longitude ?? null,
        raioTrabalhoKm: usuarioDb?.raioTrabalhoKm ?? 15,
        modoTransporte: usuarioDb?.modoTransporte ?? 'MOTO_CARRO',
        ultimaLocalizacaoEm: usuarioDb?.ultimaLocalizacaoEm ?? null,
        stats: {
          missoesConcluidas: concluidas, missoesPublicadas:publicadas, totalAvaliacoes:avaliacoes._count,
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

export async function PATCH(req: NextRequest) {
  try {
    const token = obterUsuarioAutenticado(req);
    const body = await req.json();
    const dados = schemaAtualizarPerfil.parse(body);

    const usuarioAtualizado = await prisma.$transaction(async (tx) => {
      const u = await tx.usuario.update({
        where: { id: token.sub },
        data: {
          ...(dados.nome !== undefined ? { nome: dados.nome } : {}),
          ...(dados.telefone !== undefined ? { telefone: dados.telefone } : {}),
          ...(dados.cep !== undefined ? { cep: dados.cep } : {}),
          ...(dados.raioTrabalhoKm !== undefined ? { raioTrabalhoKm: dados.raioTrabalhoKm } : {}),
          ...(dados.modoTransporte !== undefined ? { modoTransporte: dados.modoTransporte } : {}),
        },
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          tipo: true,
          reputacao: true,
          nivel: true,
          verificado: true,
          verificacaoStatus: true,
          raioTrabalhoKm: true,
          modoTransporte: true,
          latitude: true,
          longitude: true,
        },
      });

      const perfil = await tx.perfilUsuario.upsert({
        where: { usuarioId: token.sub },
        create: {
          usuarioId: token.sub,
          bio: dados.bio ?? undefined,
          fotoUrl: dados.fotoUrl ?? undefined,
          bannerUrl: dados.bannerUrl ?? undefined,
          endereco: dados.endereco ?? undefined,
          cidade: dados.cidade ?? undefined,
          estado: dados.estado ?? undefined,
          cep: dados.cep ?? undefined,
        },
        update: {
          ...(dados.bio !== undefined ? { bio: dados.bio } : {}),
          ...(dados.fotoUrl !== undefined ? { fotoUrl: dados.fotoUrl } : {}),
          ...(dados.bannerUrl !== undefined ? { bannerUrl: dados.bannerUrl } : {}),
          ...(dados.endereco !== undefined ? { endereco: dados.endereco } : {}),
          ...(dados.cidade !== undefined ? { cidade: dados.cidade } : {}),
          ...(dados.estado !== undefined ? { estado: dados.estado } : {}),
          ...(dados.cep !== undefined ? { cep: dados.cep } : {}),
        },
      });

      return {
        ...u,
        bio: perfil.bio || '',
        fotoUrl: perfil.fotoUrl || '',
        bannerUrl: perfil.bannerUrl || '',
        endereco: perfil.endereco || '',
        cidade: perfil.cidade || '',
        estado: perfil.estado || '',
        cep: perfil.cep || '',
      };
    });

    return NextResponse.json(usuarioAtualizado, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { mensagem: err?.message ?? 'Erro ao atualizar perfil.' },
      { status: 400 }
    );
  }
}

