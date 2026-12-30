import { stripe } from '@/infraestrutura/pagamentos/connect';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
const origin = 'https://trampos.genioplay.com.br/empresas';
export const precos: Record<string, number> = {
  Profissional: 9990,
  Business: 24990,
};
export async function assinatura(
  dono: string,
  empresaId: string,
  acao: string,
  plano: string,
) {
  const e = await db.empresa.findFirst({
    where: { id: empresaId, dono, status: 'APROVADA' },
  });
  if (!e || process.env.EMPRESAS_ASSINATURAS !== '1')
    throw Error('Assinatura indisponível');
  if (acao === 'portal') {
    if (!e.clienteStripe) throw Error();
    const p = await stripe('billing_portal/sessions', {
      customer: e.clienteStripe,
      return_url: origin,
    });
    return { url: p.url };
  }
  if (e.checkout) await sincronizar(e);
  const atual = await db.empresa.findUniqueOrThrow({ where: { id: e.id } });
  if (atual.assinatura || !Object.hasOwn(precos, plano)) throw Error();
  if (atual.checkout) {
    const s = await stripe('checkout/sessions/' + atual.checkout);
    if (s.status === 'open') return { url: s.url };
    throw Error();
  }
  const s = await stripe(
    'checkout/sessions',
    {
      mode: 'subscription',
      client_reference_id: e.id,
      success_url: origin + '?assinatura=ok',
      cancel_url: origin,
      'line_items[0][price_data][currency]': 'brl',
      'line_items[0][price_data][recurring][interval]': 'month',
      'line_items[0][price_data][product_data][name]':
        'Trampos Empresas · ' + plano,
      'line_items[0][price_data][unit_amount]': String(precos[plano]),
      'line_items[0][quantity]': '1',
      'metadata[plano]': plano,
      'subscription_data[metadata][empresa]': e.id,
      ...(atual.clienteStripe ? { customer: atual.clienteStripe } : {}),
    },
    'turnos-' + e.id + '-' + plano + '-' + Math.floor(Date.now() / 3600000),
  );
  if (!s.url) throw Error();
  await db.empresa.update({
    where: { id: e.id, AND: [{ checkout: null }, { assinatura: null }] },
    data: { checkout: s.id },
  });
  return { url: s.url };
}
export async function sincronizar(e: any) {
  const session = await stripe('checkout/sessions/' + e.checkout);
  if (session.client_reference_id !== e.id) throw Error();
  if (session.status === 'expired') {
    await db.empresa.updateMany({
      where: { id: e.id, checkout: e.checkout },
      data: { checkout: null },
    });
    return;
  }
  if (!session.subscription) return;
  const sub = await stripe('subscriptions/' + session.subscription);
  const encerrada = ['canceled', 'incomplete_expired'].includes(sub.status);
  const plano = session.metadata.plano;
  if (
    sub.metadata.empresa !== e.id ||
    sub.customer !== session.customer ||
    !Object.hasOwn(precos, plano) ||
    sub.items.data[0].price.unit_amount !== precos[plano] ||
    sub.currency !== 'brl'
  )
    throw Error();
  await db.empresa.updateMany({
    where: { id: e.id, checkout: e.checkout },
    data: {
      plano: sub.status === 'active' ? plano : 'Básico',
      assinatura: encerrada ? null : sub.id,
      clienteStripe: sub.customer,
      checkout: encerrada ? null : e.checkout,
      solicitado: null,
    },
  });
}
