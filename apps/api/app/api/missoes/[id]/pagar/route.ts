import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { calcularRepasseMissao } from '@/modulos/missoes/dominio/calcularComissao';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['CLIENTE', 'ADMIN']);
    const { id } = await ctx.params;

    const resultado = await clientePrisma.$transaction(async (tx) => {
      const missao = await tx.missao.findUnique({
        where: { id },
        include: { pagamento: true },
      });
      if (!missao) throw new Error('Missão não encontrada.');
      
      // Validação de permissão
      if (usuario.tipo !== 'ADMIN' && missao.clienteId !== usuario.sub) {
        throw new Error('Apenas o cliente que criou a missão pode liberar o pagamento.');
      }

      // Validação de status
      if (missao.status !== 'AGUARDANDO_APROVACAO') {
        throw new Error('O pagamento só pode ser liberado se a missão estiver aguardando aprovação.');
      }

      if (!missao.executorId) throw new Error('Missão sem executor atribuído.');
      if (missao.pagamento?.status === 'PAGO') throw new Error('Esta missão já foi paga.');

      // 3. Buscar Executor para verificar status KYC e aplicar Bônus Elite
      const executor = await tx.usuario.findUnique({ where: { id: missao.executorId! } });
      if (!executor) throw new Error('Executor não encontrado.');

      // Cálculo de Comissão com Bônus Elite (Regra de Excelência)
      const { taxaPlataforma, valorLiquido } = calcularRepasseMissao(missao.valor, executor.verificado);

      // Localizar carteira do executor
      const carteiraExecutor = await tx.carteiraUsuario.upsert({
        where: { usuarioId: missao.executorId! },
        update: {},
        create: { usuarioId: missao.executorId!, saldo: 0 },
      });

      // Transferir fundos: Executor recebe o valor LÍQUIDO (maior se for verificado)
      await tx.carteiraUsuario.update({
        where: { id: carteiraExecutor.id },
        data: { saldo: { increment: valorLiquido } },
      });

      // Criar registro de transação para o executor
      await tx.transacaoCarteira.create({
        data: {
          carteiraId: carteiraExecutor.id,
          valor: valorLiquido,
          tipo: 'RECEBIMENTO_MISSAO',
          descricao: `Recebimento da missão: ${missao.titulo} (${executor.verificado ? 'BÔNUS ELITE ATIVO: 5% de taxa' : 'Dedução de 10% taxa padrão'})`,
        },
      });

      // Finalizar missão e pagamento
      await tx.missao.update({
        where: { id },
        data: { 
          status: 'CONCLUIDA',
          historico: {
            create: {
              statusAnterior: 'AGUARDANDO_APROVACAO',
              statusNovo: 'CONCLUIDA',
              observacao: `Pagamento liberado. Comissão: R$ ${taxaPlataforma.toFixed(2)}`,
            }
          }
        }
      });

      const pagamento = await tx.pagamento.upsert({
        where: { missaoId: missao.id },
        update: { 
          status: 'PAGO', 
          metodo: 'SALDO',
          taxaPlataforma,
          valorLiquido
        },
        create: { 
          missaoId: missao.id, 
          valor: missao.valor, 
          taxaPlataforma,
          valorLiquido,
          status: 'PAGO', 
          metodo: 'SALDO' 
        },
      });

      return { sucesso: true, pagamentoId: pagamento.id, valorLiquido };
    });

    await publicarEvento({
      nome: EVENTOS.pagamentoLiberado,
      ocorridoEm: new Date(),
      dados: { 
        missaoId: id, 
        clienteId: usuario.sub, 
        executorId: (await clientePrisma.missao.findUnique({ where: { id } }))?.executorId,
        valor: (await clientePrisma.missao.findUnique({ where: { id } }))?.valor
      },
    });

    return NextResponse.json(resultado, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

