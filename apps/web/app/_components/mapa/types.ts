export interface LatLng {
  latitude: number;
  longitude: number;
}

export type PerfilRota = 'driving' | 'cycling' | 'foot';

export interface RotaCalculada {
  origem: 'osrm' | 'fallback';
  perfil: PerfilRota;
  distanciaKm: number;
  duracaoMin: number;
  polyline: [number, number][];
}

export interface MissaoMapa {
  id: string;
  titulo: string;
  valor: number;
  status: string;
  urgente?: boolean;
  latitude: number | null;
  longitude: number | null;
  origemLatitude?: number | null;
  origemLongitude?: number | null;
  origemEndereco?: string | null;
  endereco?: string | null;
  distanciaKm?: number | null;
  distanciaEstimadaKm?: number | null;
  localizacaoAproximada?: boolean;
  categoria?: { id: string; nome: string; icone?: string | null } | null;
  cliente?: { id: string; nome: string; verificado?: boolean; reputacao?: number } | null;
}

export const CENTRO_PADRAO_BRASIL: LatLng = {
  latitude: -15.7942,
  longitude: -47.8822,
};

export function formatarDistancia(km?: number | null): string {
  if (typeof km !== 'number' || !Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function perfilParaOsrm(modo?: string | null): PerfilRota {
  if (modo === 'BICICLETA' || modo === 'cycling') return 'cycling';
  if (modo === 'A_PE' || modo === 'foot') return 'foot';
  return 'driving';
}
