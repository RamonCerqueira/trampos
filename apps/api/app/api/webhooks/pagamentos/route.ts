import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '@/infraestrutura/logs/logger';
import { validarAssinaturaMercadoPago } from '@/infraestrutura/pagamentos/webhookMercadoPago';
import { enviarNotificacao } from '@/infraestrutura/websocket/servidorSocket';

export async function POST(req: NextRequest) {
  try {
    const body: any = await req.json().catch(() => ({}));
    const url = new URL(req.url);

    const dataId = String(body?.data?.id ?? url.searchParams.get('data.id') ?? '');
    const tipo = String(body?.type ?? body?.topic ?? url.searchParams.get('topic') ?? '');

    if (!dataId) {
      return NextResponse.json({ mensagem: 'Evento ignorado: sem data.id.' }, { status: 200 });
    }

    // Validação HMAC obrigatória quando MERCADOPAGO_WEBHOOK_SECRET estiver configurada
    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    if (webhookSecret) {
      const valido = validarAssinaturaMercadoPago({
        xSignature: req.headers.get('x-signature'),
        xRequestId: req.headers.get('x-request-id'),
        dataId,
        secret: webhookSecret,
      });

      if (!valido) {
        logger.warn('Assinatura de webhook Mercado Pago inválida', { dataId });
        return NextResponse.json({ mensagem: 'Assinatura inválida.' }, { status: 401 });
      }
    }

    if (tipo !== 'payment') {
      return NextResponse.json({ recebido: true, ignorado: tipo }, { status: 200 });
    }

    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!accessToken) {
      logger.error('MERCADOPAGO_ACCESS_TOKEN ausente ao processar webhook');
      return NextResponse.json({ mensagem: 'Provedor não configurado.' }, { status: 503 });
    }

    // Nunca confiar apenas no payload: consultar o pagamento diretamente no Mercado Pago
    const mpResp = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!mpResp.ok) {
      logger.error('Falha ao consultar pagamento no Mercado Pago', { dataId, status: mpResp.status });
      return NextResponse.json({ mensagem: 'Erro ao consultar pagamento.' }, { status: 502 });
    }

    const payment: any = await mpResp.json();
    if (payment.status !== 'approved') {
      return NextResponse.json({ recebido: true, status: payment.status }, { status: 200 });
    }

    const usuarioId = String(payment.external_reference ?? '');
    const valor = Number(payment.transaction_amount ?? 0);
    const txId = String(payment.id ?? dataId);

    if (!usuarioId || !Number.isFinite(valor) || valor <= 0) {
      logger.warn('Webhook de pagamento aprovado sem external_reference ou valor válido', { txId });
      return NextResponse.json({ mensagem: 'Referência inválida.' }, { status: 400 });
    }

    const resultado = await clientePrisma.$transaction(async (tx) => {
      // Idempotência: evita crédito duplicado em retentativas do webhook
      const jaProcessada = await tx.transacaoCarteira.findFirst({
        where: {
          tipo: 'DEPOSITO',
          descricao: { contains: `#${txId}` },
        },
      });

      if (jaProcessada) {
        return { duplicado: true, notificacao: null };
      }

      const carteira = await tx.carteiraUsuario.upsert({
        where: { usuarioId },
        update: { saldo: { increment: valor } },
        create: { usuarioId, saldo: valor },
      });

      await tx.transacaoCarteira.create({
        data: {
          carteiraId: carteira.id,
          valor,
          tipo: 'DEPOSITO',
          descricao: `Depósito PIX (mercadopago) #${txId}`,
        },
      });

      const notificacao = await tx.notificacao.create({
        data: {
          usuarioId,
          titulo: 'Depósito PIX confirmado! 💸',
          mensagem: `R$ ${valor.toFixed(2)} já estão disponíveis na sua carteira.`,
          tipo: 'SISTEMA',
        },
      });

      return { duplicado: false, notificacao };
    });

    if (resultado.notificacao) {
      try {
        enviarNotificacao(usuarioId, resultado.notificacao);
      } catch {
        // Socket pode não estar inicializado em contexto serverless/build
      }
    }

    return NextResponse.json(
      { ok: true, duplicado: resultado.duplicado, txId },
      { status: 200 }
    );
  } catch (err: any) {
    logger.error('Erro ao processar webhook de pagamento', { erro: err?.message });
    return NextResponse.json({ mensagem: 'Erro interno ao processar webhook.' }, { status: 500 });
  }
}
