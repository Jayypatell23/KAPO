import { DEFAULT_PHYSICS_CONFIG } from "@/lib/constants";
import type {
  KiteDesign,
  KiteInputState,
  KitePhysicsConfig,
  KiteSimulationState,
  Vec3,
  WindState,
} from "@/types/game";
import { getWindVector } from "./windSystem";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function vecLength(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function vecSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vecScale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function createInitialKiteState(
  anchor: Vec3,
  initialDistance = 32,
  initialHeightOffset = 18
): KiteSimulationState {
  // Position kite slightly inward towards the center of the courtyard so all players see each other
  const toCenterX = -anchor.x;
  const toCenterZ = -anchor.z;
  const centerDist = Math.sqrt(toCenterX * toCenterX + toCenterZ * toCenterZ) || 1;
  const dirX = anchor.x === 0 && anchor.z === 0 ? 0 : toCenterX / centerDist;
  const dirZ = anchor.x === 0 && anchor.z === 0 ? -1 : toCenterZ / centerDist;

  const position: Vec3 = {
    x: anchor.x + dirX * initialDistance,
    y: anchor.y + initialHeightOffset,
    z: anchor.z + dirZ * initialDistance,
  };

  return {
    position,
    velocity: { x: 0, y: 0, z: 0 },
    rotation: { x: -0.22, y: Math.atan2(dirX, dirZ), z: 0 },
    anchor: { ...anchor },
    stringLength: vecLength(vecSub(position, anchor)) + 4,
    stringTension: 0.35,
    flutterPhase: Math.random() * Math.PI * 2,
    isPulling: false,
    isReleasing: false,
    isCut: false,
    fallSpin: { x: 0, y: 0, z: 0 },
  };
}

/**
 * Pure delta-time physics step for a traditional Indian Patang.
 * Models wind lift, gusts, inertia, drag, banking, string length, and tension.
 * Completely independent from React and Three.js rendering.
 */
export function stepKitePhysics(
  state: KiteSimulationState,
  input: KiteInputState,
  wind: WindState,
  dt: number,
  config: KitePhysicsConfig = DEFAULT_PHYSICS_CONFIG,
  design?: Pick<KiteDesign, "agility" | "stability">
): KiteSimulationState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt === 0) return state;

  // If the kite's manjha string has been cut, simulate fluttering tumble descent
  if (state.isCut) {
    const windVec = getWindVector(wind);
    const flutterX = Math.sin(state.flutterPhase * 2.6) * 4.2;
    const flutterZ = Math.cos(state.flutterPhase * 2.1) * 3.6;

    const nextVel: Vec3 = {
      x: lerp(state.velocity.x, windVec.x * 0.72 + flutterX, clampedDt * 2.4),
      y: lerp(state.velocity.y, -4.8 + Math.sin(state.flutterPhase * 3.2) * 1.1, clampedDt * 2.0),
      z: lerp(state.velocity.z, windVec.z * 0.72 + flutterZ, clampedDt * 2.4),
    };

    const nextPos: Vec3 = {
      x: state.position.x + nextVel.x * clampedDt,
      y: Math.max(2.5, state.position.y + nextVel.y * clampedDt),
      z: state.position.z + nextVel.z * clampedDt,
    };

    return {
      ...state,
      position: nextPos,
      velocity: nextVel,
      rotation: {
        x: state.rotation.x + state.fallSpin.x * clampedDt,
        y: state.rotation.y + state.fallSpin.y * clampedDt,
        z: state.rotation.z + state.fallSpin.z * clampedDt,
      },
      stringTension: 0,
      flutterPhase: state.flutterPhase + clampedDt * 3.5,
      isPulling: false,
      isReleasing: false,
    };
  }

  const agilityMul = design ? 0.8 + design.agility * 0.035 : 1.0;
  const stabilityMul = design ? 0.8 + design.stability * 0.028 : 1.0;

  const moveX = clamp(input.moveX, -1, 1);
  const moveY = clamp(input.moveY, -1, 1);
  const isPulling = Boolean(input.pull && !input.release);
  const isReleasing = Boolean(input.release && !input.pull);

  // Compute player-facing basis vectors from anchor -> kite in XZ plane
  const toKite = vecSub(state.position, state.anchor);
  const distToAnchor = vecLength(toKite) || 0.001;
  const radialX = toKite.x / Math.max(0.001, Math.hypot(toKite.x, toKite.z));
  const radialZ = toKite.z / Math.max(0.001, Math.hypot(toKite.x, toKite.z));

  // Right vector relative to viewing from anchor toward kite
  const rightX = -radialZ;
  const rightZ = radialX;

  // String length adjusts smoothly when pulling (khech) or releasing (dheel)
  let stringLength = state.stringLength;
  if (isPulling) {
    stringLength = Math.max(config.minStringLength, stringLength - config.pullSpeed * clampedDt);
  } else if (isReleasing) {
    stringLength = Math.min(config.maxStringLength, stringLength + config.releaseSpeed * clampedDt);
  }

  // Wind force creates lift + drift along wind direction
  const windVec = getWindVector(wind);
  const sailForceX = windVec.x * config.windInfluence;
  const sailForceZ = windVec.z * config.windInfluence;

  // Natural kite lift scales with wind speed and pulling tension
  const windLift =
    wind.currentSpeed * config.liftFactor * (isPulling ? 1.38 : isReleasing ? 0.62 : 0.92);
  const flutterLift = Math.sin(state.flutterPhase * 1.9) * (0.65 / stabilityMul);

  // Control steering thrust in kite-local frame
  const steeringAccel = config.acceleration * agilityMul * (isPulling ? 1.24 : isReleasing ? 0.92 : 1.0);
  const controlX = rightX * moveX * steeringAccel;
  const controlZ = rightZ * moveX * steeringAccel;
  const controlY = moveY * steeringAccel * 0.95;

  // When pulling sharply, traditional patang lifts smoothly without skyrocketing out of frame
  const pullBiasY = isPulling ? 2.8 : isReleasing ? -1.8 : 0;

  let ax = controlX + sailForceX;
  let ay = controlY + windLift - config.gravity + pullBiasY + flutterLift;
  let az = controlZ + sailForceZ;

  // Apply damping / aerodynamic drag
  let vx = state.velocity.x + ax * clampedDt;
  let vy = state.velocity.y + ay * clampedDt;
  let vz = state.velocity.z + az * clampedDt;

  const dragFactor = Math.exp(-config.drag * clampedDt);
  vx *= dragFactor;
  vy *= dragFactor;
  vz *= dragFactor;

  // Cap top speed
  const speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
  const effectiveMaxSpeed = config.maxSpeed * (isPulling ? 1.22 : 1.0);
  if (speed > effectiveMaxSpeed) {
    const s = effectiveMaxSpeed / speed;
    vx *= s;
    vy *= s;
    vz *= s;
  }

  let nx = state.position.x + vx * clampedDt;
  let ny = state.position.y + vy * clampedDt;
  let nz = state.position.z + vz * clampedDt;

  // String tension constraint: kite cannot travel farther than stringLength from rooftop anchor
  const rx = nx - state.anchor.x;
  const ry = ny - state.anchor.y;
  const rz = nz - state.anchor.z;
  const newDist = Math.sqrt(rx * rx + ry * ry + rz * rz) || 0.001;

  let tensionTarget = clamp(wind.currentSpeed / 18, 0.16, 0.65);
  if (isPulling) tensionTarget += 0.44;
  if (isReleasing) tensionTarget -= 0.28;
  if (Math.hypot(moveX, moveY) > 0.25) tensionTarget += 0.12;

  if (newDist >= stringLength) {
    const dirX = rx / newDist;
    const dirY = ry / newDist;
    const dirZ = rz / newDist;

    nx = state.anchor.x + dirX * stringLength;
    ny = state.anchor.y + dirY * stringLength;
    nz = state.anchor.z + dirZ * stringLength;

    // Remove outward radial velocity component along taut string
    const radialSpeed = vx * dirX + vy * dirY + vz * dirZ;
    if (radialSpeed > 0) {
      vx -= dirX * radialSpeed;
      vy -= dirY * radialSpeed;
      vz -= dirZ * radialSpeed;
    }

    tensionTarget += 0.25;
  } else {
    const slackRatio = clamp(newDist / Math.max(1, stringLength), 0, 1);
    tensionTarget *= 0.45 + slackRatio * 0.55;
  }

  // Keep kite within playable altitude and courtyard radius
  if (ny < config.minAltitude) {
    ny = config.minAltitude;
    if (vy < 0) vy *= -0.15;
  } else if (ny > config.maxAltitude) {
    ny = config.maxAltitude;
    if (vy > 0) vy *= -0.15;
  }

  const arenaDist = Math.hypot(nx, nz);
  if (arenaDist > config.arenaRadius) {
    const pullBack = config.arenaRadius / arenaDist;
    nx *= pullBack;
    nz *= pullBack;
    const outX = nx / config.arenaRadius;
    const outZ = nz / config.arenaRadius;
    const outDot = vx * outX + vz * outZ;
    if (outDot > 0) {
      vx -= outX * outDot * 1.1;
      vz -= outZ * outDot * 1.1;
    }
  }

  // Smooth tension response
  const tensionRate =
    tensionTarget > state.stringTension ? config.tensionBuildRate : config.tensionDecayRate;
  const stringTension = clamp(
    lerp(state.stringTension, tensionTarget, clampedDt * tensionRate),
    0.05,
    1.0
  );

  // Natural banking, pitch, and wind-aligned yaw
  const localSpeedRight = vx * rightX + vz * rightZ;
  const targetYaw = Math.atan2(
    state.position.x - state.anchor.x,
    state.position.z - state.anchor.z
  ) + moveX * 0.34;
  const targetRoll = clamp(-localSpeedRight * config.bankFactor - moveX * 0.36, -0.78, 0.78);
  const targetPitch = clamp(
    -0.2 + vy * config.pitchFactor + (isPulling ? 0.14 : isReleasing ? -0.12 : 0),
    -0.68,
    0.62
  );

  const rotLerp = clampedDt * config.smoothing;
  const nextRotation: Vec3 = {
    x: lerp(state.rotation.x, targetPitch, rotLerp),
    y: lerp(state.rotation.y, targetYaw, rotLerp * 0.9),
    z: lerp(state.rotation.z, targetRoll, rotLerp),
  };

  // Subtle fabric flutter frequency scales with wind speed & string tension
  const flutterRate = 2.8 + wind.currentSpeed * 0.32 + stringTension * 4.2;
  const flutterPhase = state.flutterPhase + clampedDt * flutterRate;

  // Prevent unused warning on distToAnchor while preserving clarity
  void distToAnchor;

  return {
    ...state,
    position: { x: nx, y: ny, z: nz },
    velocity: { x: vx, y: vy, z: vz },
    rotation: nextRotation,
    stringLength,
    stringTension,
    flutterPhase,
    isPulling,
    isReleasing,
  };
}

