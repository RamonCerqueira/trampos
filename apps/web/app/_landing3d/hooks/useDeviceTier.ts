'use client';

import { useEffect, useState } from 'react';
import type { DeviceTier } from '../types';

function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function useDeviceTier(): { tier: DeviceTier; reducedMotion: boolean; ready: boolean } {
  const [tier, setTier] = useState<DeviceTier>('fallback');
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    const mediaReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const prefersReduced = mediaReduced.matches;
      setReducedMotion(prefersReduced);

      if (prefersReduced || !supportsWebGL()) {
        setTier('fallback');
        setReady(true);
        return;
      }

      const width = window.innerWidth;
      const cores = navigator.hardwareConcurrency ?? 4;

      if (width < 768 || cores <= 2) {
        setTier('mobile');
      } else if (width < 1100) {
        setTier('tablet');
      } else {
        setTier('desktop');
      }
      setReady(true);
    };

    evaluate();
    window.addEventListener('resize', evaluate);
    mediaReduced.addEventListener('change', evaluate);

    return () => {
      window.removeEventListener('resize', evaluate);
      mediaReduced.removeEventListener('change', evaluate);
    };
  }, []);

  return { tier, reducedMotion, ready };
}
