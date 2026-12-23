import { repositorioUsuarios } from '../../usuarios/interface/instancias';
import { CadastrarUsuarioUseCase } from '../aplicacao/CadastrarUsuarioUseCase';
import { LoginUseCase } from '../aplicacao/LoginUseCase';

export const cadastrarUsuarioUseCase = new CadastrarUsuarioUseCase(repositorioUsuarios);
export const loginUseCase = new LoginUseCase(repositorioUsuarios);
