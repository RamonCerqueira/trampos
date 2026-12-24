'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

type CamadaMapa = 'ruas' | 'limpo' | 'satelite';

interface LeafletMapBaseProps {
  center: [number, number];
  zoom?: number;
  className?: string;
  onMapReady?: (map: L.Map) => void;
  onMoveEnd?: (center: [number, number], zoom: number) => void;
  interactive?: boolean;
  mostrarSeletorCamada?: boolean;
}

const CAMADAS: Record<CamadaMapa, { url: string; attribution: string; label: string; maxZoom: number }> = {
  ruas: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    label: 'Ruas',
    maxZoom: 19,
  },
  limpo: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    label: 'Limpo',
    maxZoom: 16,
  },
  satelite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    label: 'Satélite',
    maxZoom: 19,
  },
};

export function LeafletMapBase({
  center,
  zoom = 13,
  className = 'w-full h-full',
  onMapReady,
  onMoveEnd,
  interactive = true,
  mostrarSeletorCamada = true,
}: LeafletMapBaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const labelsRef = useRef<L.TileLayer | null>(null);
  const [camada, setCamada] = useState<CamadaMapa>('ruas');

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

    const cfg = CAMADAS.ruas;
    const tile = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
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
      labelsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !tileRef.current) return;

    const cfg = CAMADAS[camada];
    tileRef.current.setUrl(cfg.url);

    // Adiciona rótulos de ruas/cidades sobre o mapa "Limpo" ou "Satélite"
    if (labelsRef.current) {
      labelsRef.current.remove();
      labelsRef.current = null;
    }

    if (camada === 'limpo') {
      labelsRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 16, opacity: 0.9 }
      ).addTo(map);
    } else if (camada === 'satelite') {
      labelsRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, opacity: 0.85 }
      ).addTo(map);
    }
  }, [camada]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className={className} />

      {interactive && mostrarSeletorCamada && (
        <div className="absolute bottom-3 left-3 z-[400] inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#091321]/88 backdrop-blur-md border border-white/15 shadow-lg">
          {(Object.keys(CAMADAS) as CamadaMapa[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCamada(id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                camada === id
                  ? 'bg-[#16C784] text-[#091321]'
                  : 'text-[#C5D0DF] hover:text-white'
              }`}
            >
              {CAMADAS[id].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
