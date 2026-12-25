import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import {
  obterUsuarioAutenticado,
  ErroNaoAutenticado,
} from '@/middlewares/autenticacao';
import { aplicarRateLimit, ErroRateLimit } from '@/middlewares/rateLimit';
import {
  stripe,
  disponivel,
  pronta,
  reservar,
  enviar,
  Recusa,
} from '@/infraestrutura/pagamentos/connect';

const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
function falha(e: unknown) {
  if (e instanceof Recusa) return json({ mensagem: e.message }, 400);
  if (e instanceof ErroNaoAutenticado)
    return json({ mensagem: 'Faça login.' }, 401);
  if (e instanceof ErroRateLimit)
    return json({ mensagem: 'Aguarde um momento.' }, 429);
  if (e instanceof z.ZodError)
    return json({ mensagem: 'Confira os dados e a senha.' }, 400);
  console.error('Falha Connect', e instanceof Error ? e.name : 'erro');
  return json(
    {
      mensagem:
        'Não foi possível confirmar a operação. Consulte a carteira antes de tentar novamente.',
    },
    503,
  );
}
async function usuario(req: NextRequest) {
  const auth = obterUsuarioAutenticado(req);
  const u = await db.usuario.findUniqueOrThrow({ where: { id: auth.sub } });
  if (!u.ativo || u.tipo !== 'EXECUTOR')
    throw new Recusa('Disponível apenas para executores ativos.');
  return u;
}

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const u = await usuario(req);
    const conta = await db.contaConnect.findUnique({
      where: { usuarioId: u.id },
    });
    const historico = await db.repasseConnect.findMany({
      where: { usuarioId: u.id },
      orderBy: { criadoEm: 'desc' },
      take: 10,
      select: { id: true, centavos: true, estado: true, criadoEm: true },
    });
    return json({
      verificado: u.verificado,
      conectado: !!conta,
      pronto: conta ? await pronta(conta.destino) : false,
      automatico: conta?.automatico ?? false,
      minimo: conta?.minimo ?? 5000,
      disponivel: await disponivel(db, u.id),
      historico,
    });
  } catch (e) {
    return falha(e);
  }
}
const schema = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('cadastro') }),
  z.object({ acao: z.literal('painel') }),
  z.object({
    acao: z.literal('programar'),
    automatico: z.boolean(),
    minimo: z.number().int().min(2000).max(10000000),
  }),
  z.object({
    acao: z.literal('sacar'),
    centavos: z.number().int().min(2000).max(10000000),
    id: z.string().uuid(),
  }),
]);
export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 12, janelaMs: 60000 });
    const u = await usuario(req);
    const body = await req.json();
    const pedido = schema.parse(body);
    if (
      typeof body.senha !== 'string' ||
      !(await bcrypt.compare(body.senha, u.senha))
    )
      return json({ mensagem: 'Confirme a senha da sua conta.' }, 403);
    const usuarioId = u.id;
    const where = { usuarioId };
    let conta = await db.contaConnect.findUnique({ where });
    if (pedido.acao === 'programar' && !pedido.automatico) {
      await db.contaConnect.updateMany({ where, data: { automatico: false } });
      return json({ mensagem: 'Repasse automático desativado.' });
    }
    if (!u.verificado)
      throw new Recusa('Conclua a verificação de identidade no perfil.');
    if (pedido.acao === 'cadastro') {
      if (!conta) {
        const a = await stripe(
          'accounts',
          {
            type: 'express',
            country: 'BR',
            email: u.email,
            'capabilities[transfers][requested]': 'true',
            'metadata[trampos]': u.id,
          },
          'trampos-conta-' + u.id,
        );
        if (!a.id?.startsWith('acct_')) throw new Error('Conta inválida');
        conta = await db.contaConnect.upsert({
          where,
          create: { usuarioId, destino: a.id },
          update: {},
        });
      }
      const url = 'https://trampos.genioplay.com.br/carteira';
      const link = await stripe('account_links', {
        account: conta.destino,
        type: 'account_onboarding',
        return_url: url + '?connect=retorno',
        refresh_url: url + '?connect=renovar',
      });
      return json({ url: link.url });
    }
    if (!conta) throw new Recusa('Cadastre a conta bancária.');
    if (pedido.acao === 'painel')
      return json({
        url: (await stripe('accounts/' + conta.destino + '/login_links', {}))
          .url,
      });
    if (pedido.acao === 'programar') {
      if (!(await pronta(conta.destino)))
        throw new Recusa('Aguarde a ativação da conta Stripe.');
      await db.contaConnect.update({
        where,
        data: { automatico: true, minimo: pedido.minimo },
      });
      return json({ mensagem: 'Repasse automático ativado.' });
    }
    const p = await reservar(usuarioId, pedido);
    if (!p) throw new Recusa('Saldo insuficiente.');
    return json({ estado: await enviar(p.id) });
  } catch (e) {
    return falha(e);
  }
}
