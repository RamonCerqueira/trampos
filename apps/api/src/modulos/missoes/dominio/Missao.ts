import { Entity } from '@/shared/core/Entity';

export type StatusMissao = 'ABERTA' | 'ACEITA' | 'EM_EXECUCAO' | 'AGUARDANDO_APROVACAO' | 'CONCLUIDA' | 'CANCELADA';

export interface MissaoProps {
  titulo: string;
  descricao: string;
  valor: number;
  status: StatusMissao;
  prazo?: Date | null;
  categoriaId: string;
  clienteId: string;
  executorId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  origemLatitude?: number | null;
  origemLongitude?: number | null;
  origemEndereco?: string | null;
  distanciaEstimadaKm?: number | null;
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

