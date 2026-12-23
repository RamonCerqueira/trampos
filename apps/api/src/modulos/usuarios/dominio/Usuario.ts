import { Entity } from '@/shared/core/Entity';

export type TipoUsuario = 'CLIENTE' | 'EXECUTOR' | 'ADMIN';

export interface UsuarioProps {
  nome: string;
  email: string;
  senhaHash: string;
  cpf: string;
  telefone?: string | null;
  cep?: string | null;
  tipo: TipoUsuario;
  reputacao: number;
  nivel: number;
  verificado: boolean;
  ativo: boolean;
  criadoEm: Date;
}

export class Usuario extends Entity<UsuarioProps> {
  private constructor(props: UsuarioProps, id?: string) {
    super(props, id);
  }

  public static criar(props: UsuarioProps, id?: string) {
    return new Usuario(props, id);
  }

  public comReputacao(novaMedia: number) {
    const reputacao = Math.max(0, Math.min(5, novaMedia));
    return new Usuario({ ...this.props, reputacao }, this.id);
  }
}
