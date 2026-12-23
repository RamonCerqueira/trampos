import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Valida o header `x-signature` enviado pelo Mercado Pago (formato: `ts=...,v1=...`).
 * Ref: https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks
 */
export function validarAssinaturaMercadoPago(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
  secret: string;
}): boolean {
  const { xSignature, xRequestId, dataId, secret } = params;
  if (!xSignature || !xRequestId || !dataId || !secret) {
    return false;
  }

  const partes = Object.fromEntries(
    xSignature.split(',').map((item) => {
      const [k, v] = item.trim().split('=');
      return [k, v];
    })
  );

  const ts = partes['ts'];
  const v1 = partes['v1'];
  if (!ts || !v1) {
    return false;
  }

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expectedHex = createHmac('sha256', secret).update(manifest).digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(v1, 'hex');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, receivedBuf);
}
