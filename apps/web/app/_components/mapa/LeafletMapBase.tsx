'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useTheme } from 'next-themes';

interface LeafletMapBaseProps {
  center: [number, number];
  zoom?: number;
  className?: string;
  onMapReady?: (map: L.Map) => void;
  onMoveEnd?: (center: [number, number], zoom: number) => void;
  interactive?: boolean;
}

const DARK_TILES =
  process.env.NEXT_PUBLIC_MAP_TILE_DARK_URL ||
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const LIGHT_TILES =
  process.env.NEXT_PUBLIC_MAP_TILE_LIGHT_URL ||
  'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO';

export function LeafletMapBase({
  center,
  zoom = 13,
  className = 'w-full h-full',
  onMapReady,
  onMoveEnd,
  interactive = true,
}: LeafletMapBaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: false,
      scrollWheelZoom: interactive,
      dragging: interactive,
      doubleClickZoom: interactive,
      attributionControl: true,
    });

    if (interactive) {
      L.control.zoom({ position: 'bottomright' }).addTo(map);
    }

    const url = resolvedTheme === 'light' ? LIGHT_TILES : DARK_TILES;
    const tile = L.tileLayer(url, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);

    mapRef.current = map;
    tileRef.current = tile;

    if (onMoveEnd) {
      map.on('moveend', () => {
        const c = map.getCenter();
        onMoveEnd([c.lat, c.lng], map.getZoom());
      });
    }

    onMapReady?.(map);

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Troca automática de tiles ao alternar Claro / Escuro
  useEffect(() => {
    if (!tileRef.current) return;
    const nextUrl = resolvedTheme === 'light' ? LIGHT_TILES : DARK_TILES;
    tileRef.current.setUrl(nextUrl);
  }, [resolvedTheme]);

  return <div ref={containerRef} className={className} />;
}
