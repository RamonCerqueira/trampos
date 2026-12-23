import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export class CancelarMissaoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) {}

  public async executar(entrada: { missaoId: string; usuarioId: string; tipoUsuario: 'CLIENTE' | 'EXECUTOR' | 'ADMIN' }) {
    const missao = await this.repositorioMissoes.buscarPorId(entrada.missaoId);
    if (!missao) throw new Error('Missão não encontrada.');
    if (missao.props.status === 'CONCLUIDA' || missao.props.status === 'CANCELADA') {
      throw new Error('Missão já finalizada não pode ser cancelada.');
    }

    const pode =
      entrada.tipoUsuario === 'ADMIN' ||
      missao.props.clienteId === entrada.usuarioId ||
      missao.props.executorId === entrada.usuarioId;

    if (!pode) throw new Error('Sem permissão para cancelar esta missão.');

    // Transação: Cancelar e Reembolsar
    await clientePrisma.$transaction([
      clientePrisma.missao.update({
        where: { id: missao.id },
        data: { 
          status: 'CANCELADA',
          historico: {
            create: {
              statusAnterior: missao.props.status,
              statusNovo: 'CANCELADA',
              observacao: `Cancelada por ${entrada.tipoUsuario}. Saldo estornado.`,
            }
          }
        }
      }),
      clientePrisma.carteiraUsuario.update({
        where: { usuarioId: missao.props.clienteId },
        data: { saldo: { increment: missao.props.valor } }
      }),
      clientePrisma.transacaoCarteira.create({
        data: {
          carteiraId: (await clientePrisma.carteiraUsuario.findUnique({ where: { usuarioId: missao.props.clienteId } }))!.id,
          valor: missao.props.valor,
          tipo: 'ESTORNO',
          descricao: `Estorno por cancelamento da missão: ${missao.props.titulo}`
        }
      })
    ]);
  }
}

