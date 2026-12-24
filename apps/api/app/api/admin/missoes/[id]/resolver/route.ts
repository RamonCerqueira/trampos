import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterConfiguracaoSistema, registrarLogAdmin } from '@/infraestrutura/configuracoes/obterConfiguracaoSistema';
import { round2 } from '@/modulos/missoes/dominio/calcularPrecificacaoMissao';

const schemaResolver = z.object({
  decisao: z.enum(['LIBERAR_EXECUTOR', 'ESTORNAR_CLIENTE']),
  motivo: z.string().min(3).max(500).optional(),
});

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = obterUsuarioAutenticado(req);
    exigirTipo(admin, ['ADMIN']);
    const { id } = await ctx.params;
    const { decisao, motivo } = schemaResolver.parse(await req.json());

    const missao = await clientePrisma.missao.findUnique({
      where: { id },
      include: { executor: { select: { id: true, verificado: true } } },
    });

    if (!missao) {
      return NextResponse.json({ mensagem: 'Missão não encontrada.' }, { status: 404 });
    }

    if (!['EM_DISPUTA', 'AGUARDANDO_APROVACAO', 'EM_EXECUCAO', 'ACEITA'].includes(missao.status)) {
      return NextResponse.json({ mensagem: 'Esta missão não pode ser mediada no status atual.' }, { status: 400 });
    }

    const config = await obterConfiguracaoSistema();

    if (decisao === 'ESTORNAR_CLIENTE') {
      const estorno = round2(
        missao.valorTotalCobrado > 0 ? missao.valorTotalCobrado : missao.valor + (missao.valorEntrega || 0)
      );

      await clientePrisma.$transaction(async (tx) => {
        const carteira = await tx.carteiraUsuario.upsert({
          where: { usuarioId: missao.clienteId },
          create: { usuarioId: missao.clienteId, saldo: estorno },
          update: { saldo: { increment: estorno } },
        });
        await tx.transacaoCarteira.create({
          data: {
            carteiraId: carteira.id,
            valor: estorno,
            tipo: 'ESTORNO',
            descricao: `Estorno por mediação admin: ${missao.titulo}`,
          },
        });
        await tx.missao.update({
          where: { id: missao.id },
          data: {
            status: 'CANCELADA',
            historico: {
              create: {
                statusAnterior: missao.status,
                statusNovo: 'CANCELADA',
                observacao: motivo || 'Estornado ao cliente pela administração.',
              },
            },
          },
        });
      });

      await registrarLogAdmin(admin.sub, 'ESTORNOU_DISPUTA', 'Missao', missao.id, { estorno, motivo });
      return NextResponse.json({ ok: true, decisao, estorno });
    }

    // LIBERAR_EXECUTOR
    if (!missao.executorId || !missao.executor) {
      return NextResponse.json({ mensagem: 'Esta missão não possui executor atribuído.' }, { status: 400 });
    }

    const perc = missao.executor.verificado ? config.comissaoElitePercent : config.comissaoPadraoPercent;
    const comissaoServico = round2(missao.valor * (perc / 100));
    const repasseLiquido = round2(missao.valor - comissaoServico + (missao.valorEntregaExecutor || 0));
    const margemEntrega = round2(missao.taxaEntregaPlataforma || 0);
    const receitaSistema = round2(comissaoServico + margemEntrega + (missao.urgente ? config.taxaDestaqueUrgente : 0));

    await clientePrisma.$transaction(async (tx) => {
      const carteira = await tx.carteiraUsuario.upsert({
        where: { usuarioId: missao.executorId! },
        create: { usuarioId: missao.executorId!, saldo: repasseLiquido },
        update: { saldo: { increment: repasseLiquido } },
      });
      await tx.transacaoCarteira.create({
        data: {
          carteiraId: carteira.id,
          valor: repasseLiquido,
          tipo: 'RECEBIMENTO_MISSAO',
          descricao: `Pagamento liberado por mediação admin: ${missao.titulo}`,
        },
      });
      await tx.pagamento.upsert({
        where: { missaoId: missao.id },
        create: {
          missaoId: missao.id,
          valor: missao.valor,
          taxaPlataforma: comissaoServico,
          margemEntrega,
          receitaTotalSistema: receitaSistema,
          valorLiquido: repasseLiquido,
          status: 'LIBERADO',
          metodo: 'ESCROW',
        },
        update: {
          taxaPlataforma: comissaoServico,
          margemEntrega,
          receitaTotalSistema: receitaSistema,
          valorLiquido: repasseLiquido,
          status: 'LIBERADO',
        },
      });
      await tx.missao.update({
        where: { id: missao.id },
        data: {
          status: 'CONCLUIDA',
          historico: {
            create: {
              statusAnterior: missao.status,
              statusNovo: 'CONCLUIDA',
              observacao: motivo || 'Liberado ao executor pela administração.',
            },
          },
        },
      });
    });

    await registrarLogAdmin(admin.sub, 'LIBEROU_DISPUTA', 'Missao', missao.id, {
      repasseLiquido,
      receitaSistema,
      motivo,
    });
    return NextResponse.json({ ok: true, decisao, repasseLiquido, receitaSistema });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao resolver disputa.' }, { status: 400 });
  }
}
