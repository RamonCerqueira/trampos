import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { ErroNaoAutenticado, ErroSemPermissao } from './autenticacao';
import { ErroRateLimit } from './rateLimit';

export function responderErroConsulta(erro: unknown) {
  if (erro instanceof ErroNaoAutenticado || erro instanceof jwt.JsonWebTokenError) {
    return NextResponse.json({ mensagem: 'Não autenticado.' }, { status: 401 });
  }
  if (erro instanceof ErroSemPermissao || erro instanceof ErroRateLimit) {
    return NextResponse.json({ mensagem: erro.message }, {
      status: erro instanceof ErroRateLimit ? 429 : 403,
    });
  }
  console.error('Falha na consulta privada', erro);
  return NextResponse.json({ mensagem: 'Erro inesperado.' }, { status: 500 });
}
