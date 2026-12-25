import { bloqueado } from '@/middlewares/contato';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';

export class ErroMissaoNaoEncontrada extends Error {
  constructor() {
    super('Missão não encontrada.');
  }
}

export class ErroMissaoNaoPodeSerAceita extends Error {
  constructor() {
    super('Missão não pode ser aceita neste status.');
  }
}

export class AceitarMissaoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) {}

  public async executar(entrada: { missaoId: string; executorId: string }) {
    const missao = await this.repositorioMissoes.buscarPorId(entrada.missaoId);
    if (!missao) throw new ErroMissaoNaoEncontrada();
    if(missao.props.exclusivaParaId&&missao.props.exclusivaParaId!==entrada.executorId)throw new ErroMissaoNaoPodeSerAceita(); if (missao.props.status !== 'ABERTA') throw new ErroMissaoNaoPodeSerAceita();

    if(await bloqueado(missao.props.clienteId,entrada.executorId))throw new Error('Contato bloqueado.');
    await this.repositorioMissoes.atribuirExecutor(entrada.missaoId, entrada.executorId);
    

    await publicarEvento({
      nome: EVENTOS.missaoAceita,
      ocorridoEm: new Date(),
      dados: { missaoId: entrada.missaoId, executorId: entrada.executorId, clienteId: missao.props.clienteId },
    });
  }
}

