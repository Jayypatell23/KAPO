import type { Vec3, WindState } from "@/types/game";

/** Simple deterministic PRNG (Mulberry32) so all players in a room share the same wind gusts */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createInitialWind(baseSpeed = 9.2, direction = 0.42): WindState {
  return {
    direction,
    baseSpeed,
    currentSpeed: baseSpeed,
    gustIntensity: 0,
    turbulence: { x: 0, y: 0, z: 0 },
    time: 0,
  };
}

export function updateWind(
  wind: WindState,
  dt: number,
  seedOffset = 0
): WindState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const t = wind.time + clampedDt;
  const s = seedOffset * 0.173;

  // Smooth layered harmonic gusts and direction shift
  const slowWave = Math.sin(t * 0.22 + s);
  const gustWave = Math.max(0, Math.sin(t * 0.67 + s * 1.9) * Math.sin(t * 0.31 + s * 0.7));
  const gustIntensity = Math.min(1, gustWave * 1.35);

  const direction = wind.direction + (Math.sin(t * 0.12 + s) * 0.045) * clampedDt;
  const currentSpeed = Math.max(
    2.5,
    wind.baseSpeed + slowWave * 1.8 + gustIntensity * 5.2
  );

  const turbulence: Vec3 = {
    x: Math.sin(t * 1.8 + s * 2.1) * 0.85 + Math.cos(t * 3.1 + s) * 0.4,
    y: Math.sin(t * 2.3 + s * 1.4) * 0.55 + gustIntensity * 0.9,
    z: Math.cos(t * 1.6 + s * 2.7) * 0.85 + Math.sin(t * 2.9 + s) * 0.4,
  };

  return {
    direction,
    baseSpeed: wind.baseSpeed,
    currentSpeed,
    gustIntensity,
    turbulence,
    time: t,
  };
}

export function getWindVector(wind: WindState): Vec3 {
  return {
    x: Math.cos(wind.direction) * wind.currentSpeed + wind.turbulence.x,
    y: wind.turbulence.y,
    z: Math.sin(wind.direction) * wind.currentSpeed + wind.turbulence.z,
  };
}

export function getWindDirectionDegrees(wind: WindState): number {
  const deg = (wind.direction * 180) / Math.PI;
  return ((Math.round(deg) % 360) + 360) % 360;
}
