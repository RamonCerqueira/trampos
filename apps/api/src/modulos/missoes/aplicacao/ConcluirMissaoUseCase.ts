import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';

export class ConcluirMissaoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) {}

  public async executar(entrada: { missaoId: string; usuarioId: string }) {
    const missao = await this.repositorioMissoes.buscarPorId(entrada.missaoId);
    if (!missao) throw new Error('Missão não encontrada.');
    if (missao.props.status !== 'EM_EXECUCAO') throw new Error('Missão não pode ser concluída neste status.');
    if (!missao.props.executorId || missao.props.executorId !== entrada.usuarioId) {
      throw new Error('Apenas o executor da missão pode concluir.');
    }

    await this.repositorioMissoes.atualizarStatus(entrada.missaoId, 'AGUARDANDO_APROVACAO', 'Missão concluída pelo executor. Aguardando aprovação do cliente.');

    await publicarEvento({
      nome: EVENTOS.missaoConcluida,
      ocorridoEm: new Date(),
      dados: { missaoId: entrada.missaoId, clienteId: missao.props.clienteId, executorId: missao.props.executorId },
    });
  }
}

