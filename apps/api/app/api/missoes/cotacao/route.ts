import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterConfiguracaoSistema } from '@/infraestrutura/configuracoes/obterConfiguracaoSistema';
import { calcularPrecificacaoMissao } from '@/modulos/missoes/dominio/calcularPrecificacaoMissao';

const schemaCotacao = z.object({
  recompensaMissao: z.number().min(0),
  tipoOperacao: z.enum(['LOCAL', 'LEVA_E_TRAZ', 'COMPRA']).default('LOCAL'),
  distanciaKm: z.number().min(0).optional().nullable(),
  urgente: z.boolean().default(false),
});

/**
 * Retorna apenas os valores finais ao cliente (Recompensa, Entrega, Destaque e Total).
 * Não expõe a fórmula interna nem o percentual de margem da plataforma.
 */
export async function POST(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 120, janelaMs: 60_000 });
    const body = await req.json();
    const dados = schemaCotacao.parse(body);
    const config = await obterConfiguracaoSistema();

    const possuiEntrega = dados.tipoOperacao === 'LEVA_E_TRAZ' || dados.tipoOperacao === 'COMPRA';
    const resultado = calcularPrecificacaoMissao({
      recompensaMissao: dados.recompensaMissao,
      distanciaKm: dados.distanciaKm ?? 0,
      possuiEntrega,
      urgente: dados.urgente,
      config,
    });

    if (resultado.foraDeCobertura) {
      return NextResponse.json(
        {
          mensagem: 'A distância informada está fora da área de cobertura atual.',
          foraDeCobertura: true,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      recompensaMissao: resultado.recompensaMissao,
      valorEntrega: resultado.valorEntrega,
      taxaDestaqueUrgente: resultado.taxaDestaqueUrgente,
      valorTotalCobrado: resultado.valorTotalCobrado,
      foraDeCobertura: false,
    });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao calcular cotação.' }, { status: 400 });
  }
}
