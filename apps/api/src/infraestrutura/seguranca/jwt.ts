import jwt from 'jsonwebtoken';

export interface TokenAutenticacaoPayload {
  sub: string;
  email: string;
  tipo: 'CLIENTE' | 'EXECUTOR' | 'ADMIN';
}

function obterSegredo(): string {
  const segredo = process.env.JWT_SECRET;
  if (!segredo) {
    throw new Error('JWT_SECRET não configurado.');
  }
  return segredo;
}

export function criarToken(payload: TokenAutenticacaoPayload): string {
  const segredo = obterSegredo();
  return jwt.sign(payload, segredo, {
    expiresIn: '7d',
  });
}

export function validarToken(token: string): TokenAutenticacaoPayload {
  const segredo = obterSegredo();
  const decodificado = jwt.verify(token, segredo);
  return decodificado as TokenAutenticacaoPayload;
}

