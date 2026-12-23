import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';

export class AdicionarProvaMissaoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) {}

  public async executar(entrada: {
    missaoId: string;
    usuarioId: string;
    tipo: 'FOTO' | 'VIDEO' | 'DOCUMENTO' | 'RECIBO';
    url: string;
    comentario?: string;
  }) {
    const missao = await this.repositorioMissoes.buscarPorId(entrada.missaoId);
    
    if (!missao) {
      throw new Error('Missão não encontrada.');
    }

    // Apenas o executor pode adicionar provas
    if (missao.props.executorId !== entrada.usuarioId) {
      throw new Error('Apenas o executor da missão pode adicionar provas.');
    }

    // Provas só podem ser adicionadas durante a execução ou ao aguardar aprovação
    const statusPermitidos = ['EM_EXECUCAO', 'AGUARDANDO_APROVACAO'];
    if (!statusPermitidos.includes(missao.props.status)) {
      throw new Error('Não é possível adicionar provas neste status da missão.');
    }

    await this.repositorioMissoes.adicionarProva({
      missaoId: entrada.missaoId,
      tipo: entrada.tipo,
      url: entrada.url,
      comentario: entrada.comentario,
    });

    return { sucesso: true };
  }
}
