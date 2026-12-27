export type KiteDesignId =
  | "classic"
  | "fighter"
  | "butterfly"
  | "traditional"
  | "premium";

export type KitePatternId =
  | "diamond"
  | "stripe"
  | "sunburst"
  | "checker"
  | "mandala";

export type GraphicsQuality = "low" | "medium" | "high";
export type JoystickPosition = "fixed" | "floating";
export type DaylightMode = "morning" | "noon" | "golden";
export type GameMode =
  | "free-flight"
  | "private"
  | "quick"
  | "1v1"
  | "tournament";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface KiteColors {
  primary: string;
  secondary: string;
  accent: string;
  tail: string;
}

export interface KiteDesign {
  id: KiteDesignId;
  name: string;
  gujaratiName: string;
  description: string;
  defaultColors: KiteColors;
  defaultPattern: KitePatternId;
  widthScale: number;
  heightScale: number;
  tailLength: number;
  tailCount: number;
  agility: number;
  stability: number;
  cutBonus: number;
  unlockRequirement?: string;
}

export interface KiteInputState {
  moveX: number; // -1 (left) to 1 (right)
  moveY: number; // -1 (down) to 1 (up)
  pull: boolean; // khech (pull tight / cut stroke)
  release: boolean; // dheel (release slack / glide out)
}

export interface KiteSimulationState {
  position: Vec3;
  velocity: Vec3;
  rotation: Vec3; // pitch, yaw, roll in radians
  anchor: Vec3; // player's rooftop hand position
  stringLength: number;
  stringTension: number; // 0 to 1
  flutterPhase: number;
  isPulling: boolean;
  isReleasing: boolean;
  isCut: boolean;
  cutAt?: number;
  fallSpin: Vec3;
}

export interface WindState {
  direction: number; // radians in XZ plane
  baseSpeed: number; // m/s
  currentSpeed: number; // including gusts
  gustIntensity: number; // 0 to 1
  turbulence: Vec3;
  time: number;
}

export interface KitePhysicsConfig {
  maxSpeed: number;
  acceleration: number;
  drag: number;
  gravity: number;
  liftFactor: number;
  windInfluence: number;
  minStringLength: number;
  maxStringLength: number;
  pullSpeed: number;
  releaseSpeed: number;
  tensionBuildRate: number;
  tensionDecayRate: number;
  minAltitude: number;
  maxAltitude: number;
  arenaRadius: number;
  bankFactor: number;
  pitchFactor: number;
  smoothing: number;
}

export interface CuttingConfig {
  maxStringDistance: number;
  minRelativeSpeed: number;
  minCombinedTension: number;
  engagementThreshold: number;
  cutCooldownMs: number;
  pullAdvantageMultiplier: number;
  releaseAdvantageMultiplier: number;
}

export interface PlayerSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  controlSensitivity: number;
  joystickPosition: JoystickPosition;
  showFps: boolean;
  performanceMode: boolean;
  daylightMode: DaylightMode;
}

export interface LocalMatchRecord {
  id: string;
  mode: GameMode;
  playedAt: string;
  score: number;
  cuts: number;
  survivalTime: number;
  placement: number;
  totalPlayers: number;
  won: boolean;
}

export interface PlayerProfileLocal {
  id: string;
  nickname: string;
  avatarId: string;
  selectedKite: KiteDesignId;
  kiteColors: KiteColors;
  kitePattern: KitePatternId;
  sessionToken: string;
  stats: {
    matches: number;
    wins: number;
    cuts: number;
    score: number;
    bestScore: number;
  };
  history: LocalMatchRecord[];
}

export interface HudNotification {
  id: string;
  type: "cut" | "eliminated" | "info" | "victory" | "system";
  title: string;
  subtitle?: string;
  createdAt: number;
}
