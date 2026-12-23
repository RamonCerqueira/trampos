import { RepositorioUsuariosPrisma } from '../infraestrutura/RepositorioUsuariosPrisma';
import { SubmeterDocumentoUseCase } from '../aplicacao/SubmeterDocumentoUseCase';

export const repositorioUsuarios = new RepositorioUsuariosPrisma();
export const submeterDocumentoUseCase = new SubmeterDocumentoUseCase(repositorioUsuarios);

