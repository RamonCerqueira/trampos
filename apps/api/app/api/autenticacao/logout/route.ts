import { NextResponse } from 'next/server';

export async function POST() {
  const res = NextResponse.json({ ok: true, mensagem: 'Sessão encerrada com sucesso.' }, { status: 200 });
  res.cookies.set('token', '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
