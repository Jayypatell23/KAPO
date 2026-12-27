"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import { KITE_DESIGNS } from "@/lib/kites";
import { sampleStringCurve } from "@/game/physics/kitePhysics";
import type { KiteColors, KiteDesignId, KitePatternId, Vec3 } from "@/types/game";
import {
  getPatangCrossBowGeometry,
  getPatangSailGeometry,
  getPatangTexture,
} from "./PatangGeometry";

interface KiteMeshProps {
  designId: KiteDesignId;
  colors: KiteColors;
  pattern: KitePatternId;
  position: Vec3;
  rotation: Vec3;
  anchor: Vec3;
  stringTension: number;
  flutterPhase?: number;
  isCut?: boolean;
  isSelf?: boolean;
  isHighlighted?: boolean;
  label?: string;
  showString?: boolean;
}

/**
 * Reusable realistic 3D Indian Patang mesh:
 * - Curved diamond kagaj sail with custom pattern texture
 * - Central bamboo spine (thadda) & curved bow spar (kamman)
 * - Triangular tail (puchhdi) / butterfly ribbons animating in wind
 * - Sagging manjha string curve from player rooftop anchor
 */
export function KiteMesh({
  designId,
  colors,
  pattern,
  position,
  rotation,
  anchor,
  stringTension,
  flutterPhase = 0,
  isCut = false,
  isSelf = false,
  isHighlighted = false,
  label,
  showString = true,
}: KiteMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);

  const design = KITE_DESIGNS[designId] ?? KITE_DESIGNS.classic;
  const sailGeometry = useMemo(() => getPatangSailGeometry(), []);
  const bowGeometry = useMemo(() => getPatangCrossBowGeometry(), []);
  const texture = useMemo(() => getPatangTexture(pattern, colors), [pattern, colors]);

  // Keep string line updated efficiently
  const stringPoints = useMemo(() => {
    if (isCut || !showString) return null;
    return sampleStringCurve(anchor, position, stringTension, 10).map(
      (p) => [p.x, p.y, p.z] as [number, number, number]
    );
  }, [anchor, position, stringTension, isCut, showString]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.set(position.x, position.y, position.z);
      const subtleFlutter = isCut ? 0 : Math.sin(t * 7 + flutterPhase) * 0.045;
      groupRef.current.rotation.set(
        rotation.x + subtleFlutter * 0.5,
        rotation.y,
        rotation.z + subtleFlutter
      );
    }
    if (tailRef.current) {
      tailRef.current.rotation.z = Math.sin(t * 9.5 + flutterPhase) * 0.24;
      tailRef.current.rotation.x = Math.cos(t * 7.2 + flutterPhase) * 0.14;
    }
  });

  const stringColor = isHighlighted
    ? "#FF4D4F"
    : stringTension > 0.72
    ? "#FFDD66"
    : isSelf
    ? "#FFFDF7"
    : "#DCE7F2";

  return (
    <group>
      {/* Manjha string connecting rooftop anchor to kite */}
      {stringPoints && (
        <Line
          points={stringPoints}
          color={stringColor}
          lineWidth={isHighlighted ? 3.2 : isSelf ? 2.1 : 1.45}
          transparent
          opacity={isHighlighted ? 0.98 : stringTension > 0.68 ? 0.92 : 0.74}
        />
      )}

      {/* Kite body */}
      <group
        ref={groupRef}
        position={[position.x, position.y, position.z]}
        rotation={[rotation.x, rotation.y, rotation.z]}
        scale={[design.widthScale * 1.15, design.heightScale * 1.15, 1.15]}
      >
        {/* Diamond paper sail */}
        <mesh geometry={sailGeometry} castShadow>
          <meshStandardMaterial
            map={texture}
            roughness={0.55}
            metalness={designId === "premium" ? 0.22 : 0.02}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Central wooden spine (thadda) */}
        <mesh position={[0, 0, 0.09]}>
          <cylinderGeometry args={[0.022, 0.02, 2.52, 5]} />
          <meshStandardMaterial color="#8B5A2B" roughness={0.85} />
        </mesh>

        {/* Curved bamboo cross-spar (kamman) */}
        <mesh geometry={bowGeometry}>
          <meshStandardMaterial color="#8B5A2B" roughness={0.85} />
        </mesh>

        {/* Decorative bottom triangular fringe */}
        <group ref={tailRef} position={[0, -1.25, -0.05]}>
          <mesh position={[0, -0.25, 0]}>
            <coneGeometry args={[0.24, 0.52, 3]} />
            <meshStandardMaterial color={colors.tail} roughness={0.6} side={THREE.DoubleSide} />
          </mesh>

          {/* Flowing ribbon tail(s) */}
          <mesh position={[0, -0.95, 0]}>
            <planeGeometry args={[0.14, design.tailLength * 0.52]} />
            <meshStandardMaterial color={colors.tail} side={THREE.DoubleSide} roughness={0.7} />
          </mesh>

          {design.tailCount >= 2 && (
            <>
              <mesh position={[-0.36, -0.82, 0]} rotation={[0, 0, 0.28]}>
                <planeGeometry args={[0.11, design.tailLength * 0.42]} />
                <meshStandardMaterial
                  color={colors.secondary}
                  side={THREE.DoubleSide}
                  roughness={0.7}
                />
              </mesh>
              <mesh position={[0.36, -0.82, 0]} rotation={[0, 0, -0.28]}>
                <planeGeometry args={[0.11, design.tailLength * 0.42]} />
                <meshStandardMaterial
                  color={colors.secondary}
                  side={THREE.DoubleSide}
                  roughness={0.7}
                />
              </mesh>
            </>
          )}
        </group>

        {/* Subtle glowing halo for own kite during high tension / pull */}
        {isSelf && stringTension > 0.78 && !isCut && (
          <mesh position={[0, 0.1, 0.02]}>
            <ringGeometry args={[1.38, 1.48, 24]} />
            <meshBasicMaterial color="#FFC933" transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Target-in-range ring on nearby rivals for clear 3D depth perception */}
        {isHighlighted && !isSelf && !isCut && (
          <mesh position={[0, 0.1, 0.04]}>
            <ringGeometry args={[1.65, 1.9, 24]} />
            <meshBasicMaterial color="#FF6B1A" transparent opacity={0.82} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Lightweight player name badge for remote kites */}
        {label && !isSelf && (
          <Html position={[0, 1.85, 0]} center distanceFactor={36}>
            <div
              className={`pointer-events-none whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-md backdrop-blur-sm ${
                isHighlighted
                  ? "border-marigold-brand bg-saffron-brand/85"
                  : "border-white/30 bg-navy-deep/75"
              }`}
            >
              {label}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
