import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { GET as chats } from './chats/route';
import { GET as saldo } from './carteira/saldo/route';
import { GET as notificacoes } from './notificacoes/route';
import { GET as minhas } from './missoes/minhas/route';

afterEach(() => { vi.unstubAllEnvs(); });

for (const [nome, consultar] of Object.entries({ chats, saldo, notificacoes, minhas })) {
  it.each(['', 'Bearer invalido'])('recusa consulta privada ' + nome + ' com autorização "%s"', async authorization => {
    vi.stubEnv('JWT_SECRET', 'somente-teste');
    const req = new NextRequest('https://example.test/api/' + nome, { headers: { authorization } });
    const resposta = await consultar(req);
    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toEqual({ mensagem: 'Não autenticado.' });
  });
}
