export interface ConfigTarifas {
  taxaBaseEntrega: number;
  valorPorKm: number;
  entregaMinima: number;
  distanciaMaximaKm: number;
  margemEntregaPercent: number;
  comissaoPadraoPercent: number;
  comissaoElitePercent: number;
  taxaDestaqueUrgente: number;
}

export const CONFIG_TARIFAS_PADRAO: ConfigTarifas = {
  taxaBaseEntrega: 6.0,
  valorPorKm: 1.2,
  entregaMinima: 8.0,
  distanciaMaximaKm: 60.0,
  margemEntregaPercent: 20.0,
  comissaoPadraoPercent: 10.0,
  comissaoElitePercent: 5.0,
  taxaDestaqueUrgente: 4.9,
};

export interface EntradaPrecificacao {
  recompensaMissao: number;
  distanciaKm?: number | null;
  possuiEntrega: boolean;
  urgente: boolean;
  config?: Partial<ConfigTarifas>;
}

export interface ResultadoPrecificacao {
  recompensaMissao: number;
  valorEntregaExecutor: number;
  taxaEntregaPlataforma: number;
  valorEntrega: number;
  taxaDestaqueUrgente: number;
  valorTotalCobrado: number;
  foraDeCobertura: boolean;
}

export function round2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula a precificação oficial no backend.
 * Regra: Entrega = max(entregaMinima, taxaBaseEntrega + km * valorPorKm)
 * Plataforma retém margemEntregaPercent (padrão 20%) sobre o valor da entrega.
 * A fórmula nunca deve ser exposta na interface pública.
 */
export function calcularPrecificacaoMissao(entrada: EntradaPrecificacao): ResultadoPrecificacao {
  const cfg: ConfigTarifas = { ...CONFIG_TARIFAS_PADRAO, ...(entrada.config ?? {}) };
  const recompensaMissao = round2(Math.max(0, entrada.recompensaMissao));
  const taxaDestaqueUrgente = entrada.urgente ? round2(cfg.taxaDestaqueUrgente) : 0;

  if (!entrada.possuiEntrega) {
    return {
      recompensaMissao,
      valorEntregaExecutor: 0,
      taxaEntregaPlataforma: 0,
      valorEntrega: 0,
      taxaDestaqueUrgente,
      valorTotalCobrado: round2(recompensaMissao + taxaDestaqueUrgente),
      foraDeCobertura: false,
    };
  }

  const km = Math.max(0, typeof entrada.distanciaKm === 'number' && Number.isFinite(entrada.distanciaKm) ? entrada.distanciaKm : 0);
  const foraDeCobertura = km > cfg.distanciaMaximaKm;

  const baseBruta = cfg.taxaBaseEntrega + km * cfg.valorPorKm;
  const valorEntregaExecutor = round2(Math.max(cfg.entregaMinima, baseBruta));
  const taxaEntregaPlataforma = round2(valorEntregaExecutor * (cfg.margemEntregaPercent / 100));
  const valorEntrega = round2(valorEntregaExecutor + taxaEntregaPlataforma);
  const valorTotalCobrado = round2(recompensaMissao + valorEntrega + taxaDestaqueUrgente);

  return {
    recompensaMissao,
    valorEntregaExecutor,
    taxaEntregaPlataforma,
    valorEntrega,
    taxaDestaqueUrgente,
    valorTotalCobrado,
    foraDeCobertura,
  };
}
