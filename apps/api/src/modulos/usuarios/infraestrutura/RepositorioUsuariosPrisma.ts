import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { Usuario, TipoUsuario } from '../dominio/Usuario';
import { IRepositorioUsuarios } from './IRepositorioUsuarios';

function mapear(usuario: {
  id: string;
  nome: string;
  email: string;
  senha: string;
  cpf: string;
  telefone: string | null;
  cep: string | null;
  tipo: TipoUsuario;
  reputacao: number;
  nivel: number;
  verificado: boolean;
  ativo: boolean;
  criadoEm: Date;
}) {
  return Usuario.criar(
    {
      nome: usuario.nome,
      email: usuario.email,
      senhaHash: usuario.senha,
      cpf: usuario.cpf,
      telefone: usuario.telefone,
      cep: usuario.cep,
      tipo: usuario.tipo,
      reputacao: usuario.reputacao,
      nivel: usuario.nivel,
      verificado: usuario.verificado,
      ativo: usuario.ativo,
      criadoEm: usuario.criadoEm,
    },
    usuario.id,
  );
}

export class RepositorioUsuariosPrisma implements IRepositorioUsuarios {
  public async buscarPorEmail(email: string): Promise<Usuario | null> {
    const usuario = await clientePrisma.usuario.findUnique({ where: { email } });
    if (!usuario) return null;
    return mapear(usuario as any);
  }

  public async buscarPorCPF(cpf: string): Promise<Usuario | null> {
    const usuario = await clientePrisma.usuario.findUnique({ where: { cpf } });
    if (!usuario) return null;
    return mapear(usuario as any);
  }

  public async buscarPorId(id: string): Promise<Usuario | null> {
    const usuario = await clientePrisma.usuario.findUnique({ where: { id } });
    if (!usuario) return null;
    return mapear(usuario);
  }

  public async criar(usuario: Usuario): Promise<void> {
    await clientePrisma.usuario.create({
      data: {
        id: usuario.id,
        nome: usuario.props.nome,
        email: usuario.props.email,
        senha: usuario.props.senhaHash,
        cpf: usuario.props.cpf,
        telefone: usuario.props.telefone ?? null,
        cep: usuario.props.cep ?? null,
        tipo: usuario.props.tipo,
        reputacao: usuario.props.reputacao,
        nivel: usuario.props.nivel,
        verificado: usuario.props.verificado,
        ativo: usuario.props.ativo,
        criadoEm: usuario.props.criadoEm,
        carteira: { create: { saldo: 0 } },
      },
    });
  }

  public async definirAtivo(id: string, ativo: boolean): Promise<void> {
    await clientePrisma.usuario.update({
      where: { id },
      data: { ativo },
    });
  }

  public async listar(params?: { ativo?: boolean }): Promise<Usuario[]> {
    const usuarios = await clientePrisma.usuario.findMany({
      where: typeof params?.ativo === 'boolean' ? { ativo: params.ativo } : undefined,
      orderBy: { criadoEm: 'desc' },
    });
    return usuarios.map(mapear);
  }
}

