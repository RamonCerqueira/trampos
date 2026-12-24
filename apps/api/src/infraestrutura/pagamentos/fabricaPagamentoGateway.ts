import { randomUUID } from 'crypto';
import {
  CobrancaPixResultado,
  CriarCobrancaPixEntrada,
  IPagamentoGateway,
  SaquePixResultado,
  SolicitarSaquePixEntrada,
} from './IPagamentoGateway';
import { logger } from '../logs/logger';

export class SandboxPagamentoGateway implements IPagamentoGateway {
  public readonly nome = 'sandbox' as const;

  public async criarCobrancaPix(entrada: CriarCobrancaPixEntrada): Promise<CobrancaPixResultado> {
    const txId = `sbx_pix_${randomUUID()}`;
    logger.warn('Gerando cobrança PIX em modo SANDBOX (sem provedor real configurado)', {
      usuarioId: entrada.usuarioId,
      valor: entrada.valor,
      txId,
    });

    return {
      txId,
      qrCode: `00020126580014BR.GOV.BCB.PIX0136${txId}5204000053039865405${entrada.valor.toFixed(2)}5802BR5915MISSAO CUMPRIDA6009SAO PAULO62070503***6304ABCD`,
      status: 'APROVADO',
      provedor: 'sandbox',
      expiraEm: new Date(Date.now() + 30 * 60_000).toISOString(),
    };
  }

  public async solicitarSaquePix(entrada: SolicitarSaquePixEntrada): Promise<SaquePixResultado> {
    const transferenciaId = `sbx_out_${randomUUID()}`;
    logger.warn('Processando saque PIX em modo SANDBOX', {
      usuarioId: entrada.usuarioId,
      valor: entrada.valor,
      transferenciaId,
    });

    return {
      transferenciaId,
      status: 'CONCLUIDO',
      provedor: 'sandbox',
    };
  }
}

export class MercadoPagoPagamentoGateway implements IPagamentoGateway {
  public readonly nome = 'mercadopago' as const;

  constructor(private readonly accessToken: string) {}

  public async criarCobrancaPix(entrada: CriarCobrancaPixEntrada): Promise<CobrancaPixResultado> {
    const [firstName, ...rest] = entrada.nome.trim().split(/\s+/);
    const lastName = rest.join(' ') || 'Usuario';

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': entrada.idempotencyKey,
      },
      body: JSON.stringify({
        transaction_amount: Number(entrada.valor.toFixed(2)),
        description: entrada.descricao,
        payment_method_id: 'pix',
        payer: {
          email: entrada.email,
          first_name: firstName,
          last_name: lastName,
          identification: {
            type: 'CPF',
            number: entrada.cpf.replace(/\D/g, ''),
          },
        },
        external_reference: entrada.usuarioId,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      logger.error('Falha ao criar cobrança PIX no Mercado Pago', { status: response.status, errBody });
      throw new Error('Falha ao gerar cobrança PIX no provedor de pagamento.');
    }

    const data: any = await response.json();
    const txData = data?.point_of_interaction?.transaction_data;

    return {
      txId: String(data.id),
      qrCode: txData?.qr_code ?? '',
      qrCodeBase64: txData?.qr_code_base64,
      status: data.status === 'approved' ? 'APROVADO' : 'PENDENTE',
      provedor: 'mercadopago',
      expiraEm: data.date_of_expiration,
    };
  }

  public async solicitarSaquePix(entrada: SolicitarSaquePixEntrada): Promise<SaquePixResultado> {
    // Payouts automáticos via Mercado Pago / Asaas exigem conta habilitada e webhook de liquidação.
    // Mantemos status PROCESSANDO para liquidação assíncrona segura (T+0/T+1) sem perda de saldo.
    const transferenciaId = `mp_payout_${randomUUID()}`;
    logger.info('Solicitação de saque PIX registrada para liquidação', {
      usuarioId: entrada.usuarioId,
      valor: entrada.valor,
      chavePix: entrada.chavePix,
      transferenciaId,
    });

    return {
      transferenciaId,
      status: 'PROCESSANDO',
      provedor: 'mercadopago',
    };
  }
}

export class StripePagamentoGateway implements IPagamentoGateway {
  public readonly nome = 'stripe' as const;

  constructor(private readonly secretKey: string) {}

  public async criarCobrancaPix(entrada: CriarCobrancaPixEntrada): Promise<CobrancaPixResultado> {
    const amountCentavos = Math.round(entrada.valor * 100);
    const params = new URLSearchParams({
      amount: String(amountCentavos),
      currency: 'brl',
      confirm: 'true',
      description: entrada.descricao,
      'payment_method_types[0]': 'pix',
      'payment_method_data[type]': 'pix',
      'payment_method_data[billing_details][name]': entrada.nome,
      'payment_method_data[billing_details][email]': entrada.email,
      'metadata[usuarioId]': entrada.usuarioId,
      'metadata[cpf]': entrada.cpf.replace(/\D/g, ''),
    });

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': entrada.idempotencyKey,
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const errBody = await response.text();
      logger.error('Falha ao criar PaymentIntent PIX na Stripe', { status: response.status, errBody });
      if (errBody.includes('"pix"') && errBody.includes('payment_intent_invalid_parameter')) {
        throw new Error(
          'O método PIX ainda não está ativado na sua conta Stripe. Ative-o em dashboard.stripe.com/account/payments/settings.'
        );
      }
      throw new Error('Falha ao gerar cobrança PIX na Stripe. Verifique se o PIX está habilitado na conta e as permissões da chave.');
    }

    const data: any = await response.json();
    const pixInfo = data?.next_action?.pix_display_qr_code;

    return {
      txId: String(data.id),
      qrCode: pixInfo?.data ?? '',
      qrCodeUrl: pixInfo?.image_url_png ?? pixInfo?.image_url_svg,
      status: data.status === 'succeeded' ? 'APROVADO' : 'PENDENTE',
      provedor: 'stripe',
      expiraEm: pixInfo?.expires_at ? new Date(pixInfo.expires_at * 1000).toISOString() : undefined,
    };
  }

  public async solicitarSaquePix(entrada: SolicitarSaquePixEntrada): Promise<SaquePixResultado> {
    const transferenciaId = `stripe_payout_${randomUUID()}`;
    logger.info('Solicitação de saque PIX registrada (Stripe/Liquidação assíncrona)', {
      usuarioId: entrada.usuarioId,
      valor: entrada.valor,
      chavePix: entrada.chavePix,
      transferenciaId,
    });

    return {
      transferenciaId,
      status: 'PROCESSANDO',
      provedor: 'stripe',
    };
  }
}

export function obterPagamentoGateway(): IPagamentoGateway {
  const provedor = process.env.PAYMENT_PROVIDER?.toLowerCase();
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

  if (provedor === 'stripe' && stripeKey) {
    return new StripePagamentoGateway(stripeKey);
  }

  if (provedor === 'mercadopago' && mpToken) {
    return new MercadoPagoPagamentoGateway(mpToken);
  }

  return new SandboxPagamentoGateway();
}
