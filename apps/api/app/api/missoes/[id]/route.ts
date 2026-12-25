import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { repositorioMissoes } from '@/modulos/missoes/interface/instancias';

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    aplicarRateLimit(req);
    const { id } = await ctx.params;
    const missao = await repositorioMissoes.buscarPorId(id);
    if (!missao) {
      return NextResponse.json(
        { mensagem: 'Missão não encontrada.' },
        { status: 404 },
      );
    }

    let viewer;
    try {
      viewer = obterUsuarioAutenticado(req);
    } catch {}
    const props = { ...missao.props };
    const membro =
      viewer &&
      (viewer.tipo === 'ADMIN' ||
        viewer.sub === props.clienteId ||
        viewer.sub === props.executorId);
    if (
      !membro &&
      props.exclusivaParaId &&
      viewer?.sub !== props.exclusivaParaId
    )
      return NextResponse.json(
        { mensagem: 'Missão indisponível.' },
        { status: 404 },
      );
    if (!membro) {
      for (const campo of [
        'numero',
        'complemento',
        'referencia',
        'contatoNome',
        'contatoTel',
        'endereco',
        'valorTotalCobrado',
      ] as const)
        delete props[campo];
      if (props.latitude != null)
        props.latitude = Number(props.latitude.toFixed(2));
      if (props.longitude != null)
        props.longitude = Number(props.longitude.toFixed(2));
    }
    return NextResponse.json(
      {
        ...missao,
        ...props,
        props,
        provas: membro ? (missao as any).provas : [],
      },
      { status: 200 },
    );
  } catch (err: any) {
    return NextResponse.json(
      { mensagem: err?.message ?? 'Erro inesperado.' },
      { status: 400 },
    );
  }
}
