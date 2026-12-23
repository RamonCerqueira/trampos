import { NextRequest } from 'next/server';
import { validarToken, TokenAutenticacaoPayload } from '../infraestrutura/seguranca/jwt';

export class ErroNaoAutenticado extends Error {
  constructor() {
    super('Não autenticado.');
  }
}

export class ErroSemPermissao extends Error {
  constructor() {
    super('Sem permissão.');
  }
}

export function obterUsuarioAutenticado(req: NextRequest): TokenAutenticacaoPayload {
  const auth = req.headers.get('authorization');
  const tokenHeader = auth?.startsWith('Bearer ') ? auth.substring('Bearer '.length).trim() : null;
  const tokenCookie = req.cookies.get('token')?.value ?? null;
  const token = tokenHeader ?? tokenCookie;

  if (!token) {
    throw new ErroNaoAutenticado();
  }

  return validarToken(token);
}

export function exigirTipo(
  usuario: TokenAutenticacaoPayload,
  tiposPermitidos: Array<TokenAutenticacaoPayload['tipo']>,
) {
  if (!tiposPermitidos.includes(usuario.tipo)) {
    throw new ErroSemPermissao();
  }
}

