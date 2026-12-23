import { NextResponse } from 'next/server';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET() {
  try {
    const categorias = await clientePrisma.categoria.findMany({
      orderBy: { nome: 'asc' },
    });
    return NextResponse.json(categorias, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

