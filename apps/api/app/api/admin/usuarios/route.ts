import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { repositorioUsuarios } from '@/modulos/usuarios/interface/instancias';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['ADMIN']);

    const usuarios = await repositorioUsuarios.listar();
    return NextResponse.json(
      usuarios.map((u) => ({
        id: u.id,
        nome: u.props.nome,
        email: u.props.email,
        tipo: u.props.tipo,
        reputacao: u.props.reputacao,
        nivel: u.props.nivel,
        verificado: u.props.verificado,
        ativo: u.props.ativo,
        criadoEm: u.props.criadoEm,
      })),
      { status: 200 },
    );
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}


