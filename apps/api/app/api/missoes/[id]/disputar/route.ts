import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req, { maximo: 10, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const { id } = await ctx.params;
    const { motivo } = await req.json();

    if (!motivo) throw new Error('O motivo da disputa é obrigatório.');

    const resultado = await clientePrisma.$transaction(async (tx) => {
      const missao = await tx.missao.findUnique({
        where: { id },
      });

      if (!missao) throw new Error('Missão não encontrada.');
      
      // Apenas participantes podem abrir disputa
      if (missao.clienteId !== usuario.sub && missao.executorId !== usuario.sub) {
        throw new Error('Apenas participantes da missão podem abrir uma disputa.');
      }

      // Validação de status: só faz sentido disputar se estiver em andamento ou aguardando aprovação
      const statusPermitidos = ['ACEITA', 'EM_EXECUCAO', 'AGUARDANDO_APROVACAO'];
      if (!statusPermitidos.includes(missao.status)) {
        throw new Error('Não é possível abrir disputa nesta fase da missão.');
      }

      await tx.missao.update({
        where: { id },
        data: { 
          status: 'EM_DISPUTA',
          historico: {
            create: {
              statusAnterior: missao.status,
              statusNovo: 'EM_DISPUTA',
              observacao: `Disputa aberta por ${usuario.tipo}. Motivo: ${motivo}`,
            }
          }
        }
      });

      // Criar relatório de denúncia/disputa
      const denuncia = await tx.relatorioDenuncia.create({
        data: {
          denuncianteId: usuario.sub,
          denunciadoId: usuario.sub === missao.clienteId ? missao.executorId : missao.clienteId,
          motivo: 'DISPUTA_MISSAO',
          descricao: motivo,
          status: 'ABERTO'
        }
      });

      return { sucesso: true, disputaId: denuncia.id };
    });

    return NextResponse.json(resultado, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}
