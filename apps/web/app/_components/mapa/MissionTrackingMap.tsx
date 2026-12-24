'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Navigation, ExternalLink, Clock, CheckCircle2, Radio, Loader2 } from 'lucide-react';
import { LeafletMapBase } from './LeafletMapBase';
import { criarPinExecutor, criarPinPonto } from './MissionPinIcon';
import { CENTRO_PADRAO_BRASIL, LatLng, PerfilRota, RotaCalculada, formatarDistancia } from './types';
import { apiFetch } from '../../_lib/api';

interface MissionTrackingMapProps {
  destino: LatLng | null;
  origem?: LatLng | null;
  executorPos: LatLng | null;
  perfilRota?: PerfilRota;
  onChangePerfil?: (p: PerfilRota) => void;
  emDeslocamentoAoVivo?: boolean;
  chegadaConfirmadaEm?: string | null;
  podeFazerCheckin?: boolean;
  onCheckin?: () => void;
  checkinLoading?: boolean;
  heightClass?: string;
}

export function MissionTrackingMap({
  destino,
  origem = null,
  executorPos,
  perfilRota = 'driving',
  onChangePerfil,
  emDeslocamentoAoVivo = false,
  chegadaConfirmadaEm = null,
  podeFazerCheckin = false,
  onCheckin,
  checkinLoading = false,
  heightClass = 'h-[400px]',
}: MissionTrackingMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const origMarkerRef = useRef<L.Marker | null>(null);
  const execMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const [rota, setRota] = useState<RotaCalculada | null>(null);
  const [calculandoRota, setCalculandoRota] = useState(false);
  const ultimoCalculoRef = useRef<{ lat: number; lng: number; perfil: string; ts: number } | null>(null);

  const centroInicial: [number, number] = destino
    ? [destino.latitude, destino.longitude]
    : executorPos
      ? [executorPos.latitude, executorPos.longitude]
      : [CENTRO_PADRAO_BRASIL.latitude, CENTRO_PADRAO_BRASIL.longitude];

  // Marcadores fixos (Coleta A e Destino B)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (origem) {
      const pos: [number, number] = [origem.latitude, origem.longitude];
      if (!origMarkerRef.current) {
        origMarkerRef.current = L.marker(pos, { icon: criarPinPonto('A', '#38BDF8') }).addTo(map);
      } else {
        origMarkerRef.current.setLatLng(pos);
      }
    }

    if (destino) {
      const pos: [number, number] = [destino.latitude, destino.longitude];
      if (!destMarkerRef.current) {
        destMarkerRef.current = L.marker(pos, {
          icon: criarPinPonto(origem ? 'B' : '★', '#16C784'),
        }).addTo(map);
      } else {
        destMarkerRef.current.setLatLng(pos);
      }
    }
  }, [destino, origem]);

  // Marcador do Executor em tempo real
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !executorPos) return;
    const pos: [number, number] = [executorPos.latitude, executorPos.longitude];
    if (!execMarkerRef.current) {
      execMarkerRef.current = L.marker(pos, {
        icon: criarPinExecutor(),
        zIndexOffset: 600,
      }).addTo(map);
    } else {
      execMarkerRef.current.setLatLng(pos);
    }
  }, [executorPos]);

  // Calcula melhor rota real via proxy OSRM
  useEffect(() => {
    const pontoInicio = executorPos ?? origem;
    if (!pontoInicio || !destino) return;

    const agora = Date.now();
    const prev = ultimoCalculoRef.current;
    if (prev && prev.perfil === perfilRota && agora - prev.ts < 15_000) {
      const moved =
        Math.abs(prev.lat - pontoInicio.latitude) + Math.abs(prev.lng - pontoInicio.longitude);
      if (moved < 0.0005) return; // < ~50m, reaproveita rota atual
    }

    ultimoCalculoRef.current = {
      lat: pontoInicio.latitude,
      lng: pontoInicio.longitude,
      perfil: perfilRota,
      ts: agora,
    };

    let cancelado = false;
    setCalculandoRota(true);
    apiFetch<RotaCalculada>(
      `/api/geo/rota?origLat=${pontoInicio.latitude}&origLng=${pontoInicio.longitude}&destLat=${destino.latitude}&destLng=${destino.longitude}&perfil=${perfilRota}`
    )
      .then((res) => {
        if (!cancelado) setRota(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelado) setCalculandoRota(false);
      });

    return () => {
      cancelado = true;
    };
  }, [executorPos, origem, destino, perfilRota]);

  // Desenha Polyline da rota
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
        weight: 5,
        opacity: 0.9,
        dashArray: rota.origem === 'fallback' ? '8 8' : undefined,
      }).addTo(map);
      routeLineRef.current = line;
      map.fitBounds(line.getBounds(), { padding: [46, 46], maxZoom: 16 });
    } else if (destino) {
      map.setView([destino.latitude, destino.longitude], 15);
    }
  }, [rota, destino]);

  const urlGoogleMaps = destino
    ? `https://www.google.com/maps/dir/?api=1&destination=${destino.latitude},${destino.longitude}&travelmode=${perfilRota === 'foot' ? 'walking' : perfilRota === 'cycling' ? 'bicycling' : 'driving'}`
    : null;
  const urlWaze = destino
    ? `https://waze.com/ul?ll=${destino.latitude},${destino.longitude}&navigate=yes`
    : null;

  return (
    <div className="space-y-3">
      <div className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/[0.08] bg-[#091321] shadow-xl`}>
        <LeafletMapBase
          center={centroInicial}
          zoom={14}
          onMapReady={(m) => {
            mapRef.current = m;
          }}
        />

        {/* Status ao vivo + ETA */}
        <div className="absolute top-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#091321]/92 backdrop-blur-md border border-white/10 text-xs text-[#F5F8FC] shadow-lg">
            {chegadaConfirmadaEm ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#16C784]" />
                <span className="font-bold text-[#54F5B0]">Executor chegou ao local</span>
              </>
            ) : rota ? (
              <>
                {emDeslocamentoAoVivo && <Radio className="h-3.5 w-3.5 text-[#16C784] animate-pulse" />}
                <Navigation className="h-3.5 w-3.5 text-[#16C784]" />
                <span className="font-bold">{formatarDistancia(rota.distanciaKm)}</span>
                <span className="text-[#8290A5]">•</span>
                <span className="inline-flex items-center gap-1 text-[#54F5B0] font-semibold">
                  <Clock className="h-3 w-3" /> ~{rota.duracaoMin} min
                </span>
              </>
            ) : calculandoRota ? (
              <>
                <Loader2 className="h-3.5 w-3.5 text-[#16C784] animate-spin" />
                <span>Calculando melhor rota...</span>
              </>
            ) : (
              <span className="text-[#8290A5] font-medium">Aguardando coordenadas GPS</span>
            )}
          </div>

          {onChangePerfil && (
            <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-xl bg-[#091321]/92 backdrop-blur-md border border-white/10 shadow-lg">
              {(
                [
                  { id: 'driving', label: 'Moto/Carro' },
                  { id: 'cycling', label: 'Bike' },
                  { id: 'foot', label: 'A pé' },
                ] as { id: PerfilRota; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChangePerfil(p.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    perfilRota === p.id
                      ? 'bg-[#16C784] text-[#091321]'
                      : 'text-[#8290A5] hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Barra inferior de ação */}
        {(podeFazerCheckin || urlGoogleMaps) && (
          <div className="absolute bottom-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-2">
              {urlGoogleMaps && (
                <a
                  href={urlGoogleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#091321]/92 hover:bg-[#101D30] text-[#F5F8FC] border border-white/15 text-[11px] font-bold shadow-lg transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#16C784]" />
                  Google Maps
                </a>
              )}
              {urlWaze && (
                <a
                  href={urlWaze}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#091321]/92 hover:bg-[#101D30] text-[#F5F8FC] border border-white/15 text-[11px] font-bold shadow-lg transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-sky-400" />
                  Waze
                </a>
              )}
            </div>

            {podeFazerCheckin && !chegadaConfirmadaEm && onCheckin && (
              <button
                type="button"
                onClick={onCheckin}
                disabled={checkinLoading}
                className="pointer-events-auto inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] text-xs font-bold shadow-lg transition-colors disabled:opacity-60"
              >
                {checkinLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Cheguei ao local
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
