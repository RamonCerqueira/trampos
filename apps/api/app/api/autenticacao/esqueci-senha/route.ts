import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '@/infraestrutura/logs/logger';

const schemaEsqueci = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
});

function gerarHashToken(tokenPuro: string): string {
  return createHash('sha256').update(tokenPuro).digest('hex');
}

async function enviarEmailRedefinicao(email: string, nome: string, link: string): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    logger.warn('RESEND_API_KEY não configurada; link de redefinição gerado apenas no log do servidor.', {
      email,
    });
    return false;
  }

  const from = process.env.EMAIL_FROM || 'Trampos <no-reply@trampos.genioplay.com.br>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Redefinição de senha — Trampos (Missão Cumprida)',
      html: `
        <div style="font-family:Inter,Arial,sans-serif;background:#091321;color:#F5F8FC;padding:32px;border-radius:16px;">
          <h2 style="margin:0 0 12px;color:#16C784;">Redefinição de senha</h2>
          <p>Olá, <strong>${nome}</strong>.</p>
          <p>Recebemos uma solicitação para redefinir sua senha no <strong>Trampos (Missão Cumprida)</strong>.</p>
          <p style="margin:24px 0;">
            <a href="${link}" style="background:#16C784;color:#091321;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">
              Criar nova senha
            </a>
          </p>
          <p style="font-size:12px;color:#8290A5;">Este link expira em 1 hora. Se você não solicitou, pode ignorar este e-mail.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    logger.error('Falha ao enviar e-mail via Resend', { status: res.status, email });
    return false;
  }
  return true;
}

export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 10, janelaMs: 60_000 });
    const body = await req.json();
    const { email } = schemaEsqueci.parse(body);
    const emailNormalizado = email.toLowerCase();

    const usuario = await clientePrisma.usuario.findUnique({
      where: { email: emailNormalizado },
      select: { id: true, nome: true, email: true, ativo: true },
    });

    // Resposta sempre genérica para impedir enumeração de e-mails
    const mensagemPadrao =
      'Se este e-mail estiver cadastrado, enviaremos um link para redefinir sua senha em instantes.';

    if (!usuario || !usuario.ativo) {
      return NextResponse.json({ ok: true, mensagem: mensagemPadrao }, { status: 200 });
    }

    const tokenPuro = randomBytes(32).toString('hex');
    const tokenHash = gerarHashToken(tokenPuro);
    const expiraEm = new Date(Date.now() + 60 * 60_000); // 1 hora

    // Invalida tokens anteriores não usados do mesmo usuário
    await clientePrisma.tokenRedefinicaoSenha.deleteMany({
      where: { usuarioId: usuario.id, usadoEm: null },
    });

    await clientePrisma.tokenRedefinicaoSenha.create({
      data: {
        usuarioId: usuario.id,
        tokenHash,
        expiraEm,
      },
    });

    const appUrl = (process.env.NEXT_PUBLIC_API_URL || 'https://trampos.genioplay.com.br').replace(/\/$/, '');
    const link = `${appUrl}/redefinir-senha?token=${tokenPuro}`;

    const enviado = await enviarEmailRedefinicao(usuario.email, usuario.nome, link);
    logger.info('Solicitação de redefinição de senha registrada', {
      usuarioId: usuario.id,
      emailEnviado: enviado,
    });

    return NextResponse.json({ ok: true, mensagem: mensagemPadrao, emailEnviado: enviado }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { mensagem: err?.message ?? 'Não foi possível processar a solicitação.' },
      { status: 400 }
    );
  }
}
