"use client";

import { useMemo } from "react";
import { ROOFTOP_ANCHORS } from "@/lib/constants";
import {
  getBuildingFacadeTexture,
  getConcreteTexture,
  getWaterTankTexture,
} from "@/game/textures/proceduralPbr";

// Realistic muted weathered Indian neighborhood plaster palette
const FACADE_COLORS = [
  "#D4C9BA", // weathered cream plaster
  "#C8BDB0", // dusty stone grey
  "#D7BFA8", // muted sandstone
  "#BFC8CC", // faded sky cement
  "#C9B2A8", // aged terracotta plaster
  "#D6CFA8", // pale faded yellow
  "#B8C2B6", // muted sage cement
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
  hasClothes: boolean;
  hasTree: boolean;
}

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface AhmedabadCityProps {
  detailLevel?: number;
}

/**
 * Grounded, photorealistic Indian neighborhood rooftop environment (chhat):
 * - Weathered concrete terraces with parapet walls & expansion joints
 * - Multi-story plaster houses with procedural window grids, iron grilles & chhajja ledges
 * - Ribbed black Sintex plastic water tanks, metal TV/cable poles, clotheslines with garments
 * - Neighborhood neem/mango tree canopies peeking between houses
 * - Spare colorful patangs & spools resting on the player's terrace
 */
