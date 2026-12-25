import { bloqueado } from '@/middlewares/contato';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { configurarEventos } from '@/eventos/configurarEventos';

const schema = z.object({ conteudo: z.string().min(1).max(2000) });

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);
    const { id } = await ctx.params;

    const chat = await clientePrisma.chat.findUnique({ where: { id } });
    if (!chat) return NextResponse.json({ mensagem: 'Chat não encontrado.' }, { status: 404 });
    if (chat.clienteId !== usuario.sub && chat.executorId !== usuario.sub) {
      return NextResponse.json({ mensagem: 'Sem permissão.' }, { status: 403 });
    }

    const mensagens = await clientePrisma.mensagem.findMany({
      where: { chatId: id },
      orderBy: { criadoEm: 'asc' },
      take: 200,
    });

    return NextResponse.json(mensagens, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    configurarEventos();
    aplicarRateLimit(req, { maximo: 120, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const { id } = await ctx.params;
    const body = schema.parse(await req.json());

    const chat = await clientePrisma.chat.findUnique({ where: { id } });
    if (!chat) return NextResponse.json({ mensagem: 'Chat não encontrado.' }, { status: 404 });
    if (chat.clienteId !== usuario.sub && chat.executorId !== usuario.sub) {
      return NextResponse.json({ mensagem: 'Sem permissão.' }, { status: 403 });
    }

    const destinatarioId = chat.clienteId === usuario.sub ? chat.executorId : chat.clienteId;

    if(await bloqueado(usuario.sub,destinatarioId))return NextResponse.json({mensagem:'Contato bloqueado.'},{status:403});
    const mensagem = await clientePrisma.mensagem.create({
      data: {
        chatId: id,
        remetenteId: usuario.sub,
        conteudo: body.conteudo,
      },
    });

    await publicarEvento({
      nome: EVENTOS.mensagemEnviada,
      ocorridoEm: new Date(),
      dados: { 
        chatId: id, 
        remetenteId: usuario.sub, 
        destinatarioId, 
        mensagemId: mensagem.id,
        mensagem: mensagem 
      },
    });

    return NextResponse.json(mensagem, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

