import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';

export class IniciarMissaoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) {}

  public async executar(entrada: { missaoId: string; usuarioId: string }) {
    const missao = await this.repositorioMissoes.buscarPorId(entrada.missaoId);
    if (!missao) throw new Error('Missão não encontrada.');
    if (missao.props.status !== 'ACEITA') throw new Error('Missão não pode ser iniciada neste status.');
    if (!missao.props.executorId || missao.props.executorId !== entrada.usuarioId) {
      throw new Error('Apenas o executor da missão pode iniciar.');
    }

    await this.repositorioMissoes.atualizarStatus(entrada.missaoId, 'EM_EXECUCAO', 'Missão iniciada.');
  }
}

