import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { calcularRepasseMissao } from '../dominio/calcularComissao';

export class LiberarPagamentoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) { }

  public async executar(entrada: { missaoId: string; usuarioId: string }) {
    const missao = await this.repositorioMissoes.buscarPorId(entrada.missaoId);
    if (!missao) throw new Error('Missão não encontrada.');

    if (missao.props.status !== 'AGUARDANDO_APROVACAO') {
      throw new Error('Pagamento só pode ser liberado se a missão estiver aguardando aprovação.');
    }

    if (missao.props.clienteId !== entrada.usuarioId) {
      throw new Error('Apenas o cliente da missão pode liberar o pagamento.');
    }

    if (!missao.props.executorId) {
      throw new Error('Esta missão não possui um executor atribuído.');
    }

    const executor = await clientePrisma.usuario.findUnique({
      where: { id: missao.props.executorId },
    });

    if (!executor) {
      throw new Error('Executor não encontrado.');
    }

    const executorCarteira = await clientePrisma.carteiraUsuario.upsert({
      where: { usuarioId: missao.props.executorId },
      update: {},
      create: { usuarioId: missao.props.executorId, saldo: 0 },
    });

    const { taxaPlataforma, valorLiquido } = calcularRepasseMissao(
      missao.props.valor,
      executor.verificado
    );

    // Transação: Finalizar missão e transferir fundos líquidos
    await clientePrisma.$transaction([
      clientePrisma.missao.update({
        where: { id: missao.id },
        data: {
          status: 'CONCLUIDA',
          historico: {
            create: {
              statusAnterior: 'AGUARDANDO_APROVACAO',
              statusNovo: 'CONCLUIDA',
              observacao: `Pagamento liberado pelo cliente. Comissão: R$ ${taxaPlataforma.toFixed(2)}`,
            }
          }
        }
      }),
      clientePrisma.carteiraUsuario.update({
        where: { id: executorCarteira.id },
        data: { saldo: { increment: valorLiquido } }
      }),
      clientePrisma.transacaoCarteira.create({
        data: {
          carteiraId: executorCarteira.id,
          valor: valorLiquido,
          tipo: 'RECEBIMENTO_MISSAO',
          descricao: `Recebimento da missão: ${missao.props.titulo}`
        }
      }),
      // Atualizar status do pagamento
      clientePrisma.pagamento.upsert({
        where: { missaoId: missao.id },
        update: { status: 'PAGO', metodo: 'SALDO', taxaPlataforma, valorLiquido },
        create: {
          missaoId: missao.id,
          valor: missao.props.valor,
          taxaPlataforma,
          valorLiquido,
          status: 'PAGO',
          metodo: 'SALDO'
        }
      })
    ]);

    await publicarEvento({
      nome: EVENTOS.usuarioAvaliado, // Podemos disparar um evento para o cliente avaliar o executor agora
      ocorridoEm: new Date(),
      dados: { missaoId: missao.id, avaliadoId: missao.props.executorId, avaliadorId: missao.props.clienteId },
    });

    return { sucesso: true };
  }
}
