import { Usuario } from '../dominio/Usuario';

export interface IRepositorioUsuarios {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorCPF(cpf: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
  criar(usuario: Usuario): Promise<void>;
  definirAtivo(id: string, ativo: boolean): Promise<void>;
  listar(params?: { ativo?: boolean }): Promise<Usuario[]>;
}