export function triggerKiteCut(state: KiteSimulationState, nowMs = Date.now()): KiteSimulationState {
  if (state.isCut) return state;
  return {
    ...state,
    isCut: true,
    cutAt: nowMs,
    stringTension: 0,
    isPulling: false,
    isReleasing: false,
    velocity: {
      x: state.velocity.x + (Math.random() - 0.5) * 4,
      y: Math.max(2.0, state.velocity.y * 0.35),
      z: state.velocity.z + (Math.random() - 0.5) * 4,
    },
    fallSpin: {
      x: (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 1.4),
      y: (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 2.0),
      z: (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 1.8),
    },
  };
}

/** Generate points along the sagging manjha string from rooftop anchor to kite */
export function sampleStringCurve(
  anchor: Vec3,
  kitePos: Vec3,
  tension: number,
  segments = 14
): Vec3[] {
  const points: Vec3[] = [];
  const slackSag = Math.max(0.4, (1 - tension) * 7.8);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = anchor.x + (kitePos.x - anchor.x) * t;
    const z = anchor.z + (kitePos.z - anchor.z) * t;
    const linearY = anchor.y + (kitePos.y - anchor.y) * t;
    const sag = 4 * t * (1 - t) * slackSag;
    points.push({ x, y: Math.max(2, linearY - sag), z });
  }
  return points;
}
