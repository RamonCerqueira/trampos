import { describe, expect, it } from 'vitest';
import { calcularPrecificacaoMissao } from './calcularPrecificacaoMissao';

describe('calcularPrecificacaoMissao', () => {
  it('calcula entrega por km + 20% para o sistema em LEVA_E_TRAZ', () => {
    const r = calcularPrecificacaoMissao({
      recompensaMissao: 30,
      distanciaKm: 5,
      possuiEntrega: true,
      urgente: false,
    });
    // base = 6 + 5*1.2 = 12.00; 20% = 2.40; entrega = 14.40; total = 44.40
    expect(r.valorEntregaExecutor).toBe(12);
    expect(r.taxaEntregaPlataforma).toBe(2.4);
    expect(r.valorEntrega).toBe(14.4);
    expect(r.valorTotalCobrado).toBe(44.4);
    expect(r.foraDeCobertura).toBe(false);
  });

  it('respeita entrega mínima em trajetos muito curtos', () => {
    const r = calcularPrecificacaoMissao({
      recompensaMissao: 25,
      distanciaKm: 0.5,
      possuiEntrega: true,
      urgente: true,
    });
    // base = max(8, 6.6) = 8; 20% = 1.60; entrega = 9.60; urgente = 4.90; total = 39.50
    expect(r.valorEntregaExecutor).toBe(8);
    expect(r.taxaEntregaPlataforma).toBe(1.6);
    expect(r.valorEntrega).toBe(9.6);
    expect(r.valorTotalCobrado).toBe(39.5);
  });

  it('não cobra entrega em serviço LOCAL', () => {
    const r = calcularPrecificacaoMissao({
      recompensaMissao: 80,
      distanciaKm: 0,
      possuiEntrega: false,
      urgente: false,
    });
    expect(r.valorEntrega).toBe(0);
    expect(r.valorTotalCobrado).toBe(80);
  });

  it('marca foraDeCobertura quando excede distanciaMaximaKm', () => {
    const r = calcularPrecificacaoMissao({
      recompensaMissao: 50,
      distanciaKm: 120,
      possuiEntrega: true,
      urgente: false,
    });
    expect(r.foraDeCobertura).toBe(true);
  });
});
