'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ActiveSceneId, DeviceTier, ScrollExperienceState } from '../types';

interface ExperienceCanvasProps {
  tier: DeviceTier;
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
  activeScene: ActiveSceneId;
  hasCompletionImage: boolean;
}

function AmbientEmeraldParticles({
  tier,
  scrollRef,
}: {
  tier: DeviceTier;
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = tier === 'mobile' ? 45 : tier === 'tablet' ? 75 : 120;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      arr[i * 3] = (r1 - 0.5) * 16;
      arr[i * 3 + 1] = (r2 - 0.5) * 10;
      arr[i * 3 + 2] = (r3 - 0.5) * 6;
    }
    return arr;
  }, [count]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { pointerX, pointerY, progress } = scrollRef.current;

    if (pointsRef.current) {
      pointsRef.current.rotation.y = THREE.MathUtils.damp(
        pointsRef.current.rotation.y,
        pointerX * 0.12 + t * 0.025,
        2.5,
        dt
      );
      pointsRef.current.rotation.x = THREE.MathUtils.damp(
        pointsRef.current.rotation.x,
        pointerY * 0.08,
        2.5,
        dt
      );
      pointsRef.current.position.y = Math.sin(t * 0.35) * 0.25 + progress * 1.4;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#54F5B0"
        size={tier === 'mobile' ? 0.04 : 0.055}
        transparent
        opacity={0.5}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function ExperienceCanvas({
  tier,
  scrollRef,
  activeScene,
  hasCompletionImage,
}: ExperienceCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [smoothScene, setSmoothScene] = useState<ActiveSceneId>(activeScene);

  useEffect(() => {
    setSmoothScene(activeScene);
  }, [activeScene]);

  // Parallax 3D suave em 60fps seguindo o mouse e o scroll
  useEffect(() => {
    let rafId = 0;
    let curX = 0;
    let curY = 0;

    const tick = () => {
      const { pointerX, pointerY, storyProgress, progress } = scrollRef.current;
      curX += (pointerX - curX) * 0.06;
      curY += (pointerY - curY) * 0.06;

      if (stageRef.current) {
        const isOpportunity = storyProgress >= 0.2 && storyProgress < 0.48 && progress < 0.82;
        const scale = isOpportunity ? 1.14 : 1.03;
        const tx = isOpportunity ? -4.5 + curX * -1.4 : curX * -1.4;
        const ty = isOpportunity ? -3.0 + curY * 1.1 : curY * 1.1;
        const rx = tier === 'desktop' ? curY * 2.2 : 0;
        const ry = tier === 'desktop' ? curX * -2.6 : 0;

        stageRef.current.style.transform = `perspective(1200px) translate3d(${tx}%, ${ty}%, 0) scale(${scale}) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [scrollRef, tier]);

  const showCity =
    smoothScene === 'hero' ||
    smoothScene === 'conexao' ||
    smoothScene === 'oportunidade' ||
    smoothScene === 'final';
  const showShield = smoothScene === 'protecao' || (smoothScene === 'conclusao' && !hasCompletionImage);
  const showComplete = smoothScene === 'conclusao' && hasCompletionImage;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#091321]" aria-hidden="true">
      {/* Palco 3D Fotorrealista (Renders Nano Banana com Parallax + Zoom Cinematográfico) */}
      <div
        ref={stageRef}
        className="absolute inset-0 will-change-transform transition-[filter] duration-700"
      >
        {/* Cena Cidade 3D + Executor */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/3d/city_hero.jpg"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-out ${
            showCity ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Cena Escudo Escrow 3D */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/3d/escrow_shield.jpg"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-out ${
            showShield ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Cena Conclusão 3D */}
        {hasCompletionImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/assets/3d/mission_complete.jpg"
            alt=""
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-out ${
              showComplete ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      {/* Camada WebGL Three.js ultra-leve: partículas esmeralda em profundidade */}
      {tier !== 'fallback' && (
        <div className="absolute inset-0">
          <Canvas
            dpr={tier === 'desktop' ? [1, 1.5] : [1, 1]}
            camera={{ position: [0, 0, 7], fov: 45 }}
            gl={{ antialias: false, powerPreference: 'high-performance', alpha: true }}
          >
            <Suspense fallback={null}>
              <AmbientEmeraldParticles tier={tier} scrollRef={scrollRef} />
            </Suspense>
          </Canvas>
        </div>
      )}

      {/* Gradiente sutil à esquerda para legibilidade perfeita mantendo a arte 3D aberta à direita */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#091321]/90 via-[#091321]/35 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#091321]/50 via-transparent to-[#091321]/85" />
    </div>
  );
}
