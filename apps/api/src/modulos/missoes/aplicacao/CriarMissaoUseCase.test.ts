import { describe, it, expect } from 'vitest';
import {
  schemaCriarMissao,
  calcularCustoPublicacaoMissao,
  TAXA_DESTAQUE_URGENTE,
} from './CriarMissaoUseCase';

describe('schemaCriarMissao', () => {
  const baseValida = {
    titulo: 'Entrega de documentos no centro',
    descricao: 'Retirar envelope lacrado na recepção e entregar no escritório.',
    categoriaId: '550e8400-e29b-41d4-a716-446655440000',
    valor: 25,
  };

  it('aceita missão válida com valor mínimo de R$ 10,00', () => {
    const parsed = schemaCriarMissao.parse(baseValida);
    expect(parsed.valor).toBe(25);
    expect(parsed.urgente).toBe(false);
  });

  it('rejeita missão com valor abaixo de R$ 10,00', () => {
    const res = schemaCriarMissao.safeParse({ ...baseValida, valor: 9.99 });
    expect(res.success).toBe(false);
  });

  it('rejeita categoriaId fora do formato UUID', () => {
    const res = schemaCriarMissao.safeParse({ ...baseValida, categoriaId: 'categoria-invalida' });
    expect(res.success).toBe(false);
  });
});

describe('calcularCustoPublicacaoMissao', () => {
  it('não cobra taxa extra para missão padrão', () => {
    const res = calcularCustoPublicacaoMissao(50, false);
    expect(res.taxaDestaque).toBe(0);
    expect(res.valorTotalDebito).toBe(50);
  });

  it('soma taxa de destaque urgente quando urgente=true', () => {
    const res = calcularCustoPublicacaoMissao(50, true);
    expect(res.taxaDestaque).toBe(TAXA_DESTAQUE_URGENTE);
    expect(res.valorTotalDebito).toBe(Number((50 + TAXA_DESTAQUE_URGENTE).toFixed(2)));
  });
});
