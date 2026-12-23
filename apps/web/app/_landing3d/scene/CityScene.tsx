'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DeviceTier, ScrollExperienceState } from '../types';

interface CitySceneProps {
  tier: DeviceTier;
  scrollRef: React.MutableRefObject<ScrollExperienceState>;
}

interface BuildingSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind: 'tower' | 'commercial' | 'residential';
  accent: boolean;
}

interface TreeSpec {
  x: number;
  z: number;
  scale: number;
}

interface MarkerSpec {
  x: number;
  y: number;
  z: number;
  phase: number;
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function CityScene({ tier, scrollRef }: CitySceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const buildingsMeshRef = useRef<THREE.InstancedMesh>(null);
  const roofsMeshRef = useRef<THREE.InstancedMesh>(null);
  const treesMeshRef = useRef<THREE.InstancedMesh>(null);
  const markersGroupRef = useRef<THREE.Group>(null);
  const travelersRef = useRef<THREE.InstancedMesh>(null);
  const executorRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const burstRingRef = useRef<THREE.Mesh>(null);

  const gridRadius = tier === 'mobile' ? 4 : tier === 'tablet' ? 5 : 6;

  const { buildings, trees, markers, routes, routeGeometries } = useMemo(() => {
    const rand = seededRandom(4207);
    const bList: BuildingSpec[] = [];
    const tList: TreeSpec[] = [];
    const mList: MarkerSpec[] = [];

    const spacing = 1.65;

    for (let gx = -gridRadius; gx <= gridRadius; gx++) {
      for (let gz = -gridRadius; gz <= gridRadius; gz++) {
        // Ruas principais (cruzamentos abertos)
        if (gx === 0 || gz === 0 || Math.abs(gx) === 3 || Math.abs(gz) === 3) {
          continue;
        }

        const x = gx * spacing;
        const z = gz * spacing;
        const distCenter = Math.hypot(gx, gz);

        // Praças urbanas com árvores
        if ((Math.abs(gx) === 2 && Math.abs(gz) === 2) || (gx === -1 && gz === 2)) {
          const count = tier === 'mobile' ? 2 : 4;
          for (let i = 0; i < count; i++) {
            tList.push({
              x: x + (rand() - 0.5) * 0.9,
              z: z + (rand() - 0.5) * 0.9,
              scale: 0.7 + rand() * 0.5,
            });
          }
          continue;
        }

        const isDowntown = distCenter < 2.8;
        const kind: BuildingSpec['kind'] = isDowntown
          ? 'tower'
          : rand() > 0.45
            ? 'commercial'
            : 'residential';

        const h =
          kind === 'tower'
            ? 2.1 + rand() * 3.2
            : kind === 'commercial'
              ? 0.9 + rand() * 1.4
              : 0.55 + rand() * 0.75;

        const w = 0.75 + rand() * 0.45;
        const d = 0.75 + rand() * 0.45;
        const accent = rand() > 0.62;

        bList.push({ x, z, w, h, d, kind, accent });

        if (accent && mList.length < (tier === 'mobile' ? 5 : 9) && distCenter < 4.8) {
          mList.push({
            x,
            y: h + 0.55,
            z,
            phase: rand() * Math.PI * 2,
          });
        }
      }
    }

    // Rotas luminosas conectando pontos da cidade
    const routeCurves: THREE.CatmullRomCurve3[] = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.95, 0.14, 0),
        new THREE.Vector3(-2.0, 0.22, 0),
        new THREE.Vector3(0, 0.25, 0),
        new THREE.Vector3(0, 0.22, 2.5),
        new THREE.Vector3(0, 0.14, 4.95),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(4.95, 0.14, 0),
        new THREE.Vector3(2.2, 0.2, 0),
        new THREE.Vector3(0, 0.25, 0),
        new THREE.Vector3(0, 0.2, -2.5),
        new THREE.Vector3(0, 0.14, -4.95),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.95, 0.14, -4.95),
        new THREE.Vector3(-4.95, 0.2, 0),
        new THREE.Vector3(-1.5, 0.22, 4.95),
        new THREE.Vector3(4.95, 0.14, 4.95),
      ]),
    ];

    const tubeGeos = routeCurves.map(
      (curve) => new THREE.TubeGeometry(curve, tier === 'mobile' ? 28 : 48, 0.04, 6, false)
    );

    return {
      buildings: bList,
      trees: tList,
      markers: mList,
      routes: routeCurves,
      routeGeometries: tubeGeos,
    };
  }, [gridRadius, tier]);

  useEffect(() => {
    return () => {
      routeGeometries.forEach((geo) => geo.dispose());
    };
  }, [routeGeometries]);

  // Preencher InstancedMeshes uma única vez
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (buildingsMeshRef.current && roofsMeshRef.current) {
      buildings.forEach((b, i) => {
        dummy.position.set(b.x, b.h / 2, b.z);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        buildingsMeshRef.current?.setMatrixAt(i, dummy.matrix);

        if (b.kind === 'tower') {
          color.set('#13243B');
        } else if (b.kind === 'commercial') {
          color.set('#101D30');
        } else {
          color.set('#0D1829');
        }
        buildingsMeshRef.current?.setColorAt(i, color);

        // Friso luminoso sutil no topo
        dummy.position.set(b.x, b.h + 0.03, b.z);
        dummy.scale.set(b.w * 0.86, 0.06, b.d * 0.86);
        dummy.updateMatrix();
        roofsMeshRef.current?.setMatrixAt(i, dummy.matrix);

        color.set(b.accent ? '#16C784' : '#1E3350');
        roofsMeshRef.current?.setColorAt(i, color);
      });

      buildingsMeshRef.current.instanceMatrix.needsUpdate = true;
      if (buildingsMeshRef.current.instanceColor) {
        buildingsMeshRef.current.instanceColor.needsUpdate = true;
      }
      roofsMeshRef.current.instanceMatrix.needsUpdate = true;
      if (roofsMeshRef.current.instanceColor) {
        roofsMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (treesMeshRef.current) {
      trees.forEach((t, i) => {
        dummy.position.set(t.x, 0.35 * t.scale, t.z);
        dummy.scale.set(0.32 * t.scale, 0.72 * t.scale, 0.32 * t.scale);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        treesMeshRef.current?.setMatrixAt(i, dummy.matrix);
      });
      treesMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [buildings, trees]);

  const travelerDummy = useMemo(() => new THREE.Object3D(), []);
  const travelerCount = routes.length * 2;

  // Circuito do personagem Executor cumprindo várias missões pela cidade
  const executorCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.95, 0.05, 0),
          new THREE.Vector3(-1.8, 0.05, 0),
          new THREE.Vector3(0, 0.05, 0),
          new THREE.Vector3(0, 0.05, 3.2),
          new THREE.Vector3(0, 0.05, 4.95),
          new THREE.Vector3(3.2, 0.05, 4.95),
          new THREE.Vector3(4.95, 0.05, 4.95),
          new THREE.Vector3(4.95, 0.05, 0),
          new THREE.Vector3(2.2, 0.05, 0),
          new THREE.Vector3(0, 0.05, -2.8),
          new THREE.Vector3(0, 0.05, -4.95),
          new THREE.Vector3(-4.95, 0.05, -4.95),
        ],
        true
      ),
    []
  );
  const executorNextPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { storyProgress, pointerX, pointerY, progress } = scrollRef.current;

    if (rootRef.current) {
      // Cidade visível no Hero, Cena 01, Cena 02 e retorna grandiosa no CTA Final
      const hideForShield = storyProgress > 0.45 && storyProgress < 0.94 && progress < 0.82;
      const targetScale = hideForShield ? 0.001 : 1;
      const nextScale = THREE.MathUtils.damp(rootRef.current.scale.x, targetScale, 4.5, dt);
      rootRef.current.scale.setScalar(nextScale);
      rootRef.current.visible = nextScale > 0.02;

      const targetRotY = -Math.PI * 0.22 + pointerX * 0.14 + progress * 0.45;
      const targetRotX = pointerY * 0.05;
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, targetRotY, 3.2, dt);
      rootRef.current.rotation.x = THREE.MathUtils.damp(rootRef.current.rotation.x, targetRotX, 3.2, dt);
    }

    // Marcadores pulsando suavemente
    if (markersGroupRef.current && rootRef.current?.visible) {
      markersGroupRef.current.children.forEach((child, idx) => {
        const spec = markers[idx];
        if (!spec) return;
        const pulse = Math.sin(t * 2.4 + spec.phase) * 0.14;
        child.position.y = spec.y + pulse;
        child.rotation.y = t * 0.8 + spec.phase;
      });
    }

    // Animação do personagem Executor percorrendo e cumprindo várias missões
    if (executorRef.current && rootRef.current?.visible) {
      const cycleSpeed = 0.045;
      const rawU = (t * cycleSpeed) % 1;

      // 4 paradas estratégicas de missão ao longo do circuito (0.15, 0.40, 0.65, 0.90)
      const stops = [0.15, 0.4, 0.65, 0.9];
      const stopWindow = 0.032;
      let isExecuting = false;
      let stopProgress = 0;

      for (const s of stops) {
        const dist = Math.abs(rawU - s);
        if (dist < stopWindow) {
          isExecuting = true;
          stopProgress = 1 - dist / stopWindow;
          break;
        }
      }

      const pos = executorCurve.getPointAt(rawU);
      const lookU = (rawU + 0.012) % 1;
      executorNextPos.copy(executorCurve.getPointAt(lookU));

      executorRef.current.position.set(
        pos.x,
        isExecuting ? 0.08 + Math.abs(Math.sin(t * 7)) * 0.12 : 0.05 + Math.abs(Math.sin(t * 10)) * 0.04,
        pos.z
      );
      executorRef.current.lookAt(executorNextPos.x, executorRef.current.position.y, executorNextPos.z);

      // Animação de caminhada / comemoração
      const stride = isExecuting ? 0 : Math.sin(t * 11) * 0.55;
      if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = isExecuting ? -2.2 + Math.sin(t * 9) * 0.25 : -stride * 0.7;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = isExecuting ? -2.2 - Math.sin(t * 9) * 0.25 : stride * 0.7;
      }

      // Onda verde de "Missão Cumprida" ao concluir cada parada
      if (burstRingRef.current) {
        burstRingRef.current.visible = isExecuting;
        if (isExecuting) {
          const ringScale = 0.6 + stopProgress * 1.9;
          burstRingRef.current.scale.setScalar(ringScale);
        }
      }
    }

    // Executores / pacotes luminosos percorrendo rotas
    if (travelersRef.current && rootRef.current?.visible) {
      for (let i = 0; i < travelerCount; i++) {
        const curve = routes[i % routes.length];
        const speed = 0.09 + (i % 3) * 0.025;
        const offset = (i * 0.37) % 1;
        const u = (t * speed + offset) % 1;
        const pos = curve.getPointAt(u);
        travelerDummy.position.copy(pos);
        travelerDummy.position.y += 0.08;
        travelerDummy.scale.setScalar(0.16);
        travelerDummy.updateMatrix();
        travelersRef.current.setMatrixAt(i, travelerDummy.matrix);
      }
      travelersRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={rootRef} position={[0, -1.2, 0]}>
      {/* Base da maquete urbana */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#091321" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Grid urbano discreto */}
      <gridHelper args={[24, 24, '#16C784', '#13263E']} position={[0, 0.01, 0]} />

      {/* Edifícios, comércios e residências */}
      <instancedMesh ref={buildingsMeshRef} args={[undefined, undefined, buildings.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} metalness={0.35} />
      </instancedMesh>

      {/* Topos / frisos arquitetônicos */}
      <instancedMesh ref={roofsMeshRef} args={[undefined, undefined, buildings.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          emissive="#16C784"
          emissiveIntensity={0.35}
          roughness={0.35}
          metalness={0.4}
        />
      </instancedMesh>

      {/* Árvores nas praças */}
      {trees.length > 0 && (
        <instancedMesh ref={treesMeshRef} args={[undefined, undefined, trees.length]}>
          <coneGeometry args={[0.6, 1.3, 6]} />
          <meshStandardMaterial color="#138F62" roughness={0.75} metalness={0.05} />
        </instancedMesh>
      )}

      {/* Rotas luminosas */}
      {routeGeometries.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshBasicMaterial color="#16C784" transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Personagem 3D do Executor cumprindo várias missões pela cidade */}
      <group ref={executorRef} position={[0, 0.05, 0]}>
        {/* Cabeça */}
        <mesh position={[0, 0.92, 0]}>
          <sphereGeometry args={[0.17, 16, 16]} />
          <meshStandardMaterial color="#F5F8FC" roughness={0.35} metalness={0.1} />
        </mesh>
        {/* Visor / boné esmeralda */}
        <mesh position={[0, 0.98, 0.1]}>
          <boxGeometry args={[0.22, 0.06, 0.16]} />
          <meshStandardMaterial color="#16C784" emissive="#16C784" emissiveIntensity={0.6} />
        </mesh>
        {/* Tronco (jaqueta Trampos) */}
        <mesh position={[0, 0.58, 0]}>
          <boxGeometry args={[0.3, 0.38, 0.2]} />
          <meshStandardMaterial color="#16C784" emissive="#0E5A3D" emissiveIntensity={0.4} roughness={0.4} />
        </mesh>
        {/* Mochila de entregas / ferramentas */}
        <mesh position={[0, 0.6, -0.17]}>
          <boxGeometry args={[0.26, 0.32, 0.16]} />
          <meshStandardMaterial color="#101D30" roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Faixa refletiva neon na mochila */}
        <mesh position={[0, 0.62, -0.255]}>
          <boxGeometry args={[0.2, 0.06, 0.02]} />
          <meshBasicMaterial color="#54F5B0" />
        </mesh>
        {/* Braços */}
        <mesh ref={leftArmRef} position={[-0.21, 0.56, 0]}>
          <boxGeometry args={[0.09, 0.32, 0.09]} />
          <meshStandardMaterial color="#54F5B0" roughness={0.4} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.21, 0.56, 0]}>
          <boxGeometry args={[0.09, 0.32, 0.09]} />
          <meshStandardMaterial color="#54F5B0" roughness={0.4} />
        </mesh>
        {/* Pernas */}
        <mesh ref={leftLegRef} position={[-0.08, 0.22, 0]}>
          <boxGeometry args={[0.1, 0.34, 0.1]} />
          <meshStandardMaterial color="#1E3350" roughness={0.6} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.08, 0.22, 0]}>
          <boxGeometry args={[0.1, 0.34, 0.1]} />
          <meshStandardMaterial color="#1E3350" roughness={0.6} />
        </mesh>
        {/* Anel de conclusão quando completa uma missão */}
        <mesh ref={burstRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} visible={false}>
          <ringGeometry args={[0.35, 0.48, 28]} />
          <meshBasicMaterial color="#54F5B0" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Pontos em movimento nas rotas */}
      <instancedMesh ref={travelersRef} args={[undefined, undefined, travelerCount]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#54F5B0" />
      </instancedMesh>

      {/* Marcadores de missão flutuantes */}
      <group ref={markersGroupRef}>
        {markers.map((m, idx) => (
          <group key={idx} position={[m.x, m.y, m.z]}>
            <mesh>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial
                color="#54F5B0"
                emissive="#16C784"
                emissiveIntensity={1.4}
                roughness={0.2}
                metalness={0.5}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
              <ringGeometry args={[0.24, 0.34, 20]} />
              <meshBasicMaterial color="#16C784" transparent opacity={0.65} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
