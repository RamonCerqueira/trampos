import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';

// POST /api/missoes/[id]/provas - Enviar evidência de conclusão
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  try {
    const usuario = obterUsuarioAutenticado(req);
    const { url, tipo, comentario, latitude, longitude } = await req.json();

    const missao = await prisma.missao.findUnique({ where: { id: params.id } });
    if (!missao) return NextResponse.json({ mensagem: 'Missão não encontrada.' }, { status: 404 });

    if (missao.executorId !== usuario.sub) {
      return NextResponse.json({ mensagem: 'Apenas o executor designado pode enviar provas.' }, { status: 403 });
    }

    const hasCoords = typeof latitude === 'number' && Number.isFinite(latitude) && typeof longitude === 'number' && Number.isFinite(longitude);

    const prova = await prisma.provaMissao.create({
      data: {
        missaoId: params.id,
        url,
        tipo: tipo || 'FOTO',
        comentario,
        ...(hasCoords ? { latitude, longitude, capturadoEm: new Date() } : {}),
      }
    });

    return NextResponse.json(prova, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err.message }, { status: 500 });
  }
}

// GET /api/missoes/[id]/provas - Listar provas da missão
export async function GET(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  try {
    const u=obterUsuarioAutenticado(req);const m=await prisma.missao.findUnique({where:{id:params.id}});if(!m||u.tipo!=='ADMIN'&&![m.clienteId,m.executorId].includes(u.sub))return NextResponse.json([]);
const provas = await prisma.provaMissao.findMany({
      where: { missaoId: params.id },
      orderBy: { criadoEm: 'desc' }
    });
    return NextResponse.json(provas);
  } catch (err: any) {
    return NextResponse.json({ mensagem: err.message }, { status: 500 });
  }
}
