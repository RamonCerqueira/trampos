import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Usuario } from '../../usuarios/dominio/Usuario';
import { IRepositorioUsuarios } from '../../usuarios/infraestrutura/IRepositorioUsuarios';

export const schemaCadastrarUsuario = z.object({
  nome: z.string().min(2),
  email: z.string().email(),
  senha: z.string().min(8),
  cpf: z.string().min(11),
  telefone: z.string().min(10),
  cep: z.string().min(8),
  tipo: z.enum(['CLIENTE', 'EXECUTOR']).optional(),
});

function validarCPF(cpf: string) {
  cpf = cpf.replace(/[^\d]+/g, '');
  if (cpf.length !== 11 || !!cpf.match(/(\d)\1{10}/)) return false;
  let soma = 0;
  let resto;
  for (let i = 1; i <= 9; i++) soma = soma + parseInt(cpf.substring(i - 1, i)) * (11 - i);
  resto = (soma * 10) % 11;
  if ((resto == 10) || (resto == 11)) resto = 0;
  if (resto != parseInt(cpf.substring(9, 10))) return false;
  soma = 0;
  for (let i = 1; i <= 10; i++) soma = soma + parseInt(cpf.substring(i - 1, i)) * (12 - i);
  resto = (soma * 10) % 11;
  if ((resto == 10) || (resto == 11)) resto = 0;
  if (resto != parseInt(cpf.substring(10, 11))) return false;
  return true;
}

export type CadastrarUsuarioEntrada = z.infer<typeof schemaCadastrarUsuario>;

export class ErroEmailJaCadastrado extends Error {
  constructor() {
    super('Já existe um usuário com este email.');
  }
}

export class ErroCPFJaCadastrado extends Error {
  constructor() {
    super('Já existe um usuário com este CPF.');
  }
}

export class ErroCPFInvalido extends Error {
  constructor() {
    super('O CPF informado é inválido.');
  }
}

export class CadastrarUsuarioUseCase {
  constructor(private readonly repositorioUsuarios: IRepositorioUsuarios) {}

  public async executar(entrada: CadastrarUsuarioEntrada) {
    const dados = schemaCadastrarUsuario.parse(entrada);

    const existenteEmail = await this.repositorioUsuarios.buscarPorEmail(dados.email);
    if (existenteEmail) {
      throw new ErroEmailJaCadastrado();
    }

    if (!validarCPF(dados.cpf)) {
      throw new ErroCPFInvalido();
    }

    const existenteCPF = await this.repositorioUsuarios.buscarPorCPF(dados.cpf);
    if (existenteCPF) {
      throw new ErroCPFJaCadastrado();
    }

    const senhaHash = await bcrypt.hash(dados.senha, 10);

    const usuario = Usuario.criar({
      nome: dados.nome,
      email: dados.email,
      senhaHash,
      cpf: dados.cpf,
      telefone: dados.telefone,
      cep: dados.cep,
      tipo: dados.tipo ?? 'CLIENTE',
      reputacao: 0,
      nivel: 1,
      verificado: false,
      ativo: true,
      criadoEm: new Date(),
    });

    await this.repositorioUsuarios.criar(usuario);

    return { id: usuario.id };
  }
}

