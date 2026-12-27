"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { ROOFTOP_ANCHORS } from "@/lib/constants";
import {
  getBuildingFacadeTexture,
  getConcreteTexture,
  getWaterTankTexture,
} from "@/game/textures/proceduralPbr";

// Muted twilight Ahmedabad rooftop & exposed-brick palette matching the photo
const FACADE_COLORS = [
  "#6C6A68", // dark weathered cement
  "#7D594B", // exposed red-brown brick terrace wall
  "#8C857D", // muted aged plaster
  "#5B5D60", // shadowed concrete grey
  "#968074", // dusty sandstone
  "#697074", // dusk blue-grey wash
  "#7C7870", // olive-cement aged wall
];

interface BuildingData {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  colorIdx: number;
  hasTank: boolean;
  hasAntenna: boolean;
  crowdCount: number;
}

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface AhmedabadCityProps {
  detailLevel?: number;
}

/**
 * Photorealistic dusk Ahmedabad Uttarayan skyline:
 * - Dark-warm weathered concrete & exposed brick rooftops silhouetted against sunset haze
 * - Instanced festival crowd silhouettes lining terrace parapets (zero FPS hit!)
 * - Ribbed black water tanks, antennas, muted dusk neem/banyan trees, and hazy far skyline
 */
export function AhmedabadCity({ detailLevel = 0.85 }: AhmedabadCityProps) {
  const concreteTex = useMemo(() => getConcreteTexture(2), []);
  const groundTex = useMemo(() => getConcreteTexture(18), []);
  const tankTex = useMemo(() => getWaterTankTexture(), []);
  const facadeTextures = useMemo(
    () => FACADE_COLORS.map((hex, i) => getBuildingFacadeTexture(hex, 2 + (i % 2), 3)),
    []
  );

  const { houses, trees, skyline, crowdPositions } = useMemo(() => {
    const houseCount = Math.round(72 * detailLevel);
    const items: BuildingData[] = [];
    const crowd: Array<{ x: number; y: number; z: number; color: string; s: number }> = [];
    const crowdColors = ["#1A1718", "#241E1E", "#1F2226", "#7A2024", "#A4491D", "#C8C2BA"];

    const addCrowdOnRoof = (cx: number, cz: number, rw: number, rd: number, rh: number, n: number, seedBase: number) => {
      for (let p = 0; p < n; p++) {
        const edge = p % 2 === 0 ? rd * 0.42 : -rd * 0.42;
        const offsetX = (seeded(seedBase + p * 7.3) - 0.5) * (rw * 0.78);
        crowd.push({
          x: cx + offsetX,
          y: rh + 0.5,
          z: cz + edge + (seeded(seedBase + p * 11.1) - 0.5) * 0.6,
          color: crowdColors[Math.floor(seeded(seedBase + p * 13.7) * crowdColors.length)],
          s: 0.9 + seeded(seedBase + p * 19.3) * 0.28,
        });
      }
    };

    for (let i = 0; i < houseCount; i++) {
      const angle = (i / houseCount) * Math.PI * 2 + seeded(i * 3) * 0.22;
      const ring = i % 3;
      const radius = 44 + ring * 18 + seeded(i * 7) * 12;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const w = 9 + seeded(i * 11) * 9;
      const d = 9 + seeded(i * 13) * 9;
      const h = 8 + seeded(i * 17) * 11 - ring * 0.6;
      const crowdCount = ring < 2 && seeded(i * 41) > 0.32 ? 3 + Math.floor(seeded(i * 43) * 5) : 0;

      items.push({
        id: `house-${i}`,
        x,
        z,
        w,
        d,
        h,
        colorIdx: i % FACADE_COLORS.length,
        hasTank: seeded(i * 23) > 0.35,
        hasAntenna: seeded(i * 31) > 0.55,
        crowdCount,
      });
      if (crowdCount > 0) addCrowdOnRoof(x, z, w, d, h, crowdCount, i * 100);
    }

    // Inner old-city crowded roofs visible across the bottom edge
    for (let j = 0; j < 20; j++) {
      const a = (j / 20) * Math.PI * 2 + 0.14;
      const r = 14 + seeded(j * 41) * 16;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const w = 7.5 + seeded(j * 43) * 4.5;
      const d = 7.5 + seeded(j * 47) * 4.5;
      const h = 4.2 + seeded(j * 53) * 3.5;
      items.push({
        id: `inner-${j}`,
        x,
        z,
        w,
        d,
        h,
        colorIdx: (j + 1) % FACADE_COLORS.length,
        hasTank: seeded(j * 59) > 0.45,
        hasAntenna: seeded(j * 61) > 0.6,
        crowdCount: 4,
      });
      addCrowdOnRoof(x, z, w, d, h, 4, 9000 + j * 100);
    }

    const treeItems: Array<{ id: string; x: number; z: number; s: number }> = [];
    for (let t = 0; t < Math.round(16 * detailLevel); t++) {
      const a = (t / 16) * Math.PI * 2 + 0.35;
      const r = 28 + seeded(t * 91) * 48;
      treeItems.push({
        id: `tree-${t}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        s: 0.9 + seeded(t * 97) * 0.9,
      });
    }

    const farCount = Math.round(34 * detailLevel);
    const farBlocks: Array<{ id: string; x: number; z: number; w: number; d: number; h: number }> =
      [];
    for (let k = 0; k < farCount; k++) {
      const a = (k / farCount) * Math.PI * 2;
      const r = 118 + seeded(k * 71) * 38;
      farBlocks.push({
        id: `skyline-${k}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        w: 14 + seeded(k * 73) * 14,
        d: 14 + seeded(k * 79) * 14,
        h: 11 + seeded(k * 83) * 24,
      });
    }

    return { houses: items, trees: treeItems, skyline: farBlocks, crowdPositions: crowd };
  }, [detailLevel]);

  return (
    <group>
      {/* Shadowed twilight urban base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[520, 520]} />
        <meshStandardMaterial map={groundTex} color="#524D4A" roughness={0.96} />
      </mesh>

      {/* 8 Player Launch Rooftops (chhat) matching ROOFTOP_ANCHORS */}
      {ROOFTOP_ANCHORS.map((anchor, idx) => {
        const towerH = anchor.y - 1.2;
        const facade = facadeTextures[idx % facadeTextures.length];
        return (
          <group key={`anchor-roof-${idx}`} position={[anchor.x, 0, anchor.z]}>
            <mesh position={[0, towerH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[11.2, towerH, 11.2]} />
              <meshStandardMaterial map={facade} roughness={0.92} />
            </mesh>
            <mesh position={[0, towerH + 0.12, 0]} receiveShadow>
              <boxGeometry args={[11.5, 0.24, 11.5]} />
              <meshStandardMaterial map={concreteTex} color="#686461" roughness={0.95} />
            </mesh>
            <mesh position={[0, towerH + 0.65, 5.55]}>
              <boxGeometry args={[11.5, 0.95, 0.34]} />
              <meshStandardMaterial map={concreteTex} color="#5D5855" roughness={0.92} />
            </mesh>
            <mesh position={[0, towerH + 0.65, -5.55]}>
              <boxGeometry args={[11.5, 0.95, 0.34]} />
              <meshStandardMaterial map={concreteTex} color="#5D5855" roughness={0.92} />
            </mesh>
            <mesh position={[5.55, towerH + 0.65, 0]}>
              <boxGeometry args={[0.34, 0.95, 11.5]} />
              <meshStandardMaterial map={concreteTex} color="#5D5855" roughness={0.92} />
            </mesh>
            <mesh position={[-5.55, towerH + 0.65, 0]}>
              <boxGeometry args={[0.34, 0.95, 11.5]} />
              <meshStandardMaterial map={concreteTex} color="#5D5855" roughness={0.92} />
            </mesh>
            <mesh position={[-3.6, towerH + 1.45, -3.5]} castShadow>
              <cylinderGeometry args={[0.92, 0.92, 1.85, 14]} />
              <meshStandardMaterial map={tankTex} roughness={0.55} />
            </mesh>
          </group>
        );
      })}

      {/* Dense dusk-silhouetted surrounding houses */}
      {houses.map((b) => (
        <group key={b.id} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial map={facadeTextures[b.colorIdx]} roughness={0.94} />
          </mesh>
          <mesh position={[0, b.h + 0.25, 0]}>
            <boxGeometry args={[b.w + 0.3, 0.5, b.d + 0.3]} />
            <meshStandardMaterial map={concreteTex} color="#5F5B58" roughness={0.94} />
          </mesh>
          <mesh position={[b.w * 0.24, b.h + 1.35, -b.d * 0.24]}>
            <boxGeometry args={[b.w * 0.34, 1.85, b.d * 0.34]} />
            <meshStandardMaterial map={concreteTex} color="#76706A" roughness={0.92} />
          </mesh>
          {b.hasTank && (
            <mesh position={[-b.w * 0.26, b.h + 1.15, b.d * 0.2]}>
              <cylinderGeometry args={[0.68, 0.68, 1.3, 10]} />
              <meshStandardMaterial map={tankTex} roughness={0.55} />
            </mesh>
          )}
          {b.hasAntenna && (
            <mesh position={[b.w * 0.3, b.h + 2.8, b.d * 0.25]}>
              <cylinderGeometry args={[0.04, 0.06, 4.4, 5]} />
              <meshStandardMaterial color="#27292E" roughness={0.7} />
            </mesh>
          )}
        </group>
      ))}

      {/* Instanced rooftop Uttarayan festival crowd silhouettes */}
      <RooftopCrowd positions={crowdPositions} />

      {/* Dusk-toned tree canopies peeking between rooftops */}
      {trees.map((t) => (
        <group key={t.id} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 4.8, 0]}>
            <cylinderGeometry args={[0.35, 0.55, 9.6, 6]} />
            <meshStandardMaterial color="#3A312A" roughness={0.95} />
          </mesh>
          <mesh position={[0, 10.6, 0]}>
            <dodecahedronGeometry args={[3.4, 1]} />
            <meshStandardMaterial color="#3B4232" roughness={0.96} />
          </mesh>
          <mesh position={[2.0, 9.6, 1.1]}>
            <dodecahedronGeometry args={[2.5, 1]} />
            <meshStandardMaterial color="#454D3A" roughness={0.96} />
          </mesh>
        </group>
      ))}

      {/* Hazy distant skyline melting smoothly into peach horizon fog */}
      {skyline.map((s) => (
        <mesh key={s.id} position={[s.x, s.h / 2, s.z]}>
          <boxGeometry args={[s.w, s.h, s.d]} />
          <meshStandardMaterial color="#9E9389" roughness={0.98} />
        </mesh>
      ))}
    </group>
  );
}

