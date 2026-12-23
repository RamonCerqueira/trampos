'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DeviceTier, ScrollExperienceState } from '../types';

interface EscrowShieldSceneProps {
  tier: DeviceTier;
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
}

export function EscrowShieldScene({ tier, scrollRef }: EscrowShieldSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const coinRef = useRef<THREE.Group>(null);
  const shieldRef = useRef<THREE.Mesh>(null);
  const checkGroupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const particleCount = tier === 'mobile' ? 40 : 110;

  const particlePositions = useMemo(() => {
    const arr = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 * 5;
      const radius = 1.6 + ((i * 73) % 100) / 38;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = (((i * 37) % 100) / 100 - 0.5) * 3.8;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return arr;
  }, [particleCount]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { storyProgress, pointerX, pointerY, progress } = scrollRef.current;

    const isShieldZone = storyProgress >= 0.45 && storyProgress <= 0.96 && progress < 0.82;
    const isConclusion = storyProgress >= 0.74;

    if (rootRef.current) {
      const targetScale = isShieldZone ? 1 : 0.001;
      const s = THREE.MathUtils.damp(rootRef.current.scale.x, targetScale, 5, dt);
      rootRef.current.scale.setScalar(s);
      rootRef.current.visible = s > 0.02;

      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        pointerX * 0.28,
        3.5,
        dt
      );
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        pointerY * 0.16,
        3.5,
        dt
      );
    }

    if (!rootRef.current?.visible) return;

    if (coinRef.current) {
      coinRef.current.rotation.y = t * 0.9;
      coinRef.current.position.y = Math.sin(t * 1.6) * 0.12;
      const coinTargetScale = isConclusion ? 0.001 : 1;
      const cs = THREE.MathUtils.damp(coinRef.current.scale.x, coinTargetScale, 5, dt);
      coinRef.current.scale.setScalar(cs);
    }

    if (shieldRef.current) {
      shieldRef.current.rotation.y = -t * 0.35;
      shieldRef.current.rotation.z = Math.sin(t * 0.8) * 0.08;
      const shieldTarget = isConclusion ? 1.35 : 1;
      const ss = THREE.MathUtils.damp(shieldRef.current.scale.x, shieldTarget, 4, dt);
      shieldRef.current.scale.setScalar(ss);
    }

    if (checkGroupRef.current) {
      const checkTarget = isConclusion ? 1 : 0.001;
      const cks = THREE.MathUtils.damp(checkGroupRef.current.scale.x, checkTarget, 5.5, dt);
      checkGroupRef.current.scale.setScalar(cks);
      checkGroupRef.current.rotation.y = Math.sin(t * 1.1) * 0.2;
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.18;
      particlesRef.current.position.y = Math.sin(t * 0.7) * 0.15;
    }
  });

  return (
    <group ref={rootRef} position={[0, 0, 0]} visible={false}>
      {/* Moeda Digital (Escrow) */}
      <group ref={coinRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.18, 40]} />
          <meshStandardMaterial
            color="#16C784"
            emissive="#0F5C3F"
            emissiveIntensity={0.5}
            metalness={0.85}
            roughness={0.18}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.66, 0.05, 16, 40]} />
          <meshStandardMaterial
            color="#54F5B0"
            emissive="#54F5B0"
            emissiveIntensity={0.8}
            metalness={0.7}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Escudo de Vidro Esmeralda */}
      <mesh ref={shieldRef}>
        <icosahedronGeometry args={[1.65, 1]} />
        <meshPhysicalMaterial
          color="#16C784"
          emissive="#0A3A28"
          emissiveIntensity={0.35}
          roughness={0.12}
          metalness={0.1}
          transmission={0.62}
          thickness={0.7}
          transparent
          opacity={0.42}
          wireframe={false}
        />
      </mesh>

      {/* Halo estrutural do escudo */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.05, 0.025, 12, 64]} />
        <meshBasicMaterial color="#54F5B0" transparent opacity={0.45} />
      </mesh>

      {/* Símbolo de Confirmação (Cena 04 — Missão Cumprida) */}
      <group ref={checkGroupRef} scale={0.001}>
        <mesh>
          <torusGeometry args={[1.05, 0.09, 20, 48]} />
          <meshStandardMaterial
            color="#54F5B0"
            emissive="#16C784"
            emissiveIntensity={1.1}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
        {/* Perna curta do check */}
        <mesh position={[-0.28, -0.1, 0]} rotation={[0, 0, -Math.PI / 4]}>
          <boxGeometry args={[0.18, 0.55, 0.16]} />
          <meshStandardMaterial color="#F5F8FC" emissive="#54F5B0" emissiveIntensity={0.6} />
        </mesh>
        {/* Perna longa do check */}
        <mesh position={[0.18, 0.06, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.18, 1.05, 0.16]} />
          <meshStandardMaterial color="#F5F8FC" emissive="#54F5B0" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* Partículas verdes suaves */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial color="#54F5B0" size={0.055} transparent opacity={0.75} sizeAttenuation />
      </points>
    </group>
  );
}
