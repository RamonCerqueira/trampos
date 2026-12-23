/**
 * Calcula a distância entre dois pontos geográficos usando a fórmula de Haversine.
 * @param lat1 Latitude do ponto 1
 * @param lon1 Longitude do ponto 1
 * @param lat2 Latitude do ponto 2
 * @param lon2 Longitude do ponto 2
 * @returns Distância em quilômetros
 */
export function calcularDistancia(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Raio da Terra em km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 100) / 100; // 2 casas decimais
}

/**
 * Verifica se um ponto está dentro de um raio de distância.
 */
export function estaNoRaio(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  raioKm: number
): boolean {
  return calcularDistancia(lat1, lon1, lat2, lon2) <= raioKm;
}
/**
 * Atalho para calcular distância entre dois objetos de coordenadas.
 */
export function distanciaKm(
  p1: { latitude: number; longitude: number },
  p2: { latitude: number; longitude: number }
): number {
  return calcularDistancia(p1.latitude, p1.longitude, p2.latitude, p2.longitude);
}
