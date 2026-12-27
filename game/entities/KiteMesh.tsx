"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import { KITE_DESIGNS } from "@/lib/kites";
import { sampleStringCurve } from "@/game/physics/kitePhysics";
import { getPaperCrinkleBumpTexture } from "@/game/textures/proceduralPbr";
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
 * Realistic 3D Indian Patang:
 * - Crinkled translucent-feeling kagaj paper sail with bumpMap & paste patches
 * - Matte bamboo spine (thadda) & curved bow spar (kamman)
 * - Two-point knotted bridle (kanna) attaching taut black/charcoal manjha string
 * - Triangular tail (poonch) fluttering naturally with the breeze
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
  const crinkleBump = useMemo(() => getPaperCrinkleBumpTexture(), []);

  const stringPoints = useMemo(() => {
    if (isCut || !showString) return null;
    return sampleStringCurve(anchor, position, stringTension, 12).map(
      (p) => [p.x, p.y, p.z] as [number, number, number]
    );
  }, [anchor, position, stringTension, isCut, showString]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.set(position.x, position.y, position.z);
      const subtleFlutter = isCut ? 0 : Math.sin(t * 7.2 + flutterPhase) * 0.04;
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

  // Authentic glossy black / dark charcoal manjha against the bright sky, turning crimson when locked in duel
  const stringColor = isHighlighted
    ? "#E63946"
    : stringTension > 0.78
    ? "#0F172A"
    : isSelf
    ? "#1E293B"
    : "#334155";

  return (
    <group>
      {stringPoints && (
        <Line
          points={stringPoints}
          color={stringColor}
          lineWidth={isHighlighted ? 2.8 : isSelf ? 1.55 : 1.15}
          transparent
          opacity={isHighlighted ? 0.96 : isSelf ? 0.8 : 0.62}
        />
      )}

      <group
        ref={groupRef}
        position={[position.x, position.y, position.z]}
        rotation={[rotation.x, rotation.y, rotation.z]}
        scale={[design.widthScale * 1.18, design.heightScale * 1.18, 1.18]}
      >
        <mesh geometry={sailGeometry} castShadow>
          <meshStandardMaterial
            map={texture}
            bumpMap={crinkleBump}
            bumpScale={0.035}
            roughness={0.68}
            metalness={designId === "premium" ? 0.12 : 0.0}
            emissive={colors.primary}
            emissiveIntensity={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh position={[0, 0, 0.095]}>
          <cylinderGeometry args={[0.02, 0.018, 2.52, 6]} />
          <meshStandardMaterial color="#8E683C" roughness={0.88} />
        </mesh>

        <mesh geometry={bowGeometry}>
          <meshStandardMaterial color="#8E683C" roughness={0.88} />
        </mesh>

        {/* Authentic two-point knotted bridle (kanna) */}
        {!isCut && (
          <Line
            points={[
              [0, 0.56, 0.14],
              [0, 0.08, 0.72],
              [0, -0.58, 0.08],
            ]}
            color="#1E293B"
            lineWidth={1.1}
            transparent
            opacity={0.75}
          />
        )}

        <group ref={tailRef} position={[0, -1.26, -0.05]}>
          <mesh position={[0, -0.25, 0]}>
            <coneGeometry args={[0.25, 0.54, 3]} />
            <meshStandardMaterial
              color={colors.tail}
              bumpMap={crinkleBump}
              bumpScale={0.02}
              roughness={0.72}
              side={THREE.DoubleSide}
            />
          </mesh>

          <mesh position={[0, -0.88, 0]}>
            <planeGeometry args={[0.13, design.tailLength * 0.45]} />
            <meshStandardMaterial color={colors.tail} side={THREE.DoubleSide} roughness={0.75} />
          </mesh>

          {design.tailCount >= 2 && (
            <>
              <mesh position={[-0.34, -0.78, 0]} rotation={[0, 0, 0.28]}>
                <planeGeometry args={[0.1, design.tailLength * 0.36]} />
                <meshStandardMaterial
                  color={colors.secondary}
                  side={THREE.DoubleSide}
                  roughness={0.75}
                />
              </mesh>
              <mesh position={[0.34, -0.78, 0]} rotation={[0, 0, -0.28]}>
                <planeGeometry args={[0.1, design.tailLength * 0.36]} />
                <meshStandardMaterial
                  color={colors.secondary}
                  side={THREE.DoubleSide}
                  roughness={0.75}
                />
              </mesh>
            </>
          )}
        </group>

        {isHighlighted && !isSelf && !isCut && (
          <mesh position={[0, 0.1, 0.04]}>
            <ringGeometry args={[1.65, 1.85, 24]} />
            <meshBasicMaterial color="#E63946" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        )}

        {label && !isSelf && (
          <Html position={[0, 1.9, 0]} center distanceFactor={38}>
            <div
              className={`pointer-events-none whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-md backdrop-blur-sm ${
                isHighlighted
                  ? "border-marigold-brand bg-crimson-cut/90"
                  : "border-white/30 bg-navy-deep/70"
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
