import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';

// PATCH /api/admin/verificacoes/[id] - Aprovar ou Rejeitar verificação
export async function PATCH(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  try {
    const auth = obterUsuarioAutenticado(req);
    const admin = await prisma.usuario.findUnique({ where: { id: auth.sub } });
    if (!admin || admin.tipo !== 'ADMIN') {
      return NextResponse.json({ mensagem: 'Acesso restrito.' }, { status: 403 });
    }

    const { status, motivo } = await req.json();

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json({ mensagem: 'Status inválido.' }, { status: 400 });
    }

    // 1. Buscar status atual para o histórico
    const usuarioAlvo = await prisma.usuario.findUnique({ where: { id: params.id } });
    if (!usuarioAlvo) return NextResponse.json({ mensagem: 'Usuário não encontrado.' }, { status: 404 });

    // 2. Transação Atômica: Atualizar Usuário + Registrar Histórico
    await prisma.$transaction([
      prisma.usuario.update({
        where: { id: params.id },
        data: { 
          verificacaoStatus: status,
          verificado: status === 'APPROVED',
          verificacaoMotivo: motivo || null,
          tipo: status === 'APPROVED' && usuarioAlvo.tipo !== 'ADMIN' ? 'EXECUTOR' : usuarioAlvo.tipo
        }
      }),
      prisma.verificacaoHistorico.create({
        data: {
          usuarioId: params.id,
          adminId: admin.id,
          statusAnterior: usuarioAlvo.verificacaoStatus,
          statusNovo: status,
          motivo: motivo || (status === 'APPROVED' ? 'Aprovação manual via painel administrativo.' : 'Rejeitado por inconsistência de dados.')
        }
      }),
      // 3. Gerar Notificação para o Usuário
      prisma.notificacao.create({
        data: {
          usuarioId: params.id,
          titulo: status === 'APPROVED' ? '🎖️ Verificação Aprovada!' : '⚠️ Verificação Rejeitada',
          mensagem: status === 'APPROVED' 
            ? 'Parabéns! Sua conta agora é Elite. Você desbloqueou saques ilimitados e missões premium.' 
            : `Sua verificação não foi aprovada. Motivo: ${motivo}. Por favor, envie os documentos novamente.`,
          tipo: 'KYC'
        }
      })
    ]);

    return NextResponse.json({ mensagem: `Verificação ${status} com sucesso.` });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err.message }, { status: 500 });
  }
}
