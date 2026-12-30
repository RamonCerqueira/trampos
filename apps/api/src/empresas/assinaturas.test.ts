import { describe, expect, it, vi, beforeEach } from 'vitest';
import { assinatura, sincronizar } from './assinaturas';
const { stripe, empresa } = vi.hoisted(() => ({
  stripe: vi.fn(),
  empresa: {
    findFirst: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
}));
vi.mock('@/infraestrutura/pagamentos/connect', () => ({ stripe }));
vi.mock('@/infraestrutura/bancoDeDados/clientePrisma', () => ({
  clientePrisma: { empresa },
}));
const e = { id: 'qa', checkout: 'cs_teste' };
const session = {
  client_reference_id: 'qa',
  customer: 'cli',
  subscription: 'sub',
  metadata: { plano: 'Profissional' },
};
const sub = {
  customer: 'cli',
  id: 'sub',
  status: 'active',
  metadata: { empresa: 'qa' },
  items: { data: [{ price: { unit_amount: 9990 } }] },
  currency: 'brl',
};
describe('Cobrança empresarial simulada', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('EMPRESAS_ASSINATURAS', '1');
  });
  it('bloqueia quem não é titular', async () => {
    empresa.findFirst.mockResolvedValue(null);
    await expect(
      assinatura('outro', 'qa', 'assinar', 'Business'),
    ).rejects.toThrow();
    expect(stripe).not.toHaveBeenCalled();
  });
  it('checkout mensal em reais com o preço do servidor', async () => {
    empresa.findFirst.mockResolvedValue({ id: 'qa' });
    empresa.findUniqueOrThrow.mockResolvedValue({ id: 'qa' });
    stripe.mockResolvedValue({ id: 'cs_qa', url: 'https://example.test' });
    await assinatura('u', 'qa', 'assinar', 'Business');
    expect(stripe.mock.calls[0][1]).toMatchObject({
      mode: 'subscription',
      'line_items[0][price_data][unit_amount]': '24990',
      'line_items[0][price_data][currency]': 'brl',
    });
  });
  it.each(['active', 'canceled', 'unpaid'])('reconcilia %s', async (status) => {
    stripe
      .mockResolvedValueOnce(session)
      .mockResolvedValueOnce({ ...sub, status });
    await sincronizar(e);
    expect(empresa.updateMany.mock.calls[0][0].data.plano).toBe(
      status === 'active' ? 'Profissional' : 'Básico',
    );
  });
  it('recusa assinatura de outra empresa', async () => {
    stripe.mockResolvedValueOnce({ ...session, client_reference_id: 'outra' });
    await expect(sincronizar(e)).rejects.toThrow();
    expect(empresa.updateMany).not.toHaveBeenCalled();
  });
});
