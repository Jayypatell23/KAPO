"use client";

import { useMemo } from "react";
import { ROOFTOP_ANCHORS } from "@/lib/constants";

const WALL_PALETTE = [
  "#F4DFC8", // warm sandstone plaster
  "#FAD2B4", // terracotta peach
  "#E5F0F5", // sky-washed pol house
  "#F7E8A4", // turmeric marigold wall
  "#F5CFC8", // dusty rose
  "#D9ECD0", // pastel mint
  "#ECE4DB", // limestone cream
  "#FFD8A8", // saffron wash
];

const PARAPET_ACCENTS = ["#FF6B1A", "#1BA8F0", "#FFC933", "#E11D84", "#0E9F6E"];
const TANK_COLORS = ["#1E293B", "#2563EB", "#E2E8F0", "#0F172A"];

interface BuildingData {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  wallColor: string;
  accentColor: string;
  hasTank: boolean;
  tankColor: string;
  hasFlags: boolean;
}

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface AhmedabadCityProps {
  detailLevel?: number;
}

/**
 * Procedural Ahmedabad Uttarayan rooftop skyline:
 * - 8 signature player terraces matching ROOFTOP_ANCHORS
 * - Traditional Gujarati pol houses, parapet walls, rooftop water tanks, stairwell huts, and festival toran flags
 * - Distant hazy skyline ring for cinematic scale without heavy GPU cost
 */
