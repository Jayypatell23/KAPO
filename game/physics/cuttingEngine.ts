import { DEFAULT_CUTTING_CONFIG } from "@/lib/constants";
import type { CuttingConfig, Vec3 } from "@/types/game";

export interface StringCombatant {
  playerId: string;
  nickname: string;
  anchor: Vec3;
  position: Vec3;
  velocity: Vec3;
  stringTension: number;
  isPulling: boolean;
  isReleasing: boolean;
  isCut: boolean;
  cutBonus?: number;
}

export interface SegmentDistanceResult {
  distance: number;
  pointA: Vec3;
  pointB: Vec3;
  tA: number;
  tB: number;
}

export interface EngagementRecord {
  key: string;
  duration: number;
  lastUpdated: number;
  lastCutAt: number;
}

export interface CutDecision {
  attackerId: string;
  victimId: string;
  attackerName: string;
  victimName: string;
  contactPoint: Vec3;
  relativeSpeed: number;
  engagementDuration: number;
  attackerTension: number;
  victimTension: number;
}

/**
 * Closest distance between two 3D line segments (p1-q1) and (p2-q2).
 * Real kite fighting cuts happen along the manjha string, not just kite-body overlap.
 */
export function segmentToSegmentDistance(
  p1: Vec3,
  q1: Vec3,
  p2: Vec3,
  q2: Vec3
): SegmentDistanceResult {
  const d1 = { x: q1.x - p1.x, y: q1.y - p1.y, z: q1.z - p1.z };
  const d2 = { x: q2.x - p2.x, y: q2.y - p2.y, z: q2.z - p2.z };
  const r = { x: p1.x - p2.x, y: p1.y - p2.y, z: p1.z - p2.z };

  const a = d1.x * d1.x + d1.y * d1.y + d1.z * d1.z;
  const e = d2.x * d2.x + d2.y * d2.y + d2.z * d2.z;
  const f = d2.x * r.x + d2.y * r.y + d2.z * r.z;

  const EPS = 1e-6;
  let s = 0;
  let t = 0;

  if (a <= EPS && e <= EPS) {
    return {
      distance: Math.hypot(r.x, r.y, r.z),
      pointA: { ...p1 },
      pointB: { ...p2 },
      tA: 0,
      tB: 0,
    };
  }

  if (a <= EPS) {
    s = 0;
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c = d1.x * r.x + d1.y * r.y + d1.z * r.z;
    if (e <= EPS) {
      t = 0;
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = d1.x * d2.x + d1.y * d2.y + d1.z * d2.z;
      const denom = a * e - b * b;

      if (denom !== 0) {
        s = Math.max(0, Math.min(1, (b * f - c * e) / denom));
      } else {
        s = 0;
      }

      t = (b * s + f) / e;

      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }

  const pointA: Vec3 = {
    x: p1.x + d1.x * s,
    y: p1.y + d1.y * s,
    z: p1.z + d1.z * s,
  };
  const pointB: Vec3 = {
    x: p2.x + d2.x * t,
    y: p2.y + d2.y * t,
    z: p2.z + d2.z * t,
  };

  return {
    distance: Math.hypot(pointA.x - pointB.x, pointA.y - pointB.y, pointA.z - pointB.z),
    pointA,
    pointB,
    tA: s,
    tB: t,
  };
}

export function getPairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/**
 * Evaluates whether two kites' strings are actively engaged and resolves a cut ONLY when:
 * 1. Strings intersect closely (within maxStringDistance, excluding the rooftop hand area t < 0.2).
 * 2. Combined tension & relative cutting motion meet realistic thresholds.
 * 3. Engagement lasts at least engagementThreshold seconds.
 * 4. Pair is not on cooldown (duplicate-event prevention).
 */
export function evaluateStringDuel(
  combatantA: StringCombatant,
  combatantB: StringCombatant,
  tracker: Map<string, EngagementRecord>,
  dt: number,
  nowMs: number,
  config: CuttingConfig = DEFAULT_CUTTING_CONFIG
): {
  progress: number;
  distance: number;
  contactPoint: Vec3;
  cut: CutDecision | null;
} {
  const fallbackPoint: Vec3 = {
    x: (combatantA.position.x + combatantB.position.x) * 0.5,
    y: (combatantA.position.y + combatantB.position.y) * 0.5,
    z: (combatantA.position.z + combatantB.position.z) * 0.5,
  };

  if (combatantA.isCut || combatantB.isCut) {
    return { progress: 0, distance: Infinity, contactPoint: fallbackPoint, cut: null };
  }

  const key = getPairKey(combatantA.playerId, combatantB.playerId);
  const existing = tracker.get(key) ?? {
    key,
    duration: 0,
    lastUpdated: nowMs,
    lastCutAt: 0,
  };

  // Prevent duplicate cut events within cooldown
  if (nowMs - existing.lastCutAt < config.cutCooldownMs) {
    return { progress: 0, distance: Infinity, contactPoint: fallbackPoint, cut: null };
  }

  const seg = segmentToSegmentDistance(
    combatantA.anchor,
    combatantA.position,
    combatantB.anchor,
    combatantB.position
  );

  const contactPoint: Vec3 = {
    x: (seg.pointA.x + seg.pointB.x) * 0.5,
    y: (seg.pointA.y + seg.pointB.y) * 0.5,
    z: (seg.pointA.z + seg.pointB.z) * 0.5,
  };

  // Ignore crossings right next to the rooftop hand anchor (prevents unfair spawn cuts)
  const validRegion = seg.tA >= 0.16 && seg.tB >= 0.16;
  const relativeSpeed = Math.hypot(
    combatantA.velocity.x - combatantB.velocity.x,
    combatantA.velocity.y - combatantB.velocity.y,
    combatantA.velocity.z - combatantB.velocity.z
  );
  const combinedTension = combatantA.stringTension + combatantB.stringTension;

  const isEngaged =
    validRegion &&
    seg.distance <= config.maxStringDistance &&
    combinedTension >= config.minCombinedTension * 0.65;

  if (!isEngaged) {
    existing.duration = Math.max(0, existing.duration - dt * 1.15);
    existing.lastUpdated = nowMs;
    tracker.set(key, existing);
    return {
      progress: Math.min(1, existing.duration / config.engagementThreshold),
      distance: seg.distance,
      contactPoint,
      cut: null,
    };
  }

  // Faster buildup when actively pulling/releasing, still advances steadily when strings rub
  const actionBoost =
    (combatantA.isPulling || combatantA.isReleasing ? 1.55 : 1.0) *
    (combatantB.isPulling || combatantB.isReleasing ? 1.2 : 1.0);
  existing.duration += dt * actionBoost;
  existing.lastUpdated = nowMs;

  const progress = Math.min(1, existing.duration / config.engagementThreshold);

  const canResolveCut =
    existing.duration >= config.engagementThreshold &&
    combinedTension >= config.minCombinedTension &&
    relativeSpeed >= config.minRelativeSpeed;

  if (!canResolveCut) {
    tracker.set(key, existing);
    return { progress, distance: seg.distance, contactPoint, cut: null };
  }

  // Compute cutting strength favoring active khech (pull) / timely dheel (release) & higher tension
  const speedA = Math.hypot(combatantA.velocity.x, combatantA.velocity.y, combatantA.velocity.z);
  const speedB = Math.hypot(combatantB.velocity.x, combatantB.velocity.y, combatantB.velocity.z);

  const scoreA =
    (combatantA.stringTension * 1.6 + speedA * 0.045 + (1 - seg.tA) * 0.25) *
    (combatantA.isPulling
      ? config.pullAdvantageMultiplier
      : combatantA.isReleasing
      ? config.releaseAdvantageMultiplier
      : 0.85) *
    (combatantA.cutBonus ?? 1.0);

  const scoreB =
    (combatantB.stringTension * 1.6 + speedB * 0.045 + (1 - seg.tB) * 0.25) *
    (combatantB.isPulling
      ? config.pullAdvantageMultiplier
      : combatantB.isReleasing
      ? config.releaseAdvantageMultiplier
      : 0.85) *
    (combatantB.cutBonus ?? 1.0);

  const aWins = scoreA >= scoreB;
  const attacker = aWins ? combatantA : combatantB;
  const victim = aWins ? combatantB : combatantA;

  existing.duration = 0;
  existing.lastCutAt = nowMs;
  tracker.set(key, existing);

  return {
    progress: 1,
    distance: seg.distance,
    contactPoint,
    cut: {
      attackerId: attacker.playerId,
      victimId: victim.playerId,
      attackerName: attacker.nickname,
      victimName: victim.nickname,
      contactPoint,
      relativeSpeed,
      engagementDuration: config.engagementThreshold,
      attackerTension: attacker.stringTension,
      victimTension: victim.stringTension,
    },
  };
}