function RooftopCrowd({
  positions,
}: {
  positions: Array<{ x: number; y: number; z: number; color: string; s: number }>;
}) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const initialized = useRef(false);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(() => {
    if (initialized.current || !bodyRef.current || !headRef.current) return;
    positions.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 0.65 * p.s, p.z);
      dummy.scale.set(0.36 * p.s, 1.3 * p.s, 0.28 * p.s);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bodyRef.current!.setMatrixAt(i, dummy.matrix);
      bodyRef.current!.setColorAt(i, new THREE.Color(p.color));

      dummy.position.set(p.x, p.y + 1.48 * p.s, p.z);
      dummy.scale.setScalar(0.22 * p.s);
      dummy.updateMatrix();
      headRef.current!.setMatrixAt(i, dummy.matrix);
      headRef.current!.setColorAt(i, new THREE.Color("#2B2320"));
    });
    bodyRef.current.instanceMatrix.needsUpdate = true;
    headRef.current.instanceMatrix.needsUpdate = true;
    if (bodyRef.current.instanceColor) bodyRef.current.instanceColor.needsUpdate = true;
    if (headRef.current.instanceColor) headRef.current.instanceColor.needsUpdate = true;
    initialized.current = true;
  });

  if (positions.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, positions.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, positions.length]}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}
