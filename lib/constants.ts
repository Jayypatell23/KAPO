import type { CuttingConfig, KitePhysicsConfig, PlayerSettings, Vec3 } from "@/types/game";
import type { RoomSettings } from "@/types/multiplayer";

export const APP_NAME = "KAPO!";
export const APP_TAGLINE = "One Sky. Many Fighters. Only One Champion.";
export const MAX_PLAYERS_PER_ROOM = 8;
export const MIN_PLAYERS_FOR_BATTLE = 2;
export const ROOM_CODE_LENGTH = 6;
export const ROOM_EXPIRY_HOURS = 2;

export const SCORING = {
  CUT_POINTS: 100,
  WIN_BONUS: 500,
  SURVIVAL_POINTS_PER_10S: 10,
  PARTICIPATION_BONUS: 50,
} as const;

export const NETWORK = {
  BROADCAST_HZ: 15, // throttled movement sync
  BROADCAST_INTERVAL_MS: Math.round(1000 / 15),
  INTERPOLATION_DELAY_MS: 110,
  MAX_SNAPSHOT_BUFFER: 16,
  RECONNECT_BASE_MS: 1000,
  RECONNECT_MAX_MS: 10000,
  STALE_PLAYER_MS: 12000,
} as const;

export const DEFAULT_PHYSICS_CONFIG: KitePhysicsConfig = {
  maxSpeed: 32,
  acceleration: 58,
  drag: 2.85,
  gravity: 1.9,
  liftFactor: 0.34,
  windInfluence: 0.24,
  minStringLength: 18,
  maxStringLength: 92,
  pullSpeed: 10.5,
  releaseSpeed: 11.5,
  tensionBuildRate: 2.5,
  tensionDecayRate: 1.25,
  minAltitude: 13,
  maxAltitude: 76,
  arenaRadius: 68,
  bankFactor: 0.048,
  pitchFactor: 0.036,
  smoothing: 9.0,
};

export const DEFAULT_CUTTING_CONFIG: CuttingConfig = {
  maxStringDistance: 4.6,
  minRelativeSpeed: 2.0,
  minCombinedTension: 0.42,
  engagementThreshold: 0.18,
  cutCooldownMs: 2200,
  pullAdvantageMultiplier: 1.48,
  releaseAdvantageMultiplier: 1.28,
};

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  mode: "private",
  maxPlayers: MAX_PLAYERS_PER_ROOM,
  durationSeconds: 300, // 5 minutes
  countdownSeconds: 10,
  windStrength: "breezy",
  allowRespawn: false,
};

export const WIND_PRESETS = {
  calm: 5.5,
  breezy: 9.2,
  gusty: 13.8,
} as const;

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  musicVolume: 0.35,
  sfxVolume: 0.72,
  muted: false,
  graphicsQuality: "medium",
  cameraSensitivity: 1.0,
  controlSensitivity: 1.0,
  joystickPosition: "floating",
  showFps: false,
  performanceMode: false,
  daylightMode: "golden",
};

/** 8 evenly arranged Ahmedabad rooftop anchor positions around the fighting courtyard */
export const ROOFTOP_ANCHORS: Vec3[] = [
  { x: 0, y: 11.5, z: 36 },
  { x: 25, y: 12.0, z: 25 },
  { x: 36, y: 11.0, z: 0 },
  { x: 25, y: 12.5, z: -25 },
  { x: 0, y: 11.5, z: -36 },
  { x: -25, y: 12.0, z: -25 },
  { x: -36, y: 11.0, z: 0 },
  { x: -25, y: 12.5, z: 25 },
];

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const QUALITY_PRESETS = {
  low: {
    dpr: [1, 1] as [number, number],
    shadows: false,
    cloudCount: 10,
    particleCount: 18,
    cityDetail: 0.55,
    antialias: false,
  },
  medium: {
    dpr: [1, 1.5] as [number, number],
    shadows: true,
    cloudCount: 18,
    particleCount: 36,
    cityDetail: 0.85,
    antialias: true,
  },
  high: {
    dpr: [1, 2] as [number, number],
    shadows: true,
    cloudCount: 28,
    particleCount: 64,
    cityDetail: 1,
    antialias: true,
  },
} as const;
