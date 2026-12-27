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
 * Calmer, wider third-person follow camera positioned above and behind the player's kite.
 * Gently frames the nearest active rival kite so depth perception and string-crossing
 * read clearly on both desktop widescreen and mobile landscape screens.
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
  const desiredPos = useRef(new THREE.Vector3(0, 38, 62));
  const lookTarget = useRef(new THREE.Vector3(0, 29, 0));
  const orbitAngle = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const kite = targetPositionRef.current;

    if (freeCamera) {
      orbitAngle.current += dt * 0.25 * sensitivity;
      const r = 46;
      desiredPos.current.set(
        kite.x + Math.cos(orbitAngle.current) * r,
        kite.y + 12,
        kite.z + Math.sin(orbitAngle.current) * r
      );
      camera.position.lerp(desiredPos.current, 1 - Math.exp(-3.5 * dt));
      lookTarget.current.lerp(
        new THREE.Vector3(kite.x, kite.y, kite.z),
        1 - Math.exp(-5 * dt)
      );
      camera.lookAt(lookTarget.current);
      return;
    }

    // Calmer view vector blending rooftop-to-kite with arena center so camera doesn't swing wildly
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

    // Subtle impact shake on cut event
    if (shakeRef.current > 0.01) {
      desiredPos.current.x += (Math.random() - 0.5) * shakeRef.current * 1.4;
      desiredPos.current.y += (Math.random() - 0.5) * shakeRef.current * 1.4;
      shakeRef.current = Math.max(0, shakeRef.current - dt * 3.8);
    }

    const followLerp = 1 - Math.exp(-3.8 * sensitivity * dt);
    camera.position.lerp(desiredPos.current, followLerp);

    // Softly bias camera aim between your kite and the nearest rival kite
    const forwardX = kite.x - backX * 10;
    const forwardY = kite.y + 0.5;
    const forwardZ = kite.z - backZ * 10;
    const opp = nearestOpponentRef?.current;

    const aimX = opp ? THREE.MathUtils.lerp(forwardX, opp.x, 0.24) : forwardX;
    const aimY = opp ? THREE.MathUtils.lerp(forwardY, opp.y, 0.2) : forwardY;
    const aimZ = opp ? THREE.MathUtils.lerp(forwardZ, opp.z, 0.24) : forwardZ;

    lookTarget.current.lerp(
      new THREE.Vector3(aimX, aimY, aimZ),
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
