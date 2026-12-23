import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { basename, extname, join } from 'path';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
};

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|mp4|pdf)$/i;

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ nome: string }> }
) {
  try {
    const usuario = obterUsuarioAutenticado(req);
    const { nome } = await ctx.params;
    const safeName = basename(nome);

    if (!SAFE_FILENAME_REGEX.test(safeName)) {
      return NextResponse.json({ mensagem: 'Nome de arquivo inválido.' }, { status: 400 });
    }

    const isAdmin = usuario.tipo === 'ADMIN';
    const isOwner = safeName.startsWith(`${usuario.sub}_`);

    if (!isAdmin && !isOwner) {
      // Verifica se o arquivo é uma prova de missão em que o usuário é cliente ou executor
      const provaAutorizada = await clientePrisma.provaMissao.findFirst({
        where: {
          url: `/api/arquivos/${safeName}`,
          missao: {
            OR: [{ clienteId: usuario.sub }, { executorId: usuario.sub }],
          },
        },
        select: { id: true },
      });

      if (!provaAutorizada) {
        return NextResponse.json({ mensagem: 'Acesso negado a este arquivo.' }, { status: 403 });
      }
    }

    const uploadDir = process.env.STORAGE_DIR
      ? join(process.env.STORAGE_DIR, 'uploads')
      : join(process.cwd(), 'storage', 'uploads');

    const filePath = join(uploadDir, safeName);
    const data = await readFile(filePath);
    const contentType = MIME_BY_EXT[extname(safeName).toLowerCase()] ?? 'application/octet-stream';

    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return NextResponse.json({ mensagem: 'Arquivo não encontrado.' }, { status: 404 });
    }
    const status = err?.message?.includes('Token') || err?.message?.includes('autenticado') ? 401 : 500;
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao carregar arquivo.' }, { status });
  }
}
