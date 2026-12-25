'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import Link from 'next/link';
import { Crosshair, MapPin, Navigation, ShieldCheck, Zap, ArrowRight, X, RefreshCw } from 'lucide-react';
import { LeafletMapBase } from './LeafletMapBase';
import { criarPinMissao, criarPinUsuario } from './MissionPinIcon';
import { CENTRO_PADRAO_BRASIL, LatLng, MissaoMapa, formatarDistancia } from './types';

interface MissionsLiveMapProps {
  missoes: MissaoMapa[];
  userLocation: LatLng | null;
  raioKm?: number;
  heightClass?: string;
  compacto?: boolean;
  highlightedId?: string | null;
  onAtivarGps?: () => void;
  onBuscarArea?: (centro: LatLng) => void;
}

export function MissionsLiveMap({
  missoes,
  userLocation,
  raioKm = 15,
  heightClass = 'h-[560px]',
  compacto = false,
  highlightedId = null,
  onAtivarGps,
  onBuscarArea,
}: MissionsLiveMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const [selecionada, setSelecionada] = useState<MissaoMapa | null>(null);
  const [centroMovido, setCentroMovido] = useState<LatLng | null>(null);

  const centroInicial: [number, number] = userLocation
    ? [userLocation.latitude, userLocation.longitude]
    : (() => {
        const comCoords = missoes.find(
          (m) => typeof m.latitude === 'number' && typeof m.longitude === 'number'
        );
        return comCoords
          ? [comCoords.latitude as number, comCoords.longitude as number]
          : [CENTRO_PADRAO_BRASIL.latitude, CENTRO_PADRAO_BRASIL.longitude];
      })();

  const handleMapReady = (map: L.Map) => {
    mapRef.current = map;
    const layerGroup = L.layerGroup();
    layerGroup.addTo(map);
    markersLayerRef.current = layerGroup;
  };

  // Atualiza marcador do usuário + círculo do raio
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userLocation) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      circleRef.current?.remove();
      circleRef.current = null;
    }
    if (userLocation) {
      const pos: [number, number] = [userLocation.latitude, userLocation.longitude];
      if (!userMarkerRef.current) {
        userMarkerRef.current = L.marker(pos, { icon: criarPinUsuario(), zIndexOffset: 500 }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng(pos);
      }

      if (circleRef.current) {
        circleRef.current.setLatLng(pos);
        circleRef.current.setRadius(raioKm * 1000);
      } else {
        circleRef.current = L.circle(pos, {
          radius: raioKm * 1000,
          color: '#16C784',
          weight: 1.5,
          opacity: 0.45,
          fillColor: '#16C784',
          fillOpacity: 0.06,
        }).addTo(map);
      }
    }
  }, [userLocation, raioKm]);

  useEffect(() => {
    if (userLocation) mapRef.current?.setView([userLocation.latitude,userLocation.longitude],13);
  },[userLocation]);

  // Atualiza pins das missões
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const bounds: [number, number][] = [];

    missoes.forEach((m) => {
      if (typeof m.latitude !== 'number' || typeof m.longitude !== 'number') return;
      const pos: [number, number] = [m.latitude, m.longitude];
      bounds.push(pos);

      const isAtiva = selecionada?.id === m.id || highlightedId === m.id;
      const marker = L.marker(pos, {
        icon: criarPinMissao(m.valor, m.urgente, isAtiva),
        zIndexOffset: isAtiva ? 700 : 0,
      });

      marker.on('click', () => {
        setSelecionada(m);
        map.panTo(pos, { animate: true });
      });

      layerGroup.addLayer(marker);
    });

    if (!userLocation && bounds.length > 0 && !selecionada && !highlightedId) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50], maxZoom: 14 });
    }
  }, [missoes, selecionada, highlightedId, userLocation]);

  const centralizarNoUsuario = () => onAtivarGps?.();

  return (
    <div className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/[0.08] bg-[#091321] shadow-xl`}>
      <LeafletMapBase
        center={centroInicial}
        zoom={userLocation ? 12 : 4}
        onMapReady={handleMapReady}
        onMoveEnd={(c) => {
          if (onBuscarArea && !compacto) {
            setCentroMovido({ latitude: c[0], longitude: c[1] });
          }
        }}
      />

      {/* Controles flutuantes superiores */}
      <div className="absolute top-3 left-3 right-3 z-[400] flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#091321]/90 backdrop-blur-md border border-white/10 text-[11px] font-bold text-[#F5F8FC] shadow-lg">
          <span className="h-2 w-2 rounded-full bg-[#16C784] animate-pulse" />
          {missoes.filter((m) => m.latitude != null).length} no mapa
          {userLocation && <span className="text-[#8290A5]">• Raio {raioKm} km</span>}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {centroMovido && onBuscarArea && !compacto && (
            <button
              type="button"
              onClick={() => {
                onBuscarArea(centroMovido);
                setCentroMovido(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#16C784] hover:bg-[#19d98f] text-[#091321] text-[11px] font-bold shadow-lg transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Buscar nesta área
            </button>
          )}

          <button
            type="button"
            onClick={centralizarNoUsuario}
            title={userLocation ? 'Centralizar no meu GPS' : 'Ativar GPS'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#091321]/90 hover:bg-[#101D30] text-[#F5F8FC] border border-white/15 text-[11px] font-bold shadow-lg transition-colors"
          >
            <Crosshair className="h-3.5 w-3.5 text-[#16C784]" />
            {!compacto && (userLocation ? 'Meu GPS' : 'Ativar GPS')}
          </button>
        </div>
      </div>

      {/* Card Preview da Missão Selecionada */}
      {selecionada && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[340px] z-[400] bg-[#0D192B]/95 backdrop-blur-xl border border-[#16C784]/35 rounded-2xl p-4 text-[#F5F8FC] shadow-2xl">
          <button
            type="button"
            onClick={() => setSelecionada(null)}
            aria-label="Fechar preview"
            className="absolute top-3 right-3 h-7 w-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#8290A5] hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-wrap items-center gap-1.5 mb-2 pr-8">
            <span className="px-2 py-0.5 rounded-md bg-[#16C784]/15 text-[#54F5B0] text-[10px] font-bold uppercase tracking-wider">
              {selecionada.categoria?.nome || 'Missão'}
            </span>
            {selecionada.urgente && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/20 text-red-400 text-[10px] font-bold uppercase">
                <Zap className="h-3 w-3" /> Urgente
              </span>
            )}
            {selecionada.cliente?.verificado && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-400 text-[10px] font-bold">
                <ShieldCheck className="h-3 w-3" /> Verificado
              </span>
            )}
          </div>

          <h4 className="font-bold text-sm leading-snug line-clamp-2 pr-6">{selecionada.titulo}</h4>

          <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-[#8290A5]">
            {selecionada.distanciaKm != null && (
              <span className="inline-flex items-center gap-1 text-[#54F5B0] font-semibold">
                <Navigation className="h-3 w-3" /> {formatarDistancia(selecionada.distanciaKm)}
              </span>
            )}
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              {selecionada.localizacaoAproximada ? 'Região aproximada' : (selecionada.endereco || 'A definir')}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-white/[0.08]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8290A5]">Valor</p>
              <p className="text-xl font-black text-[#16C784] tabular-nums leading-none">
                R$ {Number(selecionada.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <Link
              href={`/missoes/${selecionada.id}`}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-xs transition-colors"
            >
              Ver missão
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
