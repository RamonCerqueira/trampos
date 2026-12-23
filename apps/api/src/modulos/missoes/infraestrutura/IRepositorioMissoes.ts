import { Missao, StatusMissao } from '../dominio/Missao';

export interface FiltrosBuscaMissoes {
  categoriaId?: string;
  status?: StatusMissao[];
  latitude?: number;
  longitude?: number;
  raioKm?: number;
  valorMin?: number;
  valorMax?: number;
  clienteId?: string;
  executorId?: string;
}

export interface IRepositorioMissoes {
  criar(missao: Missao): Promise<void>;
  buscarPorId(id: string): Promise<Missao | null>;
  listar(filtros?: FiltrosBuscaMissoes): Promise<Missao[]>;
  atribuirExecutor(missaoId: string, executorId: string): Promise<void>;
  atualizarStatus(
    missaoId: string,
    statusNovo: StatusMissao,
    observacao?: string,
  ): Promise<void>;
  adicionarProva(dados: {
    missaoId: string;
    tipo: 'FOTO' | 'VIDEO' | 'DOCUMENTO' | 'RECIBO';
    url: string;
    comentario?: string;
  }): Promise<void>;
}

