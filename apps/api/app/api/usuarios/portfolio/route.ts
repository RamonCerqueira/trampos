import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import {
  obterUsuarioAutenticado,
  ErroSemPermissao,
} from '@/middlewares/autenticacao';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { responderErroConsulta } from '@/middlewares/responderErroConsulta';

async function agente(req: NextRequest) {
  const id = obterUsuarioAutenticado(req).sub;
  if (
    !(await db.usuario.findFirst({
      where: { id, ativo: true, tipo: 'EXECUTOR' },
      select: { id: true },
    }))
  )
    throw new ErroSemPermissao();
  return id;
}
const falha = (mensagem: string, status = 400) =>
  NextResponse.json({ mensagem }, { status });
export async function GET(req: NextRequest) {
  try {
    const autorId = await agente(req);
    const id = req.nextUrl.searchParams.get('id');
    if (id) {
      const foto = await db.fotoTrabalho.findFirst({ where: { id, autorId } });
      if (!foto) return falha('Foto indisponível.', 404);
      return new NextResponse(new Uint8Array(foto.imagem), {
        headers: {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'private, no-store',
        },
      });
    }
    return NextResponse.json(
      await db.fotoTrabalho.findMany({
        where: { autorId },
        select: { id: true, legenda: true },
        orderBy: { criadoEm: 'desc' },
      }),
    );
  } catch (e) {
    return responderErroConsulta(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 15, janelaMs: 60000 });
    const autorId = await agente(req);
    const form = await req.formData();
    const file = form.get('foto'),
      legenda = String(form.get('legenda') || '').trim();
    if (
      !file ||
      typeof file === 'string' ||
      file.size > 8000000 ||
      !file.size ||
      !legenda ||
      legenda.length > 140
    )
      return falha('Informe uma legenda e uma imagem de até 8 MB.');
    const img = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 32000000,
    });
    const info = await img.metadata().catch(() => null);
    if (!info?.format || !['jpeg', 'png', 'webp'].includes(info.format))
      return falha('Envie uma imagem JPG, PNG ou WEBP.');
    const imagem = await img
      .rotate()
      .resize(1440, 1440, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
    const item = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM usuarios WHERE id=${autorId} FOR UPDATE`;
      if ((await tx.fotoTrabalho.count({ where: { autorId } })) >= 12)
        return null;
      return tx.fotoTrabalho.create({
        data: { autorId, legenda, imagem },
        select: { id: true, legenda: true },
      });
    });
    return item
      ? NextResponse.json(item, { status: 201 })
      : falha('O portfólio comporta 12 fotos. Remova uma antes de continuar.');
  } catch (e) {
    return responderErroConsulta(e);
  }
}
export async function DELETE(req: NextRequest) {
  try {
    const autorId = await agente(req);
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return falha('Selecione uma foto.');
    const result = await db.fotoTrabalho.deleteMany({ where: { autorId, id } });
    return result.count
      ? NextResponse.json({ ok: true })
      : falha('Foto indisponível.', 404);
  } catch (e) {
    return responderErroConsulta(e);
  }
}
