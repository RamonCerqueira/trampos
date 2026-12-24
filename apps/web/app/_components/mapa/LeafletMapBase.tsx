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

const DEFAULT_TILES =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ||
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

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

    L.tileLayer(DEFAULT_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      className={`${className} ${resolvedTheme === 'light' ? 'trampos-map-light' : 'trampos-map-dark'}`}
    />
  );
}
