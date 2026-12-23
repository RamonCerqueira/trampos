import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterPagamentoGateway } from '@/infraestrutura/pagamentos/fabricaPagamentoGateway';

const schema = z.object({
  valor: z.number().min(10, 'O depósito mínimo é de R$ 10,00.').max(10000, 'Limite de R$ 10.000,00 por operação.'),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const body = schema.parse(await req.json());

    const userDb = await clientePrisma.usuario.findUnique({
      where: { id: usuario.sub },
      select: { id: true, nome: true, email: true, cpf: true, ativo: true },
    });

    if (!userDb || !userDb.ativo) {
      return NextResponse.json({ mensagem: 'Usuário inválido ou inativo.' }, { status: 403 });
    }

    const gateway = obterPagamentoGateway();
    const cobranca = await gateway.criarCobrancaPix({
      usuarioId: userDb.id,
      email: userDb.email,
      nome: userDb.nome,
      cpf: userDb.cpf,
      valor: body.valor,
      descricao: `Depósito Missão Cumprida - R$ ${body.valor.toFixed(2)}`,
      idempotencyKey: body.idempotencyKey ?? randomUUID(),
    });

    // Em modo sandbox, credita imediatamente para testes/dev; em produção (Mercado Pago), aguarda webhook.
    if (cobranca.status === 'APROVADO') {
      const resultado = await clientePrisma.$transaction(async (tx) => {
        const carteira = await tx.carteiraUsuario.upsert({
          where: { usuarioId: usuario.sub },
          update: { saldo: { increment: body.valor } },
          create: { usuarioId: usuario.sub, saldo: body.valor },
        });

        await tx.transacaoCarteira.create({
          data: {
            carteiraId: carteira.id,
            valor: body.valor,
            tipo: 'DEPOSITO',
            descricao: `Depósito PIX (${cobranca.provedor}) #${cobranca.txId}`,
          },
        });

        return carteira;
      });

      return NextResponse.json(
        {
          saldo: resultado.saldo,
          status: cobranca.status,
          txId: cobranca.txId,
          provedor: cobranca.provedor,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        status: cobranca.status,
        txId: cobranca.txId,
        qrCode: cobranca.qrCode,
        qrCodeBase64: cobranca.qrCodeBase64,
        qrCodeUrl: cobranca.qrCodeUrl,
        expiraEm: cobranca.expiraEm,
        provedor: cobranca.provedor,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}


