import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';

interface CacheEntry {
  expiresAt: number;
  data: any;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12h
const GEOCODE_BASE = process.env.GEOCODE_BASE_URL || 'https://nominatim.openstreetmap.org';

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
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req, { maximo: 60, janelaMs: 60_000 });
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim();
    const lat = url.searchParams.get('lat');
    const lng = url.searchParams.get('lng');

    // Geocodificação reversa (lat/lng -> endereço)
    if (lat && lng) {
      const latNum = Number(lat);
      const lngNum = Number(lng);
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
        return NextResponse.json({ mensagem: 'Coordenadas inválidas.' }, { status: 400 });
      }
      const key = `rev:${latNum.toFixed(4)},${lngNum.toFixed(4)}`;
      const cached = getCache(key);
      if (cached) return NextResponse.json(cached);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(
          `${GEOCODE_BASE}/reverse?format=jsonv2&lat=${latNum}&lon=${lngNum}&accept-language=pt-BR`,
          {
            headers: { 'User-Agent': 'TramposMissaoCumprida/1.0 (https://trampos.genioplay.com.br)' },
            signal: controller.signal,
          }
        );
        if (!res.ok) throw new Error('Falha no geocodificador.');
        const json = await res.json();
        const result = {
          latitude: latNum,
          longitude: lngNum,
          endereco: json.display_name || '',
          rua: json.address?.road || '',
          bairro: json.address?.suburb || json.address?.neighbourhood || '',
          cidade: json.address?.city || json.address?.town || json.address?.municipality || '',
          estado: json.address?.state || '',
          cep: json.address?.postcode || '',
        };
        setCache(key, result);
        return NextResponse.json(result);
      } finally {
        clearTimeout(timeout);
      }
    }

    // Geocodificação direta (endereço/CEP -> lat/lng)
    if (!q || q.length < 3) {
      return NextResponse.json({ mensagem: 'Informe um endereço com pelo menos 3 caracteres.' }, { status: 400 });
    }

    const key = `fwd:${q.toLowerCase()}`;
    const cached = getCache(key);
    if (cached) return NextResponse.json(cached);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(
        `${GEOCODE_BASE}/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=br&limit=5&accept-language=pt-BR`,
        {
          headers: { 'User-Agent': 'TramposMissaoCumprida/1.0 (https://trampos.genioplay.com.br)' },
          signal: controller.signal,
        }
      );
      if (!res.ok) throw new Error('Falha na busca de endereço.');
      const lista = await res.json();
      const resultados = Array.isArray(lista)
        ? lista.map((item: any) => ({
            latitude: Number(item.lat),
            longitude: Number(item.lon),
            endereco: item.display_name || '',
          }))
        : [];
      setCache(key, resultados);
      return NextResponse.json(resultados);
    } finally {
      clearTimeout(timeout);
    }
  } catch (err: any) {
    return NextResponse.json(
      { mensagem: err?.name === 'AbortError' ? 'Tempo esgotado ao buscar endereço.' : (err?.message ?? 'Erro ao geocodificar.') },
      { status: 502 }
    );
  }
}
