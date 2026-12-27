"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { SkyEnvironment } from "@/game/scenes/SkyEnvironment";
import { AhmedabadCity } from "@/game/scenes/AhmedabadCity";
import { KiteMesh } from "@/game/entities/KiteMesh";
import type { KiteColors, KiteDesignId, KitePatternId } from "@/types/game";

interface HeroKiteDef {
  designId: KiteDesignId;
  colors: KiteColors;
  pattern: KitePatternId;
  base: [number, number, number];
  phase: number;
}

const HERO_KITES: HeroKiteDef[] = [
  {
    designId: "classic",
    colors: { primary: "#FF6B1A", secondary: "#FFC933", accent: "#0B1D3A", tail: "#FF6B1A" },
    pattern: "diamond",
    base: [-8, 30, 12],
    phase: 0,
  },
  {
    designId: "fighter",
    colors: { primary: "#EF233C", secondary: "#FFFDF7", accent: "#0B1D3A", tail: "#FFC933" },
    pattern: "stripe",
    base: [10, 34, 8],
    phase: 1.8,
  },
  {
    designId: "butterfly",
    colors: { primary: "#1BA8F0", secondary: "#FFC933", accent: "#FFFFFF", tail: "#FF6B1A" },
    pattern: "sunburst",
    base: [2, 38, -2],
    phase: 3.2,
  },
  {
    designId: "premium",
    colors: { primary: "#0B1D3A", secondary: "#FFC933", accent: "#FF6B1A", tail: "#FFC933" },
    pattern: "mandala",
    base: [-16, 35, -4],
    phase: 4.5,
  },
];

function HeroScene() {
  const timeRef = useRef(0);

  useFrame(({ camera }, delta) => {
    timeRef.current += Math.min(delta, 0.05);
    const t = timeRef.current;
    camera.position.set(Math.sin(t * 0.14) * 14, 30 + Math.sin(t * 0.25) * 1.6, 48);
    camera.lookAt(0, 29, -4);
  });

  return (
    <>
      <SkyEnvironment daylightMode="golden" cloudCount={10} windSpeed={6} shadows={false} />
      <AhmedabadCity detailLevel={0.45} />
      {HERO_KITES.map((k, i) => (
        <AnimatedHeroKite key={i} kite={k} />
      ))}
    </>
  );
}

function AnimatedHeroKite({ kite }: { kite: HeroKiteDef }) {
  const pos = useRef({ x: kite.base[0], y: kite.base[1], z: kite.base[2] });
  const rot = useRef({ x: -0.2, y: 0.2, z: 0 });

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + kite.phase;
    pos.current.x = kite.base[0] + Math.sin(t * 0.6) * 4.5;
    pos.current.y = kite.base[1] + Math.cos(t * 0.85) * 2.2;
    pos.current.z = kite.base[2] + Math.sin(t * 0.4) * 2.5;
    rot.current.z = -Math.cos(t * 0.6) * 0.24;
    rot.current.x = -0.18 + Math.sin(t * 0.85) * 0.14;
  });

  return (
    <KiteMesh
      designId={kite.designId}
      colors={kite.colors}
      pattern={kite.pattern}
      position={pos.current}
      rotation={rot.current}
      anchor={{ x: kite.base[0] * 1.2, y: 12, z: 36 }}
      stringTension={0.68}
      flutterPhase={kite.phase}
      showString
    />
  );
}

/**
 * Lightweight animated 3D hero sky tuned for fast landing page load and low GPU usage.
 */
export function HeroCanvas() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [0, 30, 48], fov: 50, near: 0.5, far: 380 }}
        gl={{ antialias: true, powerPreference: "low-power" }}
      >
        <HeroScene />
      </Canvas>
    </div>
  );
}
