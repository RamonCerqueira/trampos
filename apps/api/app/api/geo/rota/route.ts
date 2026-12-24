import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { calcularDistancia } from '@/utilitarios/geolocalizacao';

interface RouteCacheEntry {
  expiresAt: number;
  data: any;
}

const cache = new Map<string, RouteCacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 10; // 10 min
const OSRM_BASE = process.env.OSRM_BASE_URL || 'https://router.project-osrm.org';

const PERFIL_MAP: Record<string, { osrm: string; velocidadeMediaKmH: number }> = {
  driving: { osrm: 'driving', velocidadeMediaKmH: 32 },
  MOTO_CARRO: { osrm: 'driving', velocidadeMediaKmH: 32 },
  cycling: { osrm: 'cycling', velocidadeMediaKmH: 14 },
  BICICLETA: { osrm: 'cycling', velocidadeMediaKmH: 14 },
  foot: { osrm: 'foot', velocidadeMediaKmH: 4.8 },
  A_PE: { osrm: 'foot', velocidadeMediaKmH: 4.8 },
};

function getCache(key: string) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.data;
}

function setCache(key: string, data: any) {
  if (cache.size > 400) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

export async function GET(req: NextRequest) {
  aplicarRateLimit(req, { maximo: 90, janelaMs: 60_000 });
  const url = new URL(req.url);

  const origLat = Number(url.searchParams.get('origLat'));
  const origLng = Number(url.searchParams.get('origLng'));
  const destLat = Number(url.searchParams.get('destLat'));
  const destLng = Number(url.searchParams.get('destLng'));
  const perfilRaw = url.searchParams.get('perfil') || 'driving';
  const perfilCfg = PERFIL_MAP[perfilRaw] || PERFIL_MAP.driving;

  if (
    !Number.isFinite(origLat) ||
    !Number.isFinite(origLng) ||
    !Number.isFinite(destLat) ||
    !Number.isFinite(destLng)
  ) {
    return NextResponse.json({ mensagem: 'Coordenadas de origem e destino inválidas.' }, { status: 400 });
  }

  const key = `${perfilCfg.osrm}:${origLat.toFixed(4)},${origLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}`;
  const cached = getCache(key);
  if (cached) return NextResponse.json(cached);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const osrmUrl = `${OSRM_BASE}/route/v1/${perfilCfg.osrm}/${origLng},${origLat};${destLng},${destLat}?overview=full&geometries=geojson&steps=false`;
    const res = await fetch(osrmUrl, {
      headers: { 'User-Agent': 'TramposMissaoCumprida/1.0' },
      signal: controller.signal,
    });

    if (!res.ok) throw new Error('OSRM indisponível');
    const json = await res.json();
    const rota = json?.routes?.[0];

    if (!rota || !rota.geometry?.coordinates?.length) {
      throw new Error('Rota não encontrada');
    }

    // Converte [lng, lat] (GeoJSON) -> [lat, lng] (Leaflet)
    const polyline: [number, number][] = rota.geometry.coordinates.map(
      (c: [number, number]) => [c[1], c[0]]
    );
    const distanciaKm = Math.round((rota.distance / 1000) * 100) / 100;
    const duracaoMin = Math.max(1, Math.round(rota.duration / 60));

    const payload = {
      origem: 'osrm',
      perfil: perfilCfg.osrm,
      distanciaKm,
      duracaoMin,
      polyline,
    };
    setCache(key, payload);
    return NextResponse.json(payload);
  } catch {
    // Fallback urbano via Haversine para nunca quebrar a UI
    const retaKm = calcularDistancia(origLat, origLng, destLat, destLng);
    const distanciaKm = Math.round(retaKm * 1.32 * 100) / 100;
    const duracaoMin = Math.max(1, Math.round((distanciaKm / perfilCfg.velocidadeMediaKmH) * 60));
    const payload = {
      origem: 'fallback',
      perfil: perfilCfg.osrm,
      distanciaKm,
      duracaoMin,
      polyline: [
        [origLat, origLng],
        [destLat, destLng],
      ] as [number, number][],
    };
    return NextResponse.json(payload);
  } finally {
    clearTimeout(timeout);
  }
}
