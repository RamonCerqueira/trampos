'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Navigation, Loader2 } from 'lucide-react';
import { LeafletMapBase } from './LeafletMapBase';
import { criarPinPonto } from './MissionPinIcon';
import { CENTRO_PADRAO_BRASIL, LatLng, RotaCalculada } from './types';

interface LocationPickerMapProps {
  destino: LatLng | null;
  origem?: LatLng | null;
  mostrarOrigem?: boolean;
  onChangeDestino: (pos: LatLng) => void;
  onChangeOrigem?: (pos: LatLng) => void;
  rota?: RotaCalculada | null;
  heightClass?: string;
}

export function LocationPickerMap({
  destino,
  origem = null,
  mostrarOrigem = false,
  onChangeDestino,
  onChangeOrigem,
  rota = null,
  heightClass = 'h-[300px]',
}: LocationPickerMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const origMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const [ativo, setAtivo] = useState<'destino' | 'origem'>('destino');
  const [gpsLoading, setGpsLoading] = useState(false);

  const centroInicial: [number, number] = destino
    ? [destino.latitude, destino.longitude]
    : origem
      ? [origem.latitude, origem.longitude]
      : [CENTRO_PADRAO_BRASIL.latitude, CENTRO_PADRAO_BRASIL.longitude];

  // Clique no mapa define ponto ativo
  const handleMapReady = (map: L.Map) => {
    mapRef.current = map;
    map.on('click', (e: L.LeafletMouseEvent) => {
      const novo: LatLng = {
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6)),
      };
      if (mostrarOrigem && ativo === 'origem' && onChangeOrigem) {
        onChangeOrigem(novo);
      } else {
        onChangeDestino(novo);
      }
    });
  };

  // Atualiza listener de clique quando o modo muda
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.off('click');
    map.on('click', (e: L.LeafletMouseEvent) => {
      const novo: LatLng = {
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6)),
      };
      if (mostrarOrigem && ativo === 'origem' && onChangeOrigem) {
        onChangeOrigem(novo);
      } else {
        onChangeDestino(novo);
      }
    });
  }, [ativo, mostrarOrigem, onChangeDestino, onChangeOrigem]);

  // Atualiza marcador de destino (B ou ★)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (destino) {
      const pos: [number, number] = [destino.latitude, destino.longitude];
      if (!destMarkerRef.current) {
        const marker = L.marker(pos, {
          draggable: true,
          icon: criarPinPonto(mostrarOrigem ? 'B' : '★', '#16C784'),
        }).addTo(map);
        marker.on('dragend', () => {
          const ll = marker.getLatLng();
          onChangeDestino({
            latitude: Number(ll.lat.toFixed(6)),
            longitude: Number(ll.lng.toFixed(6)),
          });
        });
        destMarkerRef.current = marker;
      } else {
        destMarkerRef.current.setIcon(criarPinPonto(mostrarOrigem ? 'B' : '★', '#16C784'));
        destMarkerRef.current.setLatLng(pos);
      }
      if (!origem) {
        map.setView(pos, Math.max(map.getZoom(), 15), { animate: true });
      }
    }
  }, [destino, mostrarOrigem, origem, onChangeDestino]);

  // Atualiza marcador de origem (A - Coleta)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mostrarOrigem && origem) {
      const pos: [number, number] = [origem.latitude, origem.longitude];
      if (!origMarkerRef.current) {
        const marker = L.marker(pos, {
          draggable: true,
          icon: criarPinPonto('A', '#38BDF8'),
        }).addTo(map);
        marker.on('dragend', () => {
          const ll = marker.getLatLng();
          onChangeOrigem?.({
            latitude: Number(ll.lat.toFixed(6)),
            longitude: Number(ll.lng.toFixed(6)),
          });
        });
        origMarkerRef.current = marker;
      } else {
        origMarkerRef.current.setLatLng(pos);
      }
    } else if (origMarkerRef.current) {
      origMarkerRef.current.remove();
      origMarkerRef.current = null;
    }
  }, [origem, mostrarOrigem, onChangeOrigem]);

  // Desenha rota A -> B quando disponível
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }
    if (rota && rota.polyline.length >= 2) {
      const line = L.polyline(rota.polyline, {
        color: '#16C784',
        weight: 4,
        opacity: 0.9,
        dashArray: rota.origem === 'fallback' ? '8 8' : undefined,
      }).addTo(map);
      routeLineRef.current = line;
      map.fitBounds(line.getBounds(), { padding: [36, 36], maxZoom: 16 });
    }
  }, [rota]);

  const usarMeuGps = () => {
    if (!navigator.geolocation) return window.alert('Localização indisponível.');
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const novo: LatLng = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        };
        if (mostrarOrigem && ativo === 'origem' && onChangeOrigem) {
          onChangeOrigem(novo);
        } else {
          onChangeDestino(novo);
        }
        mapRef.current?.setView([novo.latitude, novo.longitude], 16, { animate: true });
        setGpsLoading(false);
      },
      erro => { setGpsLoading(false); window.alert(erro.code === 1 ? 'Permita o acesso à localização no navegador.' : 'GPS indisponível. Selecione o ponto no mapa.'); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {mostrarOrigem && (
            <>
              <button
                type="button"
                onClick={() => setAtivo('origem')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                  ativo === 'origem'
                    ? 'bg-sky-500/20 text-sky-400 border-sky-500/40'
                    : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-[#8290A5] border-transparent'
                }`}
              >
                Ponto A • Coleta
              </button>
              <button
                type="button"
                onClick={() => setAtivo('destino')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                  ativo === 'destino'
                    ? 'bg-[#16C784]/20 text-[#16C784] border-[#16C784]/40'
                    : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-[#8290A5] border-transparent'
                }`}
              >
                Ponto B • Entrega
              </button>
            </>
          )}
          {!mostrarOrigem && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-[#8290A5]">
              Clique no mapa ou arraste o pin para ajustar o local exato
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={usarMeuGps}
          disabled={gpsLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16C784]/12 hover:bg-[#16C784]/20 text-[#16C784] border border-[#16C784]/30 text-[11px] font-bold transition-colors disabled:opacity-50"
        >
          {gpsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
          Usar meu GPS
        </button>
      </div>

      <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-inner bg-[#091321]`}>
        <LeafletMapBase
          center={centroInicial}
          zoom={destino ? 15 : 4}
          onMapReady={handleMapReady}
        />

        {rota && (
          <div className="absolute top-3 left-3 z-[400] px-3 py-1.5 rounded-xl bg-[#091321]/90 backdrop-blur-md border border-[#16C784]/40 flex items-center gap-2 text-xs text-[#F5F8FC] shadow-lg">
            <Navigation className="h-3.5 w-3.5 text-[#16C784]" />
            <span className="font-bold">{rota.distanciaKm.toFixed(1).replace('.', ',')} km</span>
            <span className="text-[#8290A5]">•</span>
            <span className="text-[#54F5B0] font-semibold">~{rota.duracaoMin} min</span>
          </div>
        )}
      </div>
    </div>
  );
}
