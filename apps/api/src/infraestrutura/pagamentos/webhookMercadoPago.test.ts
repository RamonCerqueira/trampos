import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';
import { validarAssinaturaMercadoPago } from './webhookMercadoPago';

describe('validarAssinaturaMercadoPago', () => {
  const secret = 'segredo_webhook_teste';
  const dataId = '123456789';
  const xRequestId = 'req-abc-001';
  const ts = '1700000000';

  it('aceita assinatura HMAC-SHA256 válida', () => {
    const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
    const v1 = createHmac('sha256', secret).update(manifest).digest('hex');

    const valido = validarAssinaturaMercadoPago({
      xSignature: `ts=${ts},v1=${v1}`,
      xRequestId,
      dataId,
      secret,
    });

    expect(valido).toBe(true);
  });

  it('rejeita assinatura adulterada', () => {
    const valido = validarAssinaturaMercadoPago({
      xSignature: `ts=${ts},v1=${'0'.repeat(64)}`,
      xRequestId,
      dataId,
      secret,
    });

    expect(valido).toBe(false);
  });

  it('rejeita quando faltam headers obrigatórios', () => {
    expect(
      validarAssinaturaMercadoPago({
        xSignature: null,
        xRequestId,
        dataId,
        secret,
      })
    ).toBe(false);
  });
});
