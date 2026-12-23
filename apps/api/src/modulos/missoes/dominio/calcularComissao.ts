export interface ResultadoRepasseMissao {
  taxaPercentual: number;
  taxaPlataforma: number;
  valorLiquido: number;
}

const TAXA_PADRAO = 0.10;
const TAXA_ELITE_KYC = 0.05;

/**
 * Calcula a comissão da plataforma e o valor líquido do executor.
 * Executores com KYC verificado recebem o Bônus Elite (5% de taxa em vez de 10%).
 */
export function calcularRepasseMissao(
  valorBruto: number,
  executorVerificado: boolean
): ResultadoRepasseMissao {
  if (!Number.isFinite(valorBruto) || valorBruto <= 0) {
    throw new Error('Valor bruto da missão inválido para cálculo de repasse.');
  }

  const taxaPercentual = executorVerificado ? TAXA_ELITE_KYC : TAXA_PADRAO;
  const taxaPlataforma = Number((valorBruto * taxaPercentual).toFixed(2));
  const valorLiquido = Number((valorBruto - taxaPlataforma).toFixed(2));

  return {
    taxaPercentual,
    taxaPlataforma,
    valorLiquido,
  };
}
