import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterPagamentoGateway } from '@/infraestrutura/pagamentos/fabricaPagamentoGateway';

const schema = z.object({
  valor: z.number().min(20, 'O saque mínimo é de R$ 20,00.'),
  chavePix: z.string().trim().min(3).max(140).optional(),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const body = schema.parse(await req.json());

    const userDb = await clientePrisma.usuario.findUnique({ where: { id: usuario.sub } });
    if (!userDb || !userDb.ativo) throw new Error('Usuário inválido ou inativo.');

    if (!userDb.verificado && body.valor > 200) {
      throw new Error('Limite de saque para contas não verificadas é de R$ 200,00 por operação. Conclua seu KYC para limites ilimitados.');
    }

    const gateway = obterPagamentoGateway();
    // A integração Stripe atual só cria cobranças. Não debitar sem transferência.
    if (gateway.nome === 'stripe') {
      return NextResponse.json(
        { mensagem: 'Saque PIX temporariamente indisponível. Seu saldo foi mantido.' },
        { status: 503 }
      );
    }

    const resultado = await clientePrisma.$transaction(async (tx) => {
      const carteira = await tx.carteiraUsuario.findUnique({ where: { usuarioId: usuario.sub } });
      if (!carteira || carteira.saldo < body.valor) {
        throw new Error('Saldo insuficiente.');
      }

      const chavePixDestino = body.chavePix ?? carteira.chavePix;
      if (!chavePixDestino) {
        throw new Error('Cadastre uma chave PIX antes de solicitar o saque.');
      }


      const saque = await gateway.solicitarSaquePix({
        usuarioId: usuario.sub,
        valor: body.valor,
        chavePix: chavePixDestino,
        idempotencyKey: body.idempotencyKey ?? randomUUID(),
      });

      const atualizada = await tx.carteiraUsuario.update({
        where: { id: carteira.id },
        data: { saldo: { decrement: body.valor } },
      });

      await tx.transacaoCarteira.create({
        data: {
          carteiraId: carteira.id,
          valor: body.valor,
          tipo: 'SAQUE',
          descricao: `Saque PIX (${saque.provedor} - ${saque.status}) #${saque.transferenciaId}`,
        },
      });

      return { saldo: atualizada.saldo, saque };
    });

    return NextResponse.json(
      {
        saldo: resultado.saldo,
        status: resultado.saque.status,
        transferenciaId: resultado.saque.transferenciaId,
        provedor: resultado.saque.provedor,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}


