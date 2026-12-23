import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { calcularRepasseMissao } from '@/modulos/missoes/dominio/calcularComissao';

/**
 * Rota de Cron para aprovação automática de missões (Regra de Negócio #35)
 * Deve ser chamada periodicamente (ex: a cada 1 hora)
 */
export async function GET(req: NextRequest) {
  try {
    // Verificação básica de segurança (API Key via Header)
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
       return NextResponse.json({ mensagem: 'Não autorizado' }, { status: 401 });
    }

    const prazoAutoAprovacao = new Date();
    prazoAutoAprovacao.setHours(prazoAutoAprovacao.getHours() - 48); // 48 horas atrás

    // Buscar missões aguardando aprovação há mais de 48h
    const missoesParaAprovar = await clientePrisma.missao.findMany({
      where: {
        status: 'AGUARDANDO_APROVACAO',
        atualizadoEm: { lte: prazoAutoAprovacao }
      },
      include: {
        pagamento: true,
        executor: { select: { verificado: true } }
      }
    });

    const resultados = [];

    for (const missao of missoesParaAprovar) {
      try {
        await clientePrisma.$transaction(async (tx) => {
          const { taxaPlataforma, valorLiquido } = calcularRepasseMissao(
            missao.valor,
            Boolean(missao.executor?.verificado)
          );

          const carteiraExecutor = await tx.carteiraUsuario.upsert({
            where: { usuarioId: missao.executorId! },
            update: {},
            create: { usuarioId: missao.executorId!, saldo: 0 },
          });

          await tx.carteiraUsuario.update({
            where: { id: carteiraExecutor.id },
            data: { saldo: { increment: valorLiquido } },
          });

          await tx.transacaoCarteira.create({
            data: {
              carteiraId: carteiraExecutor.id,
              valor: valorLiquido,
              tipo: 'RECEBIMENTO_MISSAO',
              descricao: `Auto-aprovação (48h) da missão: ${missao.titulo}`,
            },
          });

          await tx.missao.update({
            where: { id: missao.id },
            data: { 
              status: 'CONCLUIDA',
              historico: {
                create: {
                  statusAnterior: 'AGUARDANDO_APROVACAO',
                  statusNovo: 'CONCLUIDA',
                  observacao: 'Aprovação automática por timeout (48 horas).',
                }
              }
            }
          });

          await tx.pagamento.upsert({
            where: { missaoId: missao.id },
            update: { 
              status: 'PAGO', 
              metodo: 'SALDO',
              taxaPlataforma,
              valorLiquido
            },
            create: { 
              missaoId: missao.id, 
              valor: missao.valor, 
              taxaPlataforma,
              valorLiquido,
              status: 'PAGO', 
              metodo: 'SALDO' 
            },
          });
        });

        await publicarEvento({
          nome: EVENTOS.pagamentoLiberado,
          ocorridoEm: new Date(),
          dados: { 
            missaoId: missao.id, 
            executorId: missao.executorId,
            valor: missao.valor,
            autoAprovado: true
          },
        });

        resultados.push({ id: missao.id, sucesso: true });
      } catch (e: any) {
        resultados.push({ id: missao.id, sucesso: false, erro: e.message });
      }
    }

    return NextResponse.json({ 
      processadas: missoesParaAprovar.length, 
      resultados 
    }, { status: 200 });

  } catch (err: any) {
    return NextResponse.json({ mensagem: 'Erro no cron', erro: err.message }, { status: 500 });
  }
}
