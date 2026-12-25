import { randomUUID } from 'node:crypto';
import { clientePrisma as db } from '../bancoDeDados/clientePrisma';
import type { Prisma } from '@prisma/client';

export class Recusa extends Error {}
export async function stripe(
  path: string,
  body?: Record<string, string>,
  key?: string,
) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || process.env.PAYMENT_PROVIDER !== 'stripe')
    throw new Recusa('Stripe indisponível.');
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: 'Bearer ' + secret,
      ...(key ? { 'Idempotency-Key': key } : {}),
    },
    body: body ? new URLSearchParams(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) {
    console.error(
      'Stripe Connect',
      r.status,
      data.error?.code,
      r.headers.get('request-id'),
    );
    if (r.status === 400 && data.error?.type === 'invalid_request_error')
      throw new Recusa(
        'A Stripe recusou a operação. Confira o cadastro ou tente novamente mais tarde.',
      );
    throw new Error('Stripe indisponível');
  }
  return data;
}

export async function pronta(destino: string) {
  const a = await stripe('accounts/' + destino);
  return (
    a.id === destino &&
    a.country === 'BR' &&
    a.payouts_enabled === true &&
    a.capabilities?.transfers === 'active'
  );
}

export async function disponivel(
  tx: Prisma.TransactionClient,
  usuarioId: string,
) {
  const carteira = await tx.carteiraUsuario.findUnique({
    where: { usuarioId },
  });
  if (!carteira) return 0;
  const grupos = await tx.transacaoCarteira.groupBy({
    by: ['tipo'],
    where: {
      carteiraId: carteira.id,
      tipo: { in: ['RECEBIMENTO_MISSAO', 'SAQUE'] },
    },
    _sum: { valor: true },
  });
  const ganhos = grupos.reduce(
    (n, g) =>
      n + (g.tipo === 'SAQUE' ? -1 : 1) * Math.round((g._sum.valor ?? 0) * 100),
    0,
  );
  const pendentes = await tx.repasseConnect.aggregate({
    where: { usuarioId, estado: { in: ['RESERVADO', 'REVISAO'] } },
    _sum: { centavos: true },
  });
  return Math.max(
    0,
    Math.min(
      Math.round(carteira.saldo * 100),
      ganhos - (pendentes._sum.centavos ?? 0),
    ),
  );
}

export async function reservar(
  usuarioId: string,
  pedido?: { id: string; centavos: number },
) {
  const conta = await db.contaConnect.findUnique({ where: { usuarioId } });
  if (!conta || !(await pronta(conta.destino)))
    throw new Recusa('Finalize seu cadastro bancário na Stripe.');
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "usuarioId" FROM trampos_connect WHERE "usuarioId"=${usuarioId} FOR UPDATE`;
    const atual = await tx.contaConnect.findUniqueOrThrow({
      where: { usuarioId },
    });
    const u = await tx.usuario.findUniqueOrThrow({ where: { id: usuarioId } });
    if (
      !u.ativo ||
      !u.verificado ||
      u.tipo !== 'EXECUTOR' ||
      atual.destino !== conta.destino
    )
      throw new Recusa('É necessário um executor verificado.');
    if (pedido) {
      const anterior = await tx.repasseConnect.findUnique({
        where: { id: pedido.id },
      });
      if (anterior) {
        if (
          anterior.usuarioId !== usuarioId ||
          anterior.centavos !== pedido.centavos
        )
          throw new Recusa('Pedido inválido.');
        return anterior;
      }
    }
    const livre = await disponivel(tx, usuarioId);
    if (!pedido && (!atual.automatico || livre < atual.minimo)) return null;
    const centavos = pedido?.centavos ?? livre;
    if (!Number.isSafeInteger(centavos) || centavos < 2000 || centavos > livre)
      throw new Recusa('Confira o saldo de ganhos. Mínimo de R$ 20.');
    const valor = centavos / 100;
    const debitada = await tx.carteiraUsuario.updateMany({
      where: { usuarioId, saldo: { gte: valor } },
      data: { saldo: { decrement: valor } },
    });
    if (!debitada.count) throw new Recusa('Saldo insuficiente.');
    return tx.repasseConnect.create({
      data: {
        id: pedido?.id ?? randomUUID(),
        usuarioId,
        destino: atual.destino,
        centavos,
      },
    });
  });
}

export async function enviar(id: string) {
  const p = await db.repasseConnect.findUniqueOrThrow({ where: { id } });
  if (p.estado !== 'RESERVADO') return p.estado;
  if (Date.now() - p.criadoEm.getTime() > 20 * 3600000) {
    await db.repasseConnect.updateMany({
      where: { id, estado: 'RESERVADO' },
      data: { estado: 'REVISAO' },
    });
    return 'REVISAO';
  }
  let transferencia: string | null = null;
  try {
    const t = await stripe(
      'transfers',
      {
        amount: String(p.centavos),
        currency: 'brl',
        destination: p.destino,
        'metadata[repasse]': id,
      },
      'trampos-' + id,
    );
    if (
      !t.id?.startsWith('tr_') ||
      t.destination !== p.destino ||
      t.amount !== p.centavos ||
      t.currency !== 'brl'
    )
      throw new Error('Resposta incompleta');
    transferencia = t.id;
  } catch (err) {
    // Resultado incerto: repetir somente com a mesma chave durante a janela segura.
    if (!(err instanceof Recusa)) return 'RESERVADO';
  }
  const estado = transferencia ? 'TRANSFERIDO' : 'DEVOLVIDO';
  return db.$transaction(async (tx) => {
    const alterado = await tx.repasseConnect.updateMany({
      where: { id, estado: 'RESERVADO' },
      data: { estado, transferencia },
    });
    if (!alterado.count)
      return (await tx.repasseConnect.findUniqueOrThrow({ where: { id } }))
        .estado;
    const valor = p.centavos / 100;
    if (transferencia) {
      const carteira = await tx.carteiraUsuario.findUniqueOrThrow({
        where: { usuarioId: p.usuarioId },
      });
      await tx.transacaoCarteira.create({
        data: {
          carteiraId: carteira.id,
          valor,
          tipo: 'SAQUE',
          descricao: 'Transferência Stripe Connect #' + transferencia,
        },
      });
    } else
      await tx.carteiraUsuario.update({
        where: { usuarioId: p.usuarioId },
        data: { saldo: { increment: valor } },
      });
    return estado;
  });
}
