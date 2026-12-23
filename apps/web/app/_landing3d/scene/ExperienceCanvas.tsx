'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ActiveSceneId, DeviceTier, ScrollExperienceState } from '../types';

interface ExperienceCanvasProps {
  tier: DeviceTier;
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
  activeScene: ActiveSceneId;
  hasCompletionImage: boolean;
}

const STAGE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAGE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexCity;
  uniform sampler2D uTexShield;
  uniform sampler2D uTexComplete;
  uniform float uMixShield;
  uniform float uMixComplete;
  uniform float uTime;
  uniform vec2 uPointer;

  varying vec2 vUv;

  void main() {
    // Micro-parallax ultra-suave sem qualquer distorção de geometria
    vec2 uv = clamp(vUv + uPointer * 0.008, 0.001, 0.999);

    vec3 cCity = texture2D(uTexCity, uv).rgb;
    vec3 cShield = texture2D(uTexShield, uv).rgb;
    vec3 cComplete = texture2D(uTexComplete, uv).rgb;

    vec3 color = mix(cCity, cShield, uMixShield);
    color = mix(color, cComplete, uMixComplete);

    // Respiração luminosa sutil apenas nos pontos esmeralda originais da arte (rotas, pin, escudo)
    float emeraldMask = smoothstep(0.10, 0.36, color.g - max(color.r, color.b));
    float pulse = sin(uTime * 1.8 - (vUv.x * 3.5 + vUv.y * 2.0)) * 0.5 + 0.5;
    color += vec3(0.06, 0.55, 0.36) * emeraldMask * pulse * 0.28;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const BOKEH_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.45 + aPhase) * 0.22;
    pos.x += cos(uTime * 0.3 + aPhase) * 0.12;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aScale * uPixelRatio * (18.0 / -mvPosition.z);
    vAlpha = 0.25 + 0.45 * (0.5 + 0.5 * sin(uTime * 1.1 + aPhase));
  }
`;

const BOKEH_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    // Glow circular macio (nunca quadrado ou chapado)
    float soft = pow(1.0 - d * 2.0, 2.4);
    gl_FragColor = vec4(0.33, 0.96, 0.69, soft * vAlpha);
  }
`;

function CrispStudioStage({
  scrollRef,
}: {
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
}) {
  const { viewport } = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const city = loader.load('/assets/3d/city_hero.jpg');
    const shield = loader.load('/assets/3d/escrow_shield.jpg');
    const complete = loader.load('/assets/3d/mission_complete.jpg');
    [city, shield, complete].forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
    });
    return { city, shield, complete };
  }, []);

  useEffect(() => {
    return () => {
      textures.city.dispose();
      textures.shield.dispose();
      textures.complete.dispose();
    };
  }, [textures]);

  const uniforms = useMemo(
    () => ({
      uTexCity: { value: textures.city },
      uTexShield: { value: textures.shield },
      uTexComplete: { value: textures.complete },
      uMixShield: { value: 0 },
      uMixComplete: { value: 0 },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    [textures]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { storyProgress, progress, pointerX, pointerY } = scrollRef.current;

    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      const uPtr = matRef.current.uniforms.uPointer.value as THREE.Vector2;
      uPtr.x = THREE.MathUtils.damp(uPtr.x, pointerX, 3.5, dt);
      uPtr.y = THREE.MathUtils.damp(uPtr.y, pointerY, 3.5, dt);

      const targetShield =
        progress > 0.82 ? 0 : storyProgress >= 0.45 && storyProgress < 0.74 ? 1 : 0;
      const targetComplete =
        progress > 0.82 ? 0 : storyProgress >= 0.74 ? 1 : 0;

      matRef.current.uniforms.uMixShield.value = THREE.MathUtils.damp(
        matRef.current.uniforms.uMixShield.value as number,
        targetShield,
        4.0,
        dt
      );
      matRef.current.uniforms.uMixComplete.value = THREE.MathUtils.damp(
        matRef.current.uniforms.uMixComplete.value as number,
        targetComplete,
        4.0,
        dt
      );
    }

    // Movimento cinematográfico suave de câmera (zoom suave na Cena 02 + leve órbita no mouse)
    const isOpportunity = storyProgress >= 0.2 && storyProgress < 0.45 && progress < 0.82;
    const targetZ = isOpportunity ? 5.15 : 6.1;
    const targetX = (isOpportunity ? 0.55 : 0) + pointerX * 0.22;
    const targetY = (isOpportunity ? -0.18 : 0) + pointerY * 0.14;

    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 3.0, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetY, 3.0, dt);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, targetZ, 3.0, dt);
    state.camera.lookAt(0, 0, 0);

    if (meshRef.current) {
      meshRef.current.rotation.y = THREE.MathUtils.damp(
        meshRef.current.rotation.y,
        pointerX * 0.035,
        3.0,
        dt
      );
      meshRef.current.rotation.x = THREE.MathUtils.damp(
        meshRef.current.rotation.x,
        -pointerY * 0.022,
        3.0,
        dt
      );
    }
  });

  const aspect = 16 / 9;
  const planeW = Math.max(viewport.width * 1.12, viewport.height * aspect * 1.12);
  const planeH = planeW / aspect;

  return (
    <mesh ref={meshRef} position={[0, 0, -0.4]}>
      <planeGeometry args={[planeW, planeH, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={STAGE_VERTEX_SHADER}
        fragmentShader={STAGE_FRAGMENT_SHADER}
        uniforms={uniforms}
      />
    </mesh>
  );
}

function DelicateBokehLayer({ tier }: { tier: DeviceTier }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const count = tier === 'mobile' ? 22 : 55;

  const { positions, scales, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sc = new Float32Array(count);
    const ph = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);

      // Concentra as partículas suaves no lado direito/centro (nunca poluindo o texto à esquerda)
      pos[i * 3] = r1 * 7.5 - 1.2;
      pos[i * 3 + 1] = (r2 - 0.5) * 6.5;
      pos[i * 3 + 2] = r3 * 1.8 + 0.3;

      sc[i] = 1.4 + r3 * 2.4;
      ph[i] = r2 * Math.PI * 2;
    }

    return { positions: pos, scales: sc, phases: ph };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.5) : 1 },
    }),
    []
  );

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={BOKEH_VERTEX_SHADER}
        fragmentShader={BOKEH_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function ExperienceCanvas({
  tier,
  scrollRef,
}: ExperienceCanvasProps) {
  const dpr: [number, number] =
    tier === 'desktop' ? [1, 1.75] : tier === 'tablet' ? [1, 1.3] : [1, 1];

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#091321]" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0, 6.1], fov: 42, near: 0.1, far: 40 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      >
        <color attach="background" args={['#091321']} />
        <Suspense fallback={null}>
          <CrispStudioStage scrollRef={scrollRef} />
          <DelicateBokehLayer tier={tier} />
        </Suspense>
      </Canvas>

      {/* Gradiente apenas no terço esquerdo para contraste do texto, mantendo a cidade 100% nítida */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(9,19,33,0.92) 0%, rgba(9,19,33,0.58) 34%, rgba(9,19,33,0.0) 62%)',
        }}
      />
    </div>
  );
}
