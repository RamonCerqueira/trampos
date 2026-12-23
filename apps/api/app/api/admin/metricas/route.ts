import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 60, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['ADMIN']);

    const [
      totalUsuarios,
      usuariosAtivos,
      usuariosVerificados,
      kycPendentes,
      missoesAbertas,
      missoesConcluidas,
      missoesEmDisputa,
      denunciasAbertas,
      agregadoPagamentos,
    ] = await Promise.all([
      clientePrisma.usuario.count(),
      clientePrisma.usuario.count({ where: { ativo: true } }),
      clientePrisma.usuario.count({ where: { verificado: true } }),
      clientePrisma.usuario.count({ where: { verificacaoStatus: 'PENDING' } }),
      clientePrisma.missao.count({ where: { status: 'ABERTA' } }),
      clientePrisma.missao.count({ where: { status: 'CONCLUIDA' } }),
      clientePrisma.missao.count({ where: { status: 'EM_DISPUTA' } }),
      clientePrisma.relatorioDenuncia.count({ where: { status: 'ABERTO' } }),
      clientePrisma.pagamento.aggregate({
        where: { status: 'PAGO' },
        _sum: {
          valor: true,
          taxaPlataforma: true,
          valorLiquido: true,
        },
        _count: { id: true },
      }),
    ]);

    return NextResponse.json(
      {
        usuarios: {
          total: totalUsuarios,
          ativos: usuariosAtivos,
          verificados: usuariosVerificados,
          kycPendentes,
        },
        missoes: {
          abertas: missoesAbertas,
          concluidas: missoesConcluidas,
          emDisputa: missoesEmDisputa,
        },
        denunciasAbertas,
        financeiro: {
          pagamentosLiquidados: agregadoPagamentos._count.id,
          gmvTotal: Number((agregadoPagamentos._sum.valor ?? 0).toFixed(2)),
          receitaComissoes: Number((agregadoPagamentos._sum.taxaPlataforma ?? 0).toFixed(2)),
          valorRepassadoExecutores: Number((agregadoPagamentos._sum.valorLiquido ?? 0).toFixed(2)),
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    const status = err?.message?.includes('permissão') ? 403 : err?.message?.includes('autenticado') ? 401 : 400;
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao carregar métricas.' }, { status });
  }
}
