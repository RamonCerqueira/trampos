import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'application/pdf': 'pdf',
};

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 10, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ mensagem: 'Nenhum arquivo enviado.' }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { mensagem: 'Arquivo inválido ou excede o limite de 10 MB.' },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { mensagem: 'Tipo de arquivo não permitido. Use JPG, PNG, WEBP, MP4 ou PDF.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Armazenamento privado na VPS (fora de public/) para proteger documentos KYC e provas
    const uploadDir = process.env.STORAGE_DIR
      ? join(process.env.STORAGE_DIR, 'uploads')
      : join(process.cwd(), 'storage', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    const fileName = `${usuario.sub}_${randomUUID()}.${ext}`;
    const filePath = join(uploadDir, fileName);

    await writeFile(filePath, buffer);

    const protectedUrl = `/api/arquivos/${fileName}`;

    console.log(`[UPLOAD] Arquivo privado salvo: ${protectedUrl} por usuário ${usuario.sub}`);

    return NextResponse.json({
      url: protectedUrl,
      nome: file.name,
      tamanho: file.size,
      tipo: file.type,
    });
  } catch (err: any) {
    console.error('[UPLOAD_ERROR]', err);
    const status = err?.message?.includes('Token') || err?.message?.includes('autenticado') ? 401 : 500;
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao processar upload.' }, { status });
  }
}
