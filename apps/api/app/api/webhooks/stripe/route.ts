import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '@/infraestrutura/logs/logger';
import { validarAssinaturaStripe } from '@/infraestrutura/pagamentos/webhookStripe';
import { enviarNotificacao } from '@/infraestrutura/websocket/servidorSocket';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) return NextResponse.json({recebido:false},{status:503});
    if (webhookSecret) {
      const valido = validarAssinaturaStripe({
        stripeSignature: req.headers.get('stripe-signature'),
        rawBody,
        webhookSecret,
      });

      if (!valido) {
        logger.warn('Assinatura de webhook Stripe inválida');
        return NextResponse.json({ mensagem: 'Assinatura inválida.' }, { status: 401 });
      }
    }

    const event: any = JSON.parse(rawBody);
    if (event.type !== 'payment_intent.succeeded') {
      return NextResponse.json({ recebido: true, ignorado: event.type }, { status: 200 });
    }

    const intent = event.data?.object;
    const txId = String(intent?.id ?? '');
    const usuarioId = String(intent?.metadata?.usuarioId ?? '');
    const valorCentavos = Number(intent?.amount_received ?? intent?.amount ?? 0);
    const valor = Number((valorCentavos / 100).toFixed(2));

    if (!txId || !usuarioId || !Number.isFinite(valor) || valor <= 0) {
      logger.warn('Webhook Stripe payment_intent.succeeded sem metadata.usuarioId ou valor válido', { txId });
      return NextResponse.json({ mensagem: 'Metadados inválidos.' }, { status: 400 });
    }

    const live = /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? '');
    if (event.livemode !== live || intent.currency !== 'brl' || intent.status !== 'succeeded' ||
        !intent.payment_method_types?.includes('pix') || intent.amount !== valorCentavos) {
      return NextResponse.json({recebido:false},{status:400});
    }
    const resultado = await clientePrisma.$transaction(async (tx) => {
      if (intent.metadata.aplicacao === 'trampos') {
        const item = await tx.depositoStripe.findUnique({where:{id:txId}});
        if (!item || item.centavos !== valorCentavos || item.usuarioId !== usuarioId) {
          throw new Error('Cobrança não conciliada');
        }
        const aplicado = await tx.depositoStripe.updateMany({where:{id:txId,pago:false},data:{pago:true}});
        if (!aplicado.count) return {duplicado:true,notificacao:null};
      } else {
        // Compatibilidade com QR codes emitidos antes do deploy.
        await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${txId}))`;
      }
      const jaProcessada = await tx.transacaoCarteira.findFirst({
        where: {
          tipo: 'DEPOSITO',
          descricao: { endsWith: `#${txId}` },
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
          descricao: `Depósito PIX (stripe) #${txId}`,
        },
      });

      const notificacao = await tx.notificacao.create({
        data: {
          usuarioId,
          titulo: 'Depósito confirmado! 💸',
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
        // Socket pode não estar inicializado em contexto serverless
      }
    }

    return NextResponse.json({ ok: true, duplicado: resultado.duplicado, txId }, { status: 200 });
  } catch (err: any) {
    logger.error('Erro ao processar webhook Stripe', { erro: err?.message });
    return NextResponse.json({ mensagem: 'Erro interno ao processar webhook.' }, { status: 500 });
  }
}
