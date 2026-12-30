import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '@/infraestrutura/logs/logger';

const schemaRedefinir = z.object({
  token: z.string().min(20, 'Token inválido.'),
  senha: z
    .string()
    .min(8, 'A senha deve ter no mínimo 8 caracteres.')
    .regex(/[A-Z]/, 'A senha deve conter pelo menos uma letra maiúscula.')
    .regex(/[0-9]/, 'A senha deve conter pelo menos um número.')
    .regex(/[^A-Za-z0-9]/, 'A senha deve conter pelo menos um símbolo.'),
});

function gerarHashToken(tokenPuro: string): string {
  return createHash('sha256').update(tokenPuro).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 15, janelaMs: 60_000 });
    const body = await req.json();
    const { token, senha } = schemaRedefinir.parse(body);

    const tokenHash = gerarHashToken(token);
    const registro = await clientePrisma.tokenRedefinicaoSenha.findUnique({
      where: { tokenHash },
    });

    if (!registro || registro.usadoEm || registro.expiraEm.getTime() < Date.now()) {
      return NextResponse.json(
        { mensagem: 'Link inválido ou expirado. Solicite uma nova redefinição de senha.' },
        { status: 400 }
      );
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    await clientePrisma.$transaction([
      clientePrisma.usuario.update({
        where: { id: registro.usuarioId },
        data: { senha: senhaHash },
      }),
      clientePrisma.tokenRedefinicaoSenha.update({
        where: { id: registro.id },
        data: { usadoEm: new Date() },
      }),
    ]);

    logger.info('Senha redefinida com sucesso via token', { usuarioId: registro.usuarioId });

    return NextResponse.json(
      { ok: true, mensagem: 'Senha alterada com sucesso! Você já pode fazer login.' },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { mensagem: err?.message ?? 'Erro ao redefinir senha.' },
      { status: 400 }
    );
  }
}
