import type {
  GameMode,
  KiteColors,
  KiteDesignId,
  KitePatternId,
  Vec3,
  WindState,
} from "./game";

export type RoomStatus = "waiting" | "countdown" | "playing" | "finished" | "expired";
export type ConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting" | "disconnected" | "error";

export interface RoomSettings {
  mode: GameMode;
  maxPlayers: number;
  durationSeconds: number;
  countdownSeconds: number;
  windStrength: "calm" | "breezy" | "gusty";
  allowRespawn: boolean;
}

export interface RoomPlayer {
  id: string;
  playerId: string;
  nickname: string;
  avatarId: string;
  selectedKite: KiteDesignId;
  kiteColors: KiteColors;
  kitePattern: KitePatternId;
  isReady: boolean;
  isHost: boolean;
  isOnline: boolean;
  isEliminated: boolean;
  score: number;
  cuts: number;
  joinedAt: string;
  anchorIndex: number;
}

export interface GameRoom {
  id: string;
  roomCode: string;
  hostId: string;
  status: RoomStatus;
  maxPlayers: number;
  settings: RoomSettings;
  createdAt: string;
  expiresAt: string;
  players: RoomPlayer[];
}

export interface KiteNetworkSnapshot {
  playerId: string;
  seq: number;
  timestamp: number;
  position: Vec3;
  velocity: Vec3;
  rotation: Vec3;
  anchor: Vec3;
  stringLength: number;
  stringTension: number;
  isPulling: boolean;
  isReleasing: boolean;
  isCut: boolean;
}

export interface CutEventPayload {
  eventId: string;
  matchId: string;
  attackerId: string;
  attackerName: string;
  victimId: string;
  victimName: string;
  position: Vec3;
  timestamp: number;
  engagementDuration: number;
  relativeSpeed: number;
  attackerTension: number;
  victimTension: number;
}

export interface MatchLifecyclePayload {
  matchId: string;
  roomCode: string;
  phase: "countdown" | "started" | "ended";
  countdownEndsAt?: number;
  startedAt?: number;
  endedAt?: number;
  durationSeconds: number;
  windSeed: number;
  wind?: Pick<WindState, "direction" | "baseSpeed">;
  winnerId?: string;
  winnerName?: string;
  standings?: Array<{
    playerId: string;
    nickname: string;
    score: number;
    cuts: number;
    survivalTime: number;
    placement: number;
  }>;
}

export interface PresencePlayerState {
  playerId: string;
  nickname: string;
  avatarId: string;
  selectedKite: KiteDesignId;
  kiteColors: KiteColors;
  kitePattern: KitePatternId;
  isReady: boolean;
  isHost: boolean;
  anchorIndex: number;
  joinedAt: number;
  platform: "mobile" | "desktop";
}

export interface RemoteKiteInterpolation {
  playerId: string;
  nickname: string;
  selectedKite: KiteDesignId;
  kiteColors: KiteColors;
  kitePattern: KitePatternId;
  isEliminated: boolean;
  isBot?: boolean;
  snapshots: KiteNetworkSnapshot[];
  lastSeq: number;
  lastUpdated: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  username: string;
  avatarId: string;
  totalWins: number;
  totalCuts: number;
  totalScore: number;
  totalMatches: number;
  winPercentage: number;
  updatedAt: string;
}
