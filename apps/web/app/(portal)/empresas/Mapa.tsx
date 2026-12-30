'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
export default function Mapa({ lista, pos }: any) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const m = L.map(ref.current, { scrollWheelZoom: false });
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles © Esri', maxZoom: 19 },
    ).addTo(m);
    const bounds = L.latLngBounds([]);
    const grupos = new Map<string, any[]>();
    for (const t of lista) {
      const l = t.detalhes.local,
        key = l.lat + ',' + l.lng;
      if (!grupos.has(key)) grupos.set(key, []);
      grupos.get(key)!.push(t);
    }
    for (const itens of grupos.values()) {
      const { lat, lng } = itens[0].detalhes.local;
      bounds.extend([lat, lng]);
      const box = document.createElement('div');
      box.style.cssText = 'max-height:175px;overflow:auto';
      for (const t of itens) {
        const a = document.createElement('a');
        a.href = '/empresas?vaga=' + encodeURIComponent(t.id);
        a.textContent =
          t.funcao +
          ' · ' +
          new Date(t.inicio).toLocaleDateString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
          }) +
          ' · R$ ' +
          (t.centavos / 100).toFixed(2).replace('.', ',');
        a.style.cssText = 'display:block;padding:6px;color:#047857';
        box.append(a);
      }
      L.marker([lat, lng], {
        title: itens[0].detalhes.local.nome,
        icon: L.divIcon({
          className: '',
          html:
            '<strong style="display:grid;place-items:center;color:white;background:#047857;border:2px solid white;border-radius:50%;height:34px;box-shadow:0 2px 8px #0004">' +
            itens.length +
            '</strong>',
          iconSize: [34, 34],
        }),
      })
        .addTo(m)
        .bindPopup(box);
    }
    if (pos) {
      bounds.extend([pos.lat, pos.lng]);
      L.circleMarker([pos.lat, pos.lng], { color: '#2563eb', fillOpacity: 1 })
        .addTo(m)
        .bindTooltip('Você');
    }
    if (bounds.isValid())
      m.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
    return () => {
      m.remove();
    };
  }, [lista, pos]);
  return (
    <div
      ref={ref}
      aria-label="Mapa das diárias"
      className="relative z-0 h-80 rounded-2xl overflow-hidden"
    />
  );
}
