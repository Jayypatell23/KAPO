"use client";

import { create } from "zustand";
import type { GameMode, HudNotification } from "@/types/game";
import type { ConnectionStatus } from "@/types/multiplayer";

export type MatchPhase = "idle" | "countdown" | "playing" | "paused" | "eliminated" | "finished";

export interface MatchStanding {
  playerId: string;
  nickname: string;
  score: number;
  cuts: number;
  survivalTime: number;
  placement: number;
  isSelf?: boolean;
}

export interface RadarBlip {
  id: string;
  nickname: string;
  dx: number; // normalized -1 to 1 relative to player kite
  dz: number; // normalized -1 to 1 relative to player kite
  isDanger: boolean;
  isCut: boolean;
}

interface GameStoreState {
  mode: GameMode;
  phase: MatchPhase;
  roomCode: string | null;
  matchId: string | null;
  score: number;
  cuts: number;
  timeRemaining: number;
  countdownRemaining: number;
  playersTotal: number;
  playersAlive: number;
  windSpeed: number;
  windDirectionDeg: number;
  stringLength: number;
  stringTension: number;
  altitude: number;
  fps: number;
  connectionStatus: ConnectionStatus;
  latencyMs: number;
  isPulling: boolean;
  isReleasing: boolean;
  freeCamera: boolean;
  engagementProgress: number; // 0 to 1 when cutting tension builds
  engagedOpponentName: string | null;
  nearestOpponentName: string | null;
  nearestOpponentDist: number | null;
  radarBlips: RadarBlip[];
  winnerName: string | null;
  standings: MatchStanding[];
  notifications: HudNotification[];

  setHudMetrics: (partial: Partial<GameStoreState>) => void;
  pushNotification: (n: Omit<HudNotification, "id" | "createdAt">) => void;
  dismissOldNotifications: () => void;
  resetMatchHud: (mode: GameMode, roomCode?: string | null) => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  mode: "free-flight",
  phase: "idle",
  roomCode: null,
  matchId: null,
  score: 0,
  cuts: 0,
  timeRemaining: 300,
  countdownRemaining: 0,
  playersTotal: 1,
  playersAlive: 1,
  windSpeed: 9.2,
  windDirectionDeg: 25,
  stringLength: 38,
  stringTension: 0.35,
  altitude: 28,
  fps: 60,
  connectionStatus: "idle",
  latencyMs: 0,
  isPulling: false,
  isReleasing: false,
  freeCamera: false,
  engagementProgress: 0,
  engagedOpponentName: null,
  nearestOpponentName: null,
  nearestOpponentDist: null,
  radarBlips: [],
  winnerName: null,
  standings: [],
  notifications: [],

  setHudMetrics: (partial) => set((state) => ({ ...state, ...partial })),

  pushNotification: (n) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const item: HudNotification = { ...n, id, createdAt: Date.now() };
    set((state) => ({
      notifications: [item, ...state.notifications].slice(0, 4),
    }));
  },

  dismissOldNotifications: () => {
    const cutoff = Date.now() - 4200;
    const filtered = get().notifications.filter((n) => n.createdAt > cutoff);
    if (filtered.length !== get().notifications.length) {
      set({ notifications: filtered });
    }
  },

  resetMatchHud: (mode, roomCode = null) =>
    set({
      mode,
      phase: mode === "free-flight" ? "playing" : "countdown",
      roomCode,
      matchId: null,
      score: 0,
      cuts: 0,
      timeRemaining: 300,
      countdownRemaining: mode === "free-flight" ? 0 : 10,
      playersTotal: 1,
      playersAlive: 1,
      engagementProgress: 0,
      engagedOpponentName: null,
      winnerName: null,
      standings: [],
      notifications: [],
    }),
}));
