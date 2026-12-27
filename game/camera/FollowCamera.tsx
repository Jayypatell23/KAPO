"use client";

import * as THREE from "three";
import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Vec3 } from "@/types/game";

interface FollowCameraProps {
  targetPositionRef: React.MutableRefObject<Vec3>;
  nearestOpponentRef?: React.MutableRefObject<Vec3 | null>;
  anchor: Vec3;
  isPullingRef: React.MutableRefObject<boolean>;
  shakeRef: React.MutableRefObject<number>;
  freeCamera: boolean;
  sensitivity?: number;
  isMobile?: boolean;
}

/**
 * Dual-mode camera system:
 * - Default (freeCamera = false): Clean unobstructed **Panoramic Rooftop Terrace View**
 *   standing above the parapet looking gently upward across the dusky rooftops into the
 *   glowing peach-silver Uttarayan sunset sky (matching real rooftop photography!).
 * - Toggle (C key / HUD Camera button): Smooth third-person **Chase Camera** behind your kite.
 */
export function FollowCamera({
  targetPositionRef,
  nearestOpponentRef,
  anchor,
  isPullingRef,
  shakeRef,
  freeCamera,
  sensitivity = 1,
  isMobile = false,
}: FollowCameraProps) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(anchor.x, anchor.y + 7.5, anchor.z + 2));
  const lookTarget = useRef(new THREE.Vector3(0, 32, -20));

  useFrame((_, delta) => {
    const dt = Math.min(rawClamp(delta), 0.05);
    const kite = targetPositionRef.current;

    if (!freeCamera) {
      // Elevated cleanly above the terrace parapet so no nearby house wall ever blocks the view!
      const dx = kite.x - anchor.x;
      const dz = kite.z - anchor.z;
      const horiz = Math.hypot(dx, dz) || 1;
      const dirX = dx / horiz;
      const dirZ = dz / horiz;

      desiredPos.current.set(
        anchor.x + dirX * 2.2,
        anchor.y + 7.8,
        anchor.z + dirZ * 2.2
      );

      if (shakeRef.current > 0.01) {
        desiredPos.current.x += (Math.random() - 0.5) * shakeRef.current * 0.4;
        desiredPos.current.y += (Math.random() - 0.5) * shakeRef.current * 0.4;
        shakeRef.current = Math.max(0, shakeRef.current - dt * 3.8);
      }

      camera.position.lerp(desiredPos.current, 1 - Math.exp(-5.0 * sensitivity * dt));

      // Keep horizon low (bottom ~20% rooftops, upper ~80% open sunset sky & distant kites)
      const opp = nearestOpponentRef?.current;
      const baseAimX = opp ? THREE.MathUtils.lerp(kite.x, opp.x, 0.14) : kite.x;
      const baseAimZ = opp ? THREE.MathUtils.lerp(kite.z, opp.z, 0.14) : kite.z;
      const skyHeight = Math.max(kite.y, anchor.y + 18);

      lookTarget.current.lerp(
        new THREE.Vector3(baseAimX, skyHeight, baseAimZ),
        1 - Math.exp(-6.0 * dt)
      );
      camera.lookAt(lookTarget.current);

      if (camera instanceof THREE.PerspectiveCamera) {
        const targetFov = isMobile ? 64 : 56;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 4);
          camera.updateProjectionMatrix();
        }
      }
      return;
    }

    // THIRD-PERSON CHASE CAMERA (when toggled with C or HUD Camera button)
    const dx = kite.x - anchor.x * 0.85;
    const dz = kite.z - anchor.z * 0.85;
    const horizDist = Math.hypot(dx, dz) || 1;
    const backX = -dx / horizDist;
    const backZ = -dz / horizDist;

    const pullOffset = isPullingRef.current ? -1.4 : 0;
    const distBack = (isMobile ? 21.5 : 19.5) + pullOffset;
    const heightUp = isMobile ? 7.2 : 6.4;

    desiredPos.current.set(
      kite.x + backX * distBack,
      Math.max(16, kite.y + heightUp),
      kite.z + backZ * distBack
    );

    if (shakeRef.current > 0.01) {
      desiredPos.current.x += (Math.random() - 0.5) * shakeRef.current * 1.4;
      desiredPos.current.y += (Math.random() - 0.5) * shakeRef.current * 1.4;
      shakeRef.current = Math.max(0, shakeRef.current - dt * 3.8);
    }

    camera.position.lerp(desiredPos.current, 1 - Math.exp(-3.8 * sensitivity * dt));

    const forwardX = kite.x - backX * 10;
    const forwardY = kite.y + 0.5;
    const forwardZ = kite.z - backZ * 10;
    const opp = nearestOpponentRef?.current;

    lookTarget.current.lerp(
      new THREE.Vector3(
        opp ? THREE.MathUtils.lerp(forwardX, opp.x, 0.24) : forwardX,
        opp ? THREE.MathUtils.lerp(forwardY, opp.y, 0.2) : forwardY,
        opp ? THREE.MathUtils.lerp(forwardZ, opp.z, 0.24) : forwardZ
      ),
      1 - Math.exp(-5.0 * dt)
    );
    camera.lookAt(lookTarget.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isPullingRef.current
        ? isMobile
          ? 67
          : 63
        : isMobile
        ? 64
        : 60;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 4);
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}

function rawClamp(dt: number): number {
  return Math.max(0, Math.min(dt, 0.05));
}
