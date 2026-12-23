import { RepositorioMissoesPrisma } from '../infraestrutura/RepositorioMissoesPrisma';
import { AceitarMissaoUseCase } from '../aplicacao/AceitarMissaoUseCase';
import { AdicionarProvaMissaoUseCase } from '../aplicacao/AdicionarProvaMissaoUseCase';
import { CancelarMissaoUseCase } from '../aplicacao/CancelarMissaoUseCase';
import { ConcluirMissaoUseCase } from '../aplicacao/ConcluirMissaoUseCase';
import { CriarMissaoUseCase } from '../aplicacao/CriarMissaoUseCase';
import { IniciarMissaoUseCase } from '../aplicacao/IniciarMissaoUseCase';
import { LiberarPagamentoUseCase } from '../aplicacao/LiberarPagamentoUseCase';

export const repositorioMissoes = new RepositorioMissoesPrisma();
export const criarMissaoUseCase = new CriarMissaoUseCase(repositorioMissoes);
export const aceitarMissaoUseCase = new AceitarMissaoUseCase(repositorioMissoes);
export const iniciarMissaoUseCase = new IniciarMissaoUseCase(repositorioMissoes);
export const concluirMissaoUseCase = new ConcluirMissaoUseCase(repositorioMissoes);
export const cancelarMissaoUseCase = new CancelarMissaoUseCase(repositorioMissoes);
export const adicionarProvaMissaoUseCase = new AdicionarProvaMissaoUseCase(repositorioMissoes);
export const liberarPagamentoUseCase = new LiberarPagamentoUseCase(repositorioMissoes);
