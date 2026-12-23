'use client';

import { useEffect, useRef } from 'react';
import type { ScrollExperienceState } from '../types';

const TOTAL_FRAMES = 180;

function frameUrl(index: number): string {
  const num = String(Math.min(TOTAL_FRAMES, Math.max(1, index + 1))).padStart(3, '0');
  return `/assets/3d/frames/frame_${num}.webp`;
}

interface ScrollVideoCanvasProps {
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
}

export function ScrollVideoCanvas({ scrollRef }: ScrollVideoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const images: Array<HTMLImageElement | null> = new Array(TOTAL_FRAMES).fill(null);
    const loadedFlags: boolean[] = new Array(TOTAL_FRAMES).fill(false);

    let rafId = 0;
    let currentFrameFloat = 0;
    let lastDrawnIndex = -1;
    let cancelled = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDrawnIndex = -1; // força redesenho no novo tamanho
    };

    const drawFrame = (img: HTMLImageElement) => {
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      const iw = img.naturalWidth || 1920;
      const ih = img.naturalHeight || 1080;

      // Cover sem distorção
      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.fillStyle = '#091321';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, dx, dy, dw, dh);
    };

    const findNearestLoaded = (targetIdx: number): HTMLImageElement | null => {
      if (loadedFlags[targetIdx] && images[targetIdx]) return images[targetIdx];
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const prev = targetIdx - offset;
        if (prev >= 0 && loadedFlags[prev] && images[prev]) return images[prev];
        const next = targetIdx + offset;
        if (next < TOTAL_FRAMES && loadedFlags[next] && images[next]) return images[next];
      }
      return null;
    };

    const loadIndex = (idx: number) => {
      if (cancelled || images[idx]) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = frameUrl(idx);
      img.onload = () => {
        if (cancelled) return;
        loadedFlags[idx] = true;
        if (idx === 0 && lastDrawnIndex === -1) {
          drawFrame(img);
          lastDrawnIndex = 0;
        }
      };
      images[idx] = img;
    };

    resize();
    window.addEventListener('resize', resize);

    // Carrega frame 1 imediatamente para First Paint instantâneo
    loadIndex(0);

    // Pré-carregamento inteligente em 2 ondas: frames pares primeiro (fluidez rápida), depois ímpares
    for (let i = 2; i < TOTAL_FRAMES; i += 2) {
      loadIndex(i);
    }
    const secondWaveTimer = window.setTimeout(() => {
      if (cancelled) return;
      for (let i = 1; i < TOTAL_FRAMES; i += 2) {
        loadIndex(i);
      }
    }, 350);

    const renderLoop = (now: number) => {
      if (cancelled) return;
      const { storyProgress, progress } = scrollRef.current;

      // Enquanto o usuário está parado no topo (Hero), anima suavemente em loop (ping-pong) os primeiros frames
      // para a cidade e o executor ficarem vivos imediatamente; ao rolar, o scroll assume o controle total.
      let targetFrame: number;
      if (storyProgress < 0.015 && progress < 0.05) {
        const idleMaxFrame = 26;
        const cycle = (Math.sin(now * 0.0011 - Math.PI / 2) + 1) * 0.5;
        targetFrame = cycle * idleMaxFrame;
      } else {
        const effectiveProgress = progress > 0.85 ? 0.96 : Math.min(1, Math.max(0, storyProgress));
        targetFrame = effectiveProgress * (TOTAL_FRAMES - 1);
      }

      // Interpolação suave (inércia cinematográfica)
      currentFrameFloat += (targetFrame - currentFrameFloat) * 0.14;
      const idx = Math.round(currentFrameFloat);

      if (idx !== lastDrawnIndex) {
        const img = findNearestLoaded(idx);
        if (img) {
          drawFrame(img);
          lastDrawnIndex = idx;
        }
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelled = true;
      window.clearTimeout(secondWaveTimer);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafId);
    };
  }, [scrollRef]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#091321]" aria-hidden="true">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Gradiente discreto apenas à esquerda para leitura limpa dos textos sobre a cidade */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(9,19,33,0.90) 0%, rgba(9,19,33,0.48) 34%, rgba(9,19,33,0.0) 60%)',
        }}
      />
    </div>
  );
}
