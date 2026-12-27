"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { getManjhaSpoolTexture } from "@/game/textures/proceduralPbr";

interface FirkiViewmodelProps {
  active: boolean;
  isPullingRef: React.MutableRefObject<boolean>;
  isReleasingRef: React.MutableRefObject<boolean>;
  stringTensionRef: React.MutableRefObject<number>;
}

/**
 * First-person hands & traditional orange-rimmed wooden firki (charkhi)
 * inspired directly by real-world patangbazi POV footage:
 * - Left hand holding the wooden axle + smartwatch band
 * - Glossy black manjha spool rotating live when pulling (Khech) or releasing (Dheel)
 * - Right hand with red kalava wrist thread & white finger wraps tugging the line
 */
export function FirkiViewmodel({
  active,
  isPullingRef,
  isReleasingRef,
  stringTensionRef,
}: FirkiViewmodelProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const spoolRef = useRef<THREE.Group>(null);
  const rightHandRef = useRef<THREE.Group>(null);
  const leftHandRef = useRef<THREE.Group>(null);
  const spoolAngle = useRef(0);
  const pullAnim = useRef(0);

  const manjhaTex = useMemo(() => getManjhaSpoolTexture(), []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const root = rootRef.current;
    if (!root) return;

    root.visible = active;
    if (!active) return;

    // Lock viewmodel cleanly in front of the active camera
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);

    const t = clock.getElapsedTime();
    const pulling = isPullingRef.current;
    const releasing = isReleasingRef.current;
    const tension = stringTensionRef.current;

    // Spool spins smoothly forward on release (dheel) and winds fast on pull (khech)
    const spinSpeed = pulling ? -11.5 : releasing ? 13.5 : 0.15;
    spoolAngle.current += spinSpeed * dt;
    if (spoolRef.current) {
      spoolRef.current.rotation.y = spoolAngle.current;
    }

    const targetPull = pulling ? 1 : releasing ? -0.6 : 0;
    pullAnim.current = THREE.MathUtils.lerp(pullAnim.current, targetPull, dt * 10);

    // Subtle natural handheld breathing + pull tug, tucked lower so the sunset sky fills the frame
    if (leftHandRef.current) {
      leftHandRef.current.position.set(
        -0.64 + Math.sin(t * 1.4) * 0.008,
        -0.46 + Math.cos(t * 1.9) * 0.01 - pullAnim.current * 0.02,
        -0.98
      );
    }

    if (rightHandRef.current) {
      const vib = tension > 0.72 ? Math.sin(t * 48) * 0.005 : 0;
      rightHandRef.current.position.set(
        0.56 + pullAnim.current * 0.05 + vib,
        -0.3 - pullAnim.current * 0.09 + Math.sin(t * 1.7) * 0.01,
        -0.96 + pullAnim.current * 0.14
      );
      rightHandRef.current.rotation.z = 0.25 + pullAnim.current * 0.2;
    }
  });

  const skinColor = "#A87452";
  const woodColor = "#C9A173";
  const rimOrange = "#E65214";

  return (
    <group ref={rootRef} renderOrder={20}>
      {/* LEFT HAND + ORANGE-RIMMED CHARKHI / FIRKI */}
      <group ref={leftHandRef} position={[-0.56, -0.36, -0.92]} rotation={[0.18, 0.35, -0.68]}>
        {/* Wooden handle rod */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.92, 10]} />
          <meshStandardMaterial color={woodColor} roughness={0.85} />
        </mesh>

        {/* Rotating spool body */}
        <group ref={spoolRef} position={[0, 0.06, 0]}>
          {/* Thick glossy black manjha cylinder */}
          <mesh>
            <cylinderGeometry args={[0.095, 0.095, 0.36, 20]} />
            <meshStandardMaterial map={manjhaTex} roughness={0.32} metalness={0.22} />
          </mesh>
          {/* Bright orange side rims */}
          <mesh position={[0, 0.19, 0]}>
            <cylinderGeometry args={[0.155, 0.155, 0.024, 24]} />
            <meshStandardMaterial color={rimOrange} roughness={0.42} />
          </mesh>
          <mesh position={[0, -0.19, 0]}>
            <cylinderGeometry args={[0.155, 0.155, 0.024, 24]} />
            <meshStandardMaterial color={rimOrange} roughness={0.42} />
          </mesh>
          {/* Inner silver metal hub */}
          <mesh position={[0, -0.205, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.02, 14]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>

        {/* Left forearm + wrist + dark smartwatch band */}
        <group position={[-0.08, -0.31, 0.02]} rotation={[0.1, 0, 0.22]}>
          <mesh>
            <cylinderGeometry args={[0.072, 0.092, 0.42, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.079, 0.079, 0.05, 14]} />
            <meshStandardMaterial color="#1F2937" roughness={0.5} />
          </mesh>
          {/* Fist gripping wooden rod */}
          <mesh position={[0.05, 0.2, 0]}>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color={skinColor} roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* RIGHT HAND WITH RED KALAVA & FINGER WRAPS WORKING THE MANJHA */}
      <group ref={rightHandRef} position={[0.46, -0.14, -0.88]} rotation={[0.1, -0.2, 0.25]}>
        {/* Forearm angled in from right edge */}
        <mesh position={[0.24, -0.16, 0.12]} rotation={[0, 0, 1.05]}>
          <cylinderGeometry args={[0.068, 0.09, 0.52, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.78} />
        </mesh>
        {/* Traditional red kalava wrist thread */}
        <mesh position={[0.08, -0.06, 0.05]} rotation={[0, 0, 1.05]}>
          <torusGeometry args={[0.073, 0.011, 8, 20]} />
          <meshStandardMaterial color="#D91E2A" roughness={0.75} />
        </mesh>
        {/* Hand / palm */}
        <mesh position={[-0.02, 0.01, 0]}>
          <sphereGeometry args={[0.072, 12, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.78} />
        </mesh>
        {/* Index finger pinching manjha with white protective tape wrap */}
        <mesh position={[-0.08, 0.04, -0.02]} rotation={[0, 0, 1.35]}>
          <cylinderGeometry args={[0.018, 0.02, 0.1, 8]} />
          <meshStandardMaterial color="#F1EFE9" roughness={0.85} />
        </mesh>
      </group>

      {/* Subtle thin taut manjha thread linking spool -> right fingers -> out into the sky */}
      <mesh position={[0.01, -0.18, -0.9]} rotation={[0, 0, -1.32]}>
        <cylinderGeometry args={[0.0025, 0.0025, 0.96, 4]} />
        <meshBasicMaterial color="#1E293B" transparent opacity={0.75} />
      </mesh>
    </group>
  );
}