export function AhmedabadCity({ detailLevel = 0.85 }: AhmedabadCityProps) {
  const { houses, skyline } = useMemo(() => {
    const houseCount = Math.round(52 * detailLevel);
    const items: BuildingData[] = [];

    for (let i = 0; i < houseCount; i++) {
      const angle = (i / houseCount) * Math.PI * 2 + seeded(i * 3) * 0.35;
      const ring = i % 3;
      const radius = 50 + ring * 20 + seeded(i * 7) * 14;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const w = 8 + seeded(i * 11) * 9;
      const d = 8 + seeded(i * 13) * 9;
      const h = 7 + seeded(i * 17) * 12 - ring * 1.2;

      items.push({
        id: `house-${i}`,
        x,
        z,
        w,
        d,
        h,
        wallColor: WALL_PALETTE[i % WALL_PALETTE.length],
        accentColor: PARAPET_ACCENTS[i % PARAPET_ACCENTS.length],
        hasTank: seeded(i * 23) > 0.38,
        tankColor: TANK_COLORS[i % TANK_COLORS.length],
        hasFlags: seeded(i * 29) > 0.45 && ring < 2,
      });
    }

    // Inner courtyard low old-city pol blocks
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * Math.PI * 2 + 0.2;
      const r = 14 + seeded(j * 41) * 12;
      items.push({
        id: `inner-${j}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        w: 6.5 + seeded(j * 43) * 4.5,
        d: 6.5 + seeded(j * 47) * 4.5,
        h: 4.5 + seeded(j * 53) * 4.2,
        wallColor: WALL_PALETTE[(j + 2) % WALL_PALETTE.length],
        accentColor: PARAPET_ACCENTS[(j + 1) % PARAPET_ACCENTS.length],
        hasTank: seeded(j * 59) > 0.55,
        tankColor: TANK_COLORS[(j + 1) % TANK_COLORS.length],
        hasFlags: true,
      });
    }

    const farCount = Math.round(30 * detailLevel);
    const farBlocks: Array<{ id: string; x: number; z: number; w: number; d: number; h: number }> =
      [];
    for (let k = 0; k < farCount; k++) {
      const a = (k / farCount) * Math.PI * 2;
      const r = 128 + seeded(k * 71) * 38;
      farBlocks.push({
        id: `skyline-${k}`,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        w: 14 + seeded(k * 73) * 14,
        d: 14 + seeded(k * 79) * 14,
        h: 12 + seeded(k * 83) * 28,
      });
    }

    return { houses: items, skyline: farBlocks };
  }, [detailLevel]);

  return (
    <group>
      {/* Warm sunlit ground plane spanning beneath Ahmedabad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[520, 520]} />
        <meshStandardMaterial color="#D8BC98" roughness={0.95} />
      </mesh>

      {/* Festive Sabarmati-inspired courtyard road cross */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
        <ringGeometry args={[28, 33, 40]} />
        <meshStandardMaterial color="#BFA892" roughness={0.9} />
      </mesh>

      {/* 8 Player Launch Rooftops matching ROOFTOP_ANCHORS */}
      {ROOFTOP_ANCHORS.map((anchor, idx) => {
        const towerH = anchor.y - 1.2;
        const accent = PARAPET_ACCENTS[idx % PARAPET_ACCENTS.length];
        return (
          <group key={`anchor-roof-${idx}`} position={[anchor.x, 0, anchor.z]}>
            {/* Building body */}
            <mesh position={[0, towerH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[10.5, towerH, 10.5]} />
              <meshStandardMaterial color={WALL_PALETTE[idx % WALL_PALETTE.length]} roughness={0.85} />
            </mesh>
            {/* Terrace floor */}
            <mesh position={[0, towerH + 0.12, 0]} receiveShadow>
              <boxGeometry args={[10.9, 0.24, 10.9]} />
              <meshStandardMaterial color="#EFE7DA" roughness={0.9} />
            </mesh>
            {/* Colored parapet wall strips */}
            <mesh position={[0, towerH + 0.65, 5.2]}>
              <boxGeometry args={[10.9, 0.9, 0.35]} />
              <meshStandardMaterial color={accent} roughness={0.7} />
            </mesh>
            <mesh position={[0, towerH + 0.65, -5.2]}>
              <boxGeometry args={[10.9, 0.9, 0.35]} />
              <meshStandardMaterial color={accent} roughness={0.7} />
            </mesh>
            <mesh position={[5.2, towerH + 0.65, 0]}>
              <boxGeometry args={[0.35, 0.9, 10.9]} />
              <meshStandardMaterial color={accent} roughness={0.7} />
            </mesh>
            <mesh position={[-5.2, towerH + 0.65, 0]}>
              <boxGeometry args={[0.35, 0.9, 10.9]} />
              <meshStandardMaterial color={accent} roughness={0.7} />
            </mesh>
            {/* Rooftop water tank */}
            <mesh position={[-3.4, towerH + 1.5, -3.3]} castShadow>
              <cylinderGeometry args={[0.95, 0.95, 1.9, 10]} />
              <meshStandardMaterial color="#1E293B" roughness={0.5} />
            </mesh>
            {/* Decorative festival umbrella / canopy corner */}
            <mesh position={[3.2, towerH + 2.3, -3.0]}>
              <coneGeometry args={[2.0, 0.85, 6]} />
              <meshStandardMaterial color={idx % 2 === 0 ? "#FF6B1A" : "#FFC933"} roughness={0.65} />
            </mesh>
            {/* Firki (kite spool) marker on center terrace */}
            <mesh position={[0, towerH + 0.8, 0]}>
              <cylinderGeometry args={[0.45, 0.45, 1.1, 10]} />
              <meshStandardMaterial color="#D94D00" roughness={0.55} />
            </mesh>
          </group>
        );
      })}

      {/* Traditional Gujarati pol houses */}
      {houses.map((b) => (
        <group key={b.id} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={b.wallColor} roughness={0.88} />
          </mesh>
          {/* Terrace lip / parapet */}
          <mesh position={[0, b.h + 0.35, 0]}>
            <boxGeometry args={[b.w + 0.35, 0.7, b.d + 0.35]} />
            <meshStandardMaterial color={b.accentColor} roughness={0.75} />
          </mesh>
          {/* Stairwell head (chhatri / ota) */}
          <mesh position={[b.w * 0.24, b.h + 1.45, -b.d * 0.24]}>
            <boxGeometry args={[b.w * 0.34, 1.8, b.d * 0.34]} />
            <meshStandardMaterial color="#F5F0E6" roughness={0.85} />
          </mesh>
          {/* Water tank */}
          {b.hasTank && (
            <mesh position={[-b.w * 0.25, b.h + 1.25, b.d * 0.2]}>
              <cylinderGeometry args={[0.7, 0.7, 1.3, 8]} />
              <meshStandardMaterial color={b.tankColor} roughness={0.55} />
            </mesh>
          )}
          {/* Festival fluttering bunting flags on terrace */}
          {b.hasFlags && (
            <group position={[0, b.h + 1.55, b.d * 0.46]}>
              <mesh position={[-1.4, 0, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.42, 0.7, 3]} />
                <meshStandardMaterial color="#FF6B1A" />
              </mesh>
              <mesh position={[0, -0.05, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.42, 0.7, 3]} />
                <meshStandardMaterial color="#FFC933" />
              </mesh>
              <mesh position={[1.4, 0, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.42, 0.7, 3]} />
                <meshStandardMaterial color="#1BA8F0" />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Distant Ahmedabad skyline silhouette */}
      {skyline.map((s) => (
        <mesh key={s.id} position={[s.x, s.h / 2, s.z]}>
          <boxGeometry args={[s.w, s.h, s.d]} />
          <meshStandardMaterial color="#C8D6E5" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
