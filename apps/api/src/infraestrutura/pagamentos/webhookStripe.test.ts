import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';
import { validarAssinaturaStripe } from './webhookStripe';

describe('validarAssinaturaStripe', () => {
  const secret = 'whsec_teste_missao_cumprida';
  const rawBody = JSON.stringify({ id: 'evt_123', type: 'payment_intent.succeeded' });

  it('aceita assinatura HMAC-SHA256 válida dentro da tolerância', () => {
    const ts = Math.floor(Date.now() / 1000);
    const v1 = createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');

    const valido = validarAssinaturaStripe({
      stripeSignature: `t=${ts},v1=${v1}`,
      rawBody,
      webhookSecret: secret,
    });

    expect(valido).toBe(true);
  });

  it('rejeita assinatura adulterada', () => {
    const ts = Math.floor(Date.now() / 1000);

    const valido = validarAssinaturaStripe({
      stripeSignature: `t=${ts},v1=${'a'.repeat(64)}`,
      rawBody,
      webhookSecret: secret,
    });

    expect(valido).toBe(false);
  });

  it('rejeita timestamp expirado (replay attack)', () => {
    const tsAntigo = Math.floor(Date.now() / 1000) - 600;
    const v1 = createHmac('sha256', secret).update(`${tsAntigo}.${rawBody}`).digest('hex');

    const valido = validarAssinaturaStripe({
      stripeSignature: `t=${tsAntigo},v1=${v1}`,
      rawBody,
      webhookSecret: secret,
      toleranciaSegundos: 300,
    });

    expect(valido).toBe(false);
  });
});
