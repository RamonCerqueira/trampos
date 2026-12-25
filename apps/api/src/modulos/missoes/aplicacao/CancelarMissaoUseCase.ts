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

    const recusa=missao.props.status==='ABERTA'&&missao.props.exclusivaParaId===entrada.usuarioId;
const devolucao=missao.props.exclusivaParaId&&missao.props.status==='ABERTA'?missao.props.valorTotalCobrado||missao.props.valor:missao.props.valor;
const pode = recusa||
      entrada.tipoUsuario === 'ADMIN' ||
      missao.props.clienteId === entrada.usuarioId ||
      missao.props.executorId === entrada.usuarioId;

    if (!pode) throw new Error('Sem permissão para cancelar esta missão.');

    // Transação: Cancelar e Reembolsar
    await clientePrisma.$transaction([...(recusa?[clientePrisma.notificacao.create({data:{usuarioId:missao.props.clienteId,tipo:"CONVITE",titulo:"Proposta recusada",mensagem:"Reserva devolvida para a missão "+missao.id}})]:[]),
      clientePrisma.missao.update({
        where: { id: missao.id, status: missao.props.status },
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
        data: { saldo: { increment: devolucao } }
      }),
      clientePrisma.transacaoCarteira.create({
        data: {
          carteiraId: (await clientePrisma.carteiraUsuario.findUnique({ where: { usuarioId: missao.props.clienteId } }))!.id,
          valor: devolucao,
          tipo: 'ESTORNO',
          descricao: `Estorno por cancelamento da missão: ${missao.props.titulo}`
        }
      })
    ]);
  }
}

