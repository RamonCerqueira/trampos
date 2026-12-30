import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

interface JwtPayloadMin {
  sub?: string;
  tipo?: 'CLIENTE' | 'EXECUTOR' | 'ADMIN';
  exp?: number;
}

function extrairPayloadValido(token: string | undefined): JwtPayloadMin | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const payload = JSON.parse(json) as JwtPayloadMin;

    if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('token')?.value;
  const payload = extrairPayloadValido(token);

  const isAuthPage =
    pathname.startsWith('/login') ||
    pathname.startsWith('/cadastro') ||
    pathname.startsWith('/esqueci-senha') ||
    pathname.startsWith('/redefinir-senha');
  const isPublicLanding = /^\/empresa\/[a-f0-9-]{36}$/i.test(pathname) || /^\/(agente|contratante)\/[a-z0-9-]{3,30}$/.test(pathname) || pathname === '/' || pathname === '/ajuda' || /^\/perfil\/[a-f\d-]{36}$/i.test(pathname);
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  // Usuário autenticado acessando /login ou /cadastro vai direto para o painel
  if (payload && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = '/painel';
    return NextResponse.redirect(url);
  }

  // Landing page pública (/) e páginas de autenticação são livres para visitantes
  if (isPublicLanding || isAuthPage) {
    return NextResponse.next();
  }

  // Qualquer rota privada exige sessão válida (não expirada)
  if (!payload) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    if (pathname==='/empresas'||pathname==='/suporte'||pathname==='/missoes/criar') url.searchParams.set('voltar',pathname+request.nextUrl.search);
    const res = NextResponse.redirect(url);
    if (token) {
      res.cookies.delete('token');
    }
    return res;
  }

  // Proteção RBAC para rotas administrativas
  if (isAdminRoute && payload.tipo !== 'ADMIN') {
    const url = request.nextUrl.clone();
    url.pathname = '/painel';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|assets|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest).*)',
  ],
};
