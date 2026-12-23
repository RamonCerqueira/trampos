import { describe, it, expect } from 'vitest';
import { calcularDistancia, distanciaKm, estaNoRaio } from './geolocalizacao';

describe('geolocalizacao', () => {
  const spCentro = { latitude: -23.55052, longitude: -46.633308 };
  const spPaulista = { latitude: -23.561414, longitude: -46.655881 };
  const rjCentro = { latitude: -22.906847, longitude: -43.172896 };

  it('retorna 0 km para o mesmo ponto', () => {
    expect(distanciaKm(spCentro, spCentro)).toBe(0);
  });

  it('calcula distância aproximada entre Centro SP e Av. Paulista (~2.6 km)', () => {
    const km = distanciaKm(spCentro, spPaulista);
    expect(km).toBeGreaterThan(2);
    expect(km).toBeLessThan(3.5);
  });

  it('valida corretamente se um ponto está dentro ou fora do raio', () => {
    expect(estaNoRaio(spCentro.latitude, spCentro.longitude, spPaulista.latitude, spPaulista.longitude, 5)).toBe(true);
    expect(estaNoRaio(spCentro.latitude, spCentro.longitude, rjCentro.latitude, rjCentro.longitude, 50)).toBe(false);
  });

  it('calcularDistancia é simétrica', () => {
    const d1 = calcularDistancia(spCentro.latitude, spCentro.longitude, rjCentro.latitude, rjCentro.longitude);
    const d2 = calcularDistancia(rjCentro.latitude, rjCentro.longitude, spCentro.latitude, spCentro.longitude);
    expect(d1).toBe(d2);
  });
});