export function AhmedabadCity({ detailLevel = 0.85 }: AhmedabadCityProps) {
  const concreteTex = useMemo(() => getConcreteTexture(2), []);
  const groundTex = useMemo(() => getConcreteTexture(18), []);
  const tankTex = useMemo(() => getWaterTankTexture(), []);
  const facadeTextures = useMemo(
    () => FACADE_COLORS.map((hex, i) => getBuildingFacadeTexture(hex, 2 + (i % 2), 3)),
    []
  );

  const { houses, trees, skyline } = useMemo(() => {
    const houseCount = Math.round(64 * detailLevel);
    const items: BuildingData[] = [];

    for (let i = 0; i < houseCount; i++) {
      const angle = (i / houseCount) * Math.PI * 2 + seeded(i * 3) * 0.25;
      const ring = i % 3;
      const radius = 48 + ring * 18 + seeded(i * 7) * 12;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const w = 9 + seeded(i * 11) * 9;
      const d = 9 + seeded(i * 13) * 9;
      const h = 7.5 + seeded(i * 17) * 11 - ring * 0.8;

      items.push({
        id: `house-${i}`,
        x,
        z,
        w,
        d,
        h,
        colorIdx: i % FACADE_COLORS.length,
        hasTank: seeded(i * 23) > 0.3,
        hasAntenna: seeded(i * 31) > 0.55,
        hasClothes: seeded(i * 29) > 0.52 && ring < 2,
        hasTree: seeded(i * 37) > 0.72,
      });
    }

    // Dense inner old-city residential blocks directly visible from the rooftop
    for (let j = 0; j < 18; j++) {
      const a = (j / 18) * Math.PI * 2 + 0.14;
      const r = 13 + seeded(j * 41) * 15;
      items.push({
        id: `inner-${j}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        w: 7 + seeded(j * 43) * 5,
        d: 7 + seeded(j * 47) * 5,
        h: 5.2 + seeded(j * 53) * 4.5,
        colorIdx: (j + 2) % FACADE_COLORS.length,
        hasTank: seeded(j * 59) > 0.42,
        hasAntenna: seeded(j * 61) > 0.6,
        hasClothes: j % 2 === 0,
        hasTree: false,
      });
    }

    const treeItems: Array<{ id: string; x: number; z: number; s: number }> = [];
    for (let t = 0; t < Math.round(18 * detailLevel); t++) {
      const a = (t / 18) * Math.PI * 2 + 0.35;
      const r = 24 + seeded(t * 91) * 46;
      treeItems.push({
        id: `tree-${t}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        s: 0.9 + seeded(t * 97) * 0.9,
      });
    }

    const farCount = Math.round(32 * detailLevel);
    const farBlocks: Array<{ id: string; x: number; z: number; w: number; d: number; h: number }> =
      [];
    for (let k = 0; k < farCount; k++) {
      const a = (k / farCount) * Math.PI * 2;
      const r = 122 + seeded(k * 71) * 38;
      farBlocks.push({
        id: `skyline-${k}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        w: 14 + seeded(k * 73) * 14,
        d: 14 + seeded(k * 79) * 14,
        h: 11 + seeded(k * 83) * 24,
      });
    }

    return { houses: items, trees: treeItems, skyline: farBlocks };
  }, [detailLevel]);

  return (
    <group>
      {/* Grounded weathered concrete urban base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[520, 520]} />
        <meshStandardMaterial map={groundTex} color="#8D8B84" roughness={0.96} />
      </mesh>

      {/* 8 Player Launch Rooftops (chhat) matching ROOFTOP_ANCHORS */}
      {ROOFTOP_ANCHORS.map((anchor, idx) => {
        const towerH = anchor.y - 1.2;
        const facade = facadeTextures[idx % facadeTextures.length];
        return (
          <group key={`anchor-roof-${idx}`} position={[anchor.x, 0, anchor.z]}>
            {/* Multi-story house body with window facade */}
            <mesh position={[0, towerH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[11.2, towerH, 11.2]} />
              <meshStandardMaterial map={facade} roughness={0.9} />
            </mesh>
            {/* Weathered concrete terrace floor */}
            <mesh position={[0, towerH + 0.12, 0]} receiveShadow>
              <boxGeometry args={[11.5, 0.24, 11.5]} />
              <meshStandardMaterial map={concreteTex} roughness={0.95} />
            </mesh>
            {/* Grey concrete parapet walls */}
            <mesh position={[0, towerH + 0.65, 5.55]}>
              <boxGeometry args={[11.5, 0.95, 0.34]} />
              <meshStandardMaterial map={concreteTex} color="#A6A39B" roughness={0.92} />
            </mesh>
            <mesh position={[0, towerH + 0.65, -5.55]}>
              <boxGeometry args={[11.5, 0.95, 0.34]} />
              <meshStandardMaterial map={concreteTex} color="#A6A39B" roughness={0.92} />
            </mesh>
            <mesh position={[5.55, towerH + 0.65, 0]}>
              <boxGeometry args={[0.34, 0.95, 11.5]} />
              <meshStandardMaterial map={concreteTex} color="#A6A39B" roughness={0.92} />
            </mesh>
            <mesh position={[-5.55, towerH + 0.65, 0]}>
              <boxGeometry args={[0.34, 0.95, 11.5]} />
              <meshStandardMaterial map={concreteTex} color="#A6A39B" roughness={0.92} />
            </mesh>
            {/* Ribbed black plastic Sintex water tank */}
            <mesh position={[-3.6, towerH + 1.45, -3.5]} castShadow>
              <cylinderGeometry args={[0.92, 0.92, 1.85, 14]} />
              <meshStandardMaterial map={tankTex} roughness={0.55} />
            </mesh>
            {/* Stack of spare colorful patangs resting on terrace corner */}
            <group position={[3.2, towerH + 0.28, -2.5]} rotation={[-Math.PI / 2, 0, 0.4]}>
              <mesh>
                <planeGeometry args={[1.2, 1.2]} />
                <meshStandardMaterial color="#E6D52E" roughness={0.7} />
              </mesh>
              <mesh position={[0.15, 0.1, 0.04]} rotation={[0, 0, 0.25]}>
                <planeGeometry args={[1.1, 1.1]} />
                <meshStandardMaterial color="#7C3AED" roughness={0.7} />
              </mesh>
              <mesh position={[-0.2, 0.25, 0.07]} rotation={[0, 0, -0.35]}>
                <planeGeometry args={[1.05, 1.05]} />
                <meshStandardMaterial color="#E11D48" roughness={0.7} />
              </mesh>
            </group>
            {/* Spare orange-rimmed charkhi spool on floor */}
            <mesh position={[2.2, towerH + 0.45, -1.6]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.18, 0.18, 0.55, 12]} />
              <meshStandardMaterial color="#E65214" roughness={0.55} />
            </mesh>
          </group>
        );
      })}

      {/* Dense surrounding neighborhood houses */}
      {houses.map((b) => (
        <group key={b.id} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              map={facadeTextures[b.colorIdx]}
              roughness={0.92}
            />
          </mesh>
          {/* Weathered flat concrete roof slab & lip */}
          <mesh position={[0, b.h + 0.25, 0]}>
            <boxGeometry args={[b.w + 0.3, 0.5, b.d + 0.3]} />
            <meshStandardMaterial map={concreteTex} color="#9A9891" roughness={0.94} />
          </mesh>
          {/* Concrete stairwell room (mumty) */}
          <mesh position={[b.w * 0.24, b.h + 1.35, -b.d * 0.24]}>
            <boxGeometry args={[b.w * 0.34, 1.85, b.d * 0.34]} />
            <meshStandardMaterial map={concreteTex} color="#BFB9AE" roughness={0.92} />
          </mesh>
          {/* Ribbed black Sintex water tank */}
          {b.hasTank && (
            <mesh position={[-b.w * 0.26, b.h + 1.15, b.d * 0.2]}>
              <cylinderGeometry args={[0.68, 0.68, 1.3, 10]} />
              <meshStandardMaterial map={tankTex} roughness={0.55} />
            </mesh>
          )}
          {/* Rooftop metal antenna / cable pole */}
          {b.hasAntenna && (
            <mesh position={[b.w * 0.3, b.h + 2.8, b.d * 0.25]}>
              <cylinderGeometry args={[0.04, 0.06, 4.4, 5]} />
              <meshStandardMaterial color="#475569" roughness={0.6} />
            </mesh>
          )}
          {/* Clothesline with hanging garments (authentic Indian chhat detail) */}
          {b.hasClothes && (
            <group position={[0, b.h + 1.3, b.d * 0.32]}>
              <mesh position={[-1.1, 0, 0]}>
                <planeGeometry args={[0.75, 1.0]} />
                <meshStandardMaterial color="#B33A3A" roughness={0.85} side={2} />
              </mesh>
              <mesh position={[-0.1, -0.08, 0]}>
                <planeGeometry args={[0.7, 0.9]} />
                <meshStandardMaterial color="#D8C7AE" roughness={0.85} side={2} />
              </mesh>
              <mesh position={[0.9, 0.02, 0]}>
                <planeGeometry args={[0.78, 1.05]} />
                <meshStandardMaterial color="#4A6B82" roughness={0.85} side={2} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Realistic muted green neem/mango tree canopies peeking between rooftops */}
      {trees.map((t) => (
        <group key={t.id} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 4.8, 0]}>
            <cylinderGeometry args={[0.35, 0.55, 9.6, 6]} />
            <meshStandardMaterial color="#5C4B3B" roughness={0.95} />
          </mesh>
          <mesh position={[0, 10.6, 0]}>
            <dodecahedronGeometry args={[3.4, 1]} />
            <meshStandardMaterial color="#4F6B46" roughness={0.95} />
          </mesh>
          <mesh position={[2.0, 9.6, 1.1]}>
            <dodecahedronGeometry args={[2.5, 1]} />
            <meshStandardMaterial color="#5E7B52" roughness={0.95} />
          </mesh>
          <mesh position={[-1.9, 9.9, -1.2]}>
            <dodecahedronGeometry args={[2.4, 1]} />
            <meshStandardMaterial color="#455F3E" roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Hazy distant skyline melting into atmospheric fog */}
      {skyline.map((s) => (
        <mesh key={s.id} position={[s.x, s.h / 2, s.z]}>
          <boxGeometry args={[s.w, s.h, s.d]} />
          <meshStandardMaterial color="#A8B5C0" roughness={0.98} />
        </mesh>
      ))}
    </group>
  );
}
