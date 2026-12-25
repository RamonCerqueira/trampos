// Executar a partir de apps/api com node -r tsx/cjs ../../scripts/testar-connect.cjs
const assert = require('node:assert/strict');
const { randomUUID, createHmac } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { NextRequest } = require('next/server');
const base = '../apps/api/';
assert.equal(new URL(process.env.DATABASE_URL).pathname, '/trampos_connect_qa');
process.env.STRIPE_SECRET_KEY = 'sk_test_simulado';
process.env.STRIPE_WEBHOOK_SECRET = randomUUID();
process.env.JWT_SECRET = randomUUID();
process.env.PAYMENT_PROVIDER = 'stripe';
const { clientePrisma: db } = require(
  base + 'src/infraestrutura/bancoDeDados/clientePrisma.ts',
);
const { criarToken } = require(base + 'src/infraestrutura/seguranca/jwt.ts');
const rota = require(base + 'app/api/carteira/connect/route.ts');
const pix = require(base + 'app/api/carteira/depositar/route.ts');
const hook = require(base + 'app/api/webhooks/stripe/route.ts');
const { reservar, enviar } = require(
  base + 'src/infraestrutura/pagamentos/connect.ts',
);
async function executar() {
  const senha = randomUUID(),
    uid = randomUUID(),
    destino = 'acct_' + uid.replaceAll('-', '');
  const email = uid + '@example.test';
  await db.usuario.create({
    data: {
      id: uid,
      nome: 'QA',
      email,
      cpf: uid,
      senha: await bcrypt.hash(senha, 6),
      tipo: 'EXECUTOR',
      verificado: true,
      carteira: {
        create: {
          saldo: 100,
          transacoes: { create: { tipo: 'RECEBIMENTO_MISSAO', valor: 100 } },
        },
      },
    },
  });
  const token = criarToken({ sub: uid, email, tipo: 'EXECUTOR' });
  const req = (body) =>
    new NextRequest('http://localhost/api/carteira/connect', {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + token,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const saldo = async () =>
    (await db.carteiraUsuario.findUniqueOrThrow({ where: { usuarioId: uid } }))
      .saldo;
  let modo = 'ok',
    intent;
  const enviados = new Map();
  global.fetch = async (url, opt) => {
    const path = new URL(url).pathname;
    const p = new URLSearchParams(opt.body);
    if (path === '/v1/payment_intents') {
      assert.equal(p.get('payment_method_types[0]'), 'pix');
      intent = {
        id: 'pi_' + uid,
        currency: 'brl',
        amount: Number(p.get('amount')),
        metadata: {
          usuarioId: p.get('metadata[usuarioId]'),
          aplicacao: p.get('metadata[aplicacao]'),
        },
        payment_method_types: ['pix'],
      };
      return Response.json({
        ...intent,
        status: 'requires_action',
        next_action: { pix_display_qr_code: { data: 'QR teste' } },
      });
    }
    if (path === '/v1/accounts') return Response.json({ id: destino });
    if (path === '/v1/account_links')
      return Response.json({ url: 'https://connect.stripe.com/teste' });
    if (path === '/v1/accounts/' + destino)
      return Response.json({
        id: destino,
        country: 'BR',
        payouts_enabled: true,
        capabilities: { transfers: 'active' },
      });
    assert.equal(path, '/v1/transfers');
    if (modo === 'recusa')
      return Response.json(
        {
          error: {
            type: 'invalid_request_error',
            code: 'balance_insufficient',
          },
        },
        { status: 400 },
      );
    const key = opt.headers['Idempotency-Key'];
    assert(key);
    if (!enviados.has(key))
      enviados.set(key, {
        id: 'tr_' + randomUUID(),
        destination: p.get('destination'),
        currency: 'brl',
        amount: Number(p.get('amount')),
      });
    if (modo === 'timeout') throw Error('timeout');
    return Response.json(enviados.get(key));
  };
  const cobranca = await pix.POST(req({ valor: 50 }));
  assert.equal(cobranca.status, 201);
  assert.equal((await cobranca.json()).qrCode, 'QR teste');
  const body = JSON.stringify({
    type: 'payment_intent.succeeded',
    livemode: false,
    data: { object: { ...intent, status: 'succeeded', amount_received: 5000 } },
  });
  const t = Math.floor(Date.now() / 1000);
  const assinatura = createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET)
    .update(t + '.' + body)
    .digest('hex');
  const evento = () =>
    hook.POST(
      new NextRequest('http://localhost/api/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 't=' + t + ',v1=' + assinatura },
        body,
      }),
    );
  const resultados = await Promise.all([evento(), evento()]);
  assert(resultados.every((r) => r.ok));
  assert.equal(await saldo(), 150);
  console.log('PIX confirmado uma vez para dois webhooks simultâneos');
  const post = async (d) => rota.POST(req({ senha, ...d }));
  assert.equal((await post({ acao: 'cadastro', senha: 'errada' })).status, 403);
  assert.equal((await post({ acao: 'cadastro' })).status, 200);
  assert.equal(
    (await post({ acao: 'programar', automatico: true, minimo: 5000 })).status,
    200,
  );
  modo = 'recusa';
  assert.equal(
    (
      await (
        await post({ acao: 'sacar', id: randomUUID(), centavos: 2500 })
      ).json()
    ).estado,
    'DEVOLVIDO',
  );
  assert.equal(await saldo(), 150);
  console.log('Recusa com saldo devolvido');
  modo = 'timeout';
  const id = randomUUID();
  const pedido = { acao: 'sacar', id, centavos: 2500 };
  assert.equal((await (await post(pedido)).json()).estado, 'RESERVADO');
  assert.equal(await saldo(), 125);
  modo = 'ok';
  assert.equal(await enviar(id), 'TRANSFERIDO');
  assert.equal((await (await post(pedido)).json()).estado, 'TRANSFERIDO');
  assert.equal(enviados.size, 1);
  assert.equal(await saldo(), 125);
  console.log('Timeout e repetição com transferência única');
  const pares = await Promise.all([reservar(uid), reservar(uid)]);
  assert.equal(pares.filter(Boolean).length, 1);
  const auto = pares.find(Boolean);
  assert.equal(auto.centavos, 7500);
  assert.equal(await enviar(auto.id), 'TRANSFERIDO');
  assert.equal(await saldo(), 50);
  assert.equal(await reservar(uid), null);
  console.log('Automático concorrente sem duplicar, com depósito preservado');
}
executar()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
