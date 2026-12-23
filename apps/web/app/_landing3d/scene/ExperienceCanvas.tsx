'use client';

import { Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DeviceTier, ScrollExperienceState } from '../types';
import { CityScene } from './CityScene';
import { EscrowShieldScene } from './EscrowShieldScene';

interface ExperienceCanvasProps {
  tier: DeviceTier;
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
}

function CameraRig({
  scrollRef,
  tier,
}: {
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
  tier: DeviceTier;
}) {
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { storyProgress, progress, pointerX, pointerY } = scrollRef.current;

    const zoomOutMobile = tier === 'mobile' ? 1.32 : 1;

    if (progress > 0.82) {
      // Seção 9: retorno à cidade 3D em composição ampla
      targetPos.set(9.5 * zoomOutMobile, 7.2 * zoomOutMobile, 10.5 * zoomOutMobile);
      targetLook.set(0, 0, 0);
    } else if (storyProgress >= 0.45) {
      // Cenas 03 e 04: foco cinematográfico no Escudo Escrow / Conclusão
      targetPos.set(pointerX * 0.8, 0.6 + pointerY * 0.4, 5.8 * zoomOutMobile);
      targetLook.set(0, 0, 0);
    } else if (storyProgress >= 0.2) {
      // Cena 02: aproximação em um bairro/oportunidade
      targetPos.set(
        4.6 * zoomOutMobile + pointerX * 0.6,
        4.2 * zoomOutMobile + pointerY * 0.3,
        5.4 * zoomOutMobile
      );
      targetLook.set(0.8, 0.2, 0.4);
    } else {
      // Hero + Cena 01: visão isométrica cinematográfica da cidade
      targetPos.set(
        8.6 * zoomOutMobile + pointerX * 0.9,
        6.8 * zoomOutMobile + pointerY * 0.45,
        9.2 * zoomOutMobile
      );
      targetLook.set(0, -0.3, 0);
    }

    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetPos.x, 3.2, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetPos.y, 3.2, dt);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, targetPos.z, 3.2, dt);

    currentLook.x = THREE.MathUtils.damp(currentLook.x, targetLook.x, 3.5, dt);
    currentLook.y = THREE.MathUtils.damp(currentLook.y, targetLook.y, 3.5, dt);
    currentLook.z = THREE.MathUtils.damp(currentLook.z, targetLook.z, 3.5, dt);

    state.camera.lookAt(currentLook);
  });

  return null;
}

export default function ExperienceCanvas({ tier, scrollRef }: ExperienceCanvasProps) {
  const dpr: [number, number] =
    tier === 'desktop' ? [1, 1.75] : tier === 'tablet' ? [1, 1.3] : [1, 1];

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ position: [9, 7, 9.5], fov: 42, near: 0.1, far: 80 }}
        gl={{ antialias: tier !== 'mobile', powerPreference: 'high-performance', alpha: true }}
      >
        <color attach="background" args={['#091321']} />
        <fog attach="fog" args={['#091321', 12, 32]} />

        <ambientLight intensity={0.45} color="#B8D0EB" />
        <directionalLight position={[10, 16, 10]} intensity={1.35} color="#F5F8FC" />
        <pointLight position={[-6, 6, -4]} intensity={1.2} color="#16C784" distance={24} />
        <pointLight position={[5, 3, 6]} intensity={0.7} color="#54F5B0" distance={18} />

        <Suspense fallback={null}>
          <CameraRig scrollRef={scrollRef} tier={tier} />
          <CityScene tier={tier} scrollRef={scrollRef} />
          <EscrowShieldScene tier={tier} scrollRef={scrollRef} />
        </Suspense>
      </Canvas>

      {/* Vinheta cinematográfica para máxima legibilidade do texto */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#091321]/75 via-[#091321]/30 to-[#091321]/90" />
    </div>
  );
}
