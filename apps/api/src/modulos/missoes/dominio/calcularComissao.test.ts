import { describe, it, expect } from 'vitest';
import { calcularRepasseMissao } from './calcularComissao';

describe('calcularRepasseMissao', () => {
  it('aplica taxa padrão de 10% quando executor não é verificado', () => {
    const res = calcularRepasseMissao(100, false);
    expect(res.taxaPercentual).toBe(0.1);
    expect(res.taxaPlataforma).toBe(10);
    expect(res.valorLiquido).toBe(90);
  });

  it('aplica Bônus Elite (5%) quando executor é verificado (KYC)', () => {
    const res = calcularRepasseMissao(100, true);
    expect(res.taxaPercentual).toBe(0.05);
    expect(res.taxaPlataforma).toBe(5);
    expect(res.valorLiquido).toBe(95);
  });

  it('arredonda corretamente para 2 casas decimais', () => {
    const res = calcularRepasseMissao(33.33, true);
    expect(res.taxaPlataforma).toBe(1.67);
    expect(res.valorLiquido).toBe(31.66);
  });

  it('lança erro para valores inválidos ou não positivos', () => {
    expect(() => calcularRepasseMissao(0, false)).toThrow();
    expect(() => calcularRepasseMissao(-50, true)).toThrow();
  });
});
