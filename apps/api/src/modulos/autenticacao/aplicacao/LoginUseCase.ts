import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { criarToken } from '@/infraestrutura/seguranca/jwt';
import { IRepositorioUsuarios } from '../../usuarios/infraestrutura/IRepositorioUsuarios';

export const schemaLogin = z.object({
  email: z.string().email(),
  senha: z.string().min(8),
});

export type LoginEntrada = z.infer<typeof schemaLogin>;

export class ErroCredenciaisInvalidas extends Error {
  constructor() {
    super('Credenciais inválidas.');
  }
}

export class LoginUseCase {
  constructor(private readonly repositorioUsuarios: IRepositorioUsuarios) {}

  public async executar(entrada: LoginEntrada) {
    const dados = schemaLogin.parse(entrada);
    const usuario = await this.repositorioUsuarios.buscarPorEmail(dados.email);
    if (!usuario || !usuario.props.ativo) {
      throw new ErroCredenciaisInvalidas();
    }

    const senhaOk = await bcrypt.compare(dados.senha, usuario.props.senhaHash);
    if (!senhaOk) {
      throw new ErroCredenciaisInvalidas();
    }

    const token = criarToken({
      sub: usuario.id,
      email: usuario.props.email,
      tipo: usuario.props.tipo,
    });

    return {
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.props.nome,
        email: usuario.props.email,
        tipo: usuario.props.tipo,
        reputacao: usuario.props.reputacao,
        nivel: usuario.props.nivel,
        verificado: usuario.props.verificado,
      },
    };
  }
}

