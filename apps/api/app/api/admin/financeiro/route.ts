import { NextRequest, NextResponse } from 'next/server';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { round2 } from '@/modulos/missoes/dominio/calcularPrecificacaoMissao';

export async function GET(req: NextRequest) {
  try {
    const admin = obterUsuarioAutenticado(req);
    exigirTipo(admin, ['ADMIN']);

    const [pagamentos, saques, logs] = await Promise.all([
      clientePrisma.pagamento.findMany({
        include: { missao: { select: { id: true, titulo: true, tipoOperacao: true } } },
        orderBy: { criadoEm: 'desc' },
        take: 50,
      }),
      clientePrisma.transacaoCarteira.findMany({
        where: { tipo: 'SAQUE' },
        include: {
          carteira: {
            include: { usuario: { select: { id: true, nome: true, email: true } } },
          },
        },
        orderBy: { criadoEm: 'desc' },
        take: 50,
      }),
      clientePrisma.logAdmin.findMany({
        orderBy: { criadoEm: 'desc' },
        take: 50,
      }),
    ]);

    const totalComissoes = round2(pagamentos.reduce((s, p) => s + (p.taxaPlataforma || 0), 0));
    const totalMargemEntrega = round2(pagamentos.reduce((s, p) => s + (p.margemEntrega || 0), 0));
    const receitaTotal = round2(
      pagamentos.reduce((s, p) => s + (p.receitaTotalSistema || (p.taxaPlataforma || 0) + (p.margemEntrega || 0)), 0)
    );

    return NextResponse.json({
      resumo: { totalComissoes, totalMargemEntrega, receitaTotal },
      pagamentos,
      saques,
      logs,
    });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Acesso negado.' }, { status: 403 });
  }
}
