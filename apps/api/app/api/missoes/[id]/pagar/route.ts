import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { obterConfiguracaoSistema } from '@/infraestrutura/configuracoes/obterConfiguracaoSistema';
import { round2 } from '@/modulos/missoes/dominio/calcularPrecificacaoMissao';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['CLIENTE', 'ADMIN']);
    const { id } = await ctx.params;
    const config = await obterConfiguracaoSistema();

    const resultado = await clientePrisma.$transaction(async (tx) => {
      const missao = await tx.missao.findUnique({
        where: { id },
        include: { pagamento: true },
      });
      if (!missao) throw new Error('Missão não encontrada.');

      if (usuario.tipo !== 'ADMIN' && missao.clienteId !== usuario.sub) {
        throw new Error('Apenas o cliente que criou a missão pode liberar o pagamento.');
      }

      if (missao.status !== 'AGUARDANDO_APROVACAO') {
        throw new Error('O pagamento só pode ser liberado se a missão estiver aguardando aprovação.');
      }

      if (!missao.executorId) throw new Error('Missão sem executor atribuído.');
      if (missao.pagamento?.status === 'PAGO') throw new Error('Esta missão já foi paga.');

      const executor = await tx.usuario.findUnique({ where: { id: missao.executorId } });
      if (!executor) throw new Error('Executor não encontrado.');

      // Regra dinâmica do /admin (calculada internamente, sem expor fórmula aos usuários)
      const percComissao = executor.verificado
        ? config.comissaoElitePercent
        : config.comissaoPadraoPercent;
      const taxaPlataforma = round2(missao.valor * (percComissao / 100));
      const repasseEntrega = round2(missao.valorEntregaExecutor || 0);
      const margemEntrega = round2(missao.taxaEntregaPlataforma || 0);
      const receitaUrgente = missao.urgente ? round2(config.taxaDestaqueUrgente) : 0;
      const valorLiquido = round2(missao.valor - taxaPlataforma + repasseEntrega);
      const receitaTotalSistema = round2(taxaPlataforma + margemEntrega + receitaUrgente);

      const carteiraExecutor = await tx.carteiraUsuario.upsert({
        where: { usuarioId: missao.executorId },
        update: {},
        create: { usuarioId: missao.executorId, saldo: 0 },
      });

      await tx.carteiraUsuario.update({
        where: { id: carteiraExecutor.id },
        data: { saldo: { increment: valorLiquido } },
      });

      // Descrição limpa sem expor percentuais ou margem interna da plataforma
      const descricaoExtrato =
        repasseEntrega > 0
          ? `Recebimento da missão (recompensa + entrega): ${missao.titulo}`
          : `Recebimento da missão: ${missao.titulo}`;

      await tx.transacaoCarteira.create({
        data: {
          carteiraId: carteiraExecutor.id,
          valor: valorLiquido,
          tipo: 'RECEBIMENTO_MISSAO',
          descricao: descricaoExtrato,
        },
      });

      await tx.missao.update({
        where: { id, status: 'AGUARDANDO_APROVACAO' },
        data: {
          status: 'CONCLUIDA',
          historico: {
            create: {
              statusAnterior: 'AGUARDANDO_APROVACAO',
              statusNovo: 'CONCLUIDA',
              observacao: 'Pagamento liberado após aprovação da missão.',
            },
          },
        },
      });

      const pagamento = await tx.pagamento.upsert({
        where: { missaoId: missao.id },
        update: {
          status: 'PAGO',
          metodo: 'ESCROW',
          taxaPlataforma,
          margemEntrega,
          receitaTotalSistema,
          valorLiquido,
        },
        create: {
          missaoId: missao.id,
          valor: missao.valor,
          taxaPlataforma,
          margemEntrega,
          receitaTotalSistema,
          valorLiquido,
          status: 'PAGO',
          metodo: 'ESCROW',
        },
      });

      return {
        sucesso: true,
        pagamentoId: pagamento.id,
        valorLiquido,
        executorId: missao.executorId,
        valor: missao.valor,
      };
    });

    await publicarEvento({
      nome: EVENTOS.pagamentoLiberado,
      ocorridoEm: new Date(),
      dados: {
        missaoId: id,
        clienteId: usuario.sub,
        executorId: resultado.executorId,
        valor: resultado.valor,
      },
    });

    return NextResponse.json(
      { sucesso: true, pagamentoId: resultado.pagamentoId, valorLiquido: resultado.valorLiquido },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}
