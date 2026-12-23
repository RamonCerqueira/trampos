import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Valida o header `stripe-signature` (formato: `t=...,v1=...`) usando HMAC-SHA256 sobre `${t}.${rawBody}`.
 */
export function validarAssinaturaStripe(params: {
  stripeSignature: string | null;
  rawBody: string;
  webhookSecret: string;
  toleranciaSegundos?: number;
}): boolean {
  const { stripeSignature, rawBody, webhookSecret, toleranciaSegundos = 300 } = params;
  if (!stripeSignature || !rawBody || !webhookSecret) {
    return false;
  }

  const items = stripeSignature.split(',').map((p) => p.trim());
  let timestamp = '';
  const signatures: string[] = [];

  for (const item of items) {
    const [k, v] = item.split('=');
    if (k === 't' && v) timestamp = v;
    if (k === 'v1' && v) signatures.push(v);
  }

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) {
    return false;
  }

  const agoraSeg = Math.floor(Date.now() / 1000);
  if (Math.abs(agoraSeg - tsNum) > toleranciaSegundos) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedHex = createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  return signatures.some((sig) => {
    try {
      const receivedBuf = Buffer.from(sig, 'hex');
      return receivedBuf.length === expectedBuf.length && timingSafeEqual(expectedBuf, receivedBuf);
    } catch {
      return false;
    }
  });
}
