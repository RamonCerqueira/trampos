'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from './api';

export function useGps() {
  const [posicao, definir] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [aviso, avisar] = useState('');
  const leitura = useRef(0);
  const localizar = useCallback((salvar = false) => {
    const vez = ++leitura.current;
    if (!navigator.geolocation) {
      avisar('Localização indisponível neste navegador.');
      return;
    }
    avisar('Buscando localização atual…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (vez !== leitura.current) return;
        const ponto = {
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        definir(ponto);
        avisar(
          'Localização do dispositivo · precisão de ' +
            Math.round(coords.accuracy) +
            ' m',
        );
        if (salvar)
          void apiFetch('/api/usuarios/localizacao', {
            method: 'PATCH',
            body: JSON.stringify(ponto),
          }).catch(() => {});
      },
      (err) => {
        if (vez !== leitura.current) return;
        definir(null);
        avisar(
          err.code === 1
            ? 'Permita a localização no navegador e toque em Ativar GPS.'
            : 'Não foi possível localizar você. Tente de novo com o GPS ativado.',
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  }, []);
  useEffect(() => {
    localizar();
    const voltar = () => {
      if (!document.hidden) localizar();
    };
    document.addEventListener('visibilitychange', voltar);
    return () => {
      leitura.current++;
      document.removeEventListener('visibilitychange', voltar);
    };
  }, [localizar]);
  return { posicao, aviso, localizar };
}
