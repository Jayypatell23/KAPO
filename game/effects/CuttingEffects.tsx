"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Vec3 } from "@/types/game";

export interface FragmentBurst {
  id: string;
  position: Vec3;
  color: string;
  createdAt: number;
}

/**
 * Floating ambient wind particles across the Ahmedabad skyline
 * to give crisp visual velocity and gust sensation.
 */
export function WindParticles({ count = 32, windSpeed = 9 }: { count?: number; windSpeed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      x: (Math.sin(i * 12.9898) * 0.5) * 110,
      y: 14 + ((Math.cos(i * 4.1414) * 0.5 + 0.5) * 48),
      z: (Math.sin(i * 78.233) * 0.5) * 110,
      speed: 0.7 + ((Math.sin(i * 9.1) * 0.5 + 0.5) * 0.8),
      len: 0.8 + ((Math.cos(i * 3.3) * 0.5 + 0.5) * 1.4),
    }));
  }, [count]);

  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += windSpeed * 1.05 * p.speed * dt;
      if (p.x > 62) p.x = -62;
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.set(p.len, 0.05, 0.05);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0.34} />
    </instancedMesh>
  );
}

/**
 * Paper fragment burst when a manjha string snaps (KAI PO CHE!).
 */
export function PaperBurstEffect({ burst }: { burst: FragmentBurst }) {
  const groupRef = useRef<THREE.Group>(null);
  const ageRef = useRef(0);

  const pieces = useMemo(() => {
    return Array.from({ length: 16 }, (_, i) => {
      const theta = (i / 16) * Math.PI * 2;
      const elev = (Math.random() - 0.35) * 2;
      return {
        vx: Math.cos(theta) * (4 + Math.random() * 6),
        vy: elev * 5 + 2.5,
        vz: Math.sin(theta) * (4 + Math.random() * 6),
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        color: i % 3 === 0 ? "#FFC933" : i % 3 === 1 ? "#FFFFFF" : burst.color,
      };
    });
  }, [burst.color]);

  useFrame((_, delta) => {
    ageRef.current += Math.min(delta, 0.05);
    const group = groupRef.current;
    if (!group) return;
    const t = ageRef.current;
    group.children.forEach((child, i) => {
      const p = pieces[i];
      if (!p) return;
      child.position.set(p.vx * t, p.vy * t - 2.6 * t * t, p.vz * t);
      child.rotation.set(p.rx + t * 6, p.ry + t * 5, t * 4);
      const scale = Math.max(0.01, 1 - t / 2.2);
      child.scale.setScalar(scale);
    });
  });

  return (
    <group
      ref={groupRef}
      position={[burst.position.x, burst.position.y, burst.position.z]}
    >
      {pieces.map((p, i) => (
        <mesh key={i}>
          <planeGeometry args={[0.55, 0.55]} />
          <meshBasicMaterial color={p.color} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
