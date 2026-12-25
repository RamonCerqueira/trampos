import { Entity } from '@/shared/core/Entity';

export type StatusMissao = 'ABERTA' | 'ACEITA' | 'EM_EXECUCAO' | 'AGUARDANDO_APROVACAO' | 'CONCLUIDA' | 'CANCELADA';
export type TipoOperacaoMissao = 'LOCAL' | 'LEVA_E_TRAZ' | 'COMPRA';

export interface ItemListaMissao {
  id: string;
  nome: string;
  qtd?: string;
  concluido?: boolean;
}

export interface MissaoProps {
  titulo: string;
  descricao: string;
  valor: number;
  status: StatusMissao;
  prazo?: Date | null;
  categoriaId: string;
  clienteId: string; exclusivaParaId?:string|null;
  executorId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  origemLatitude?: number | null;
  origemLongitude?: number | null;
  origemEndereco?: string | null;
  distanciaEstimadaKm?: number | null;
  tipoOperacao?: TipoOperacaoMissao;
  valorEstimadoItens?: number | null;
  itensLista?: ItemListaMissao[] | null;
  porteItem?: string | null;
  contatoColetaNome?: string | null;
  contatoColetaTel?: string | null;
  lojaPreferida?: string | null;
  valorTotalCobrado?: number;
  valorEntrega?: number;
  valorEntregaExecutor?: number;
  taxaEntregaPlataforma?: number;
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  referencia?: string | null;
  contatoNome?: string | null;
  contatoTel?: string | null;
  horarioInicio?: Date | null;
  horarioFim?: Date | null;
  urgente: boolean;
  criadoEm: Date;
}

export class Missao extends Entity<MissaoProps> {
  private constructor(props: MissaoProps, id?: string) {
    super(props, id);
  }

  public static criar(props: MissaoProps, id?: string) {
    return new Missao(props, id);
  }
}

