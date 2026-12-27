"use client";

import type { CutEventPayload, LeaderboardEntry } from "@/types/multiplayer";

export async function submitMatchResults(payload: {
  roomCode: string;
  matchId: string;
  hostId: string;
  durationSeconds: number;
  events: CutEventPayload[];
  participants: Array<{
    playerId: string;
    nickname: string;
    avatarId: string;
    survivalTime: number;
  }>;
}): Promise<{ ok: boolean; error?: string; standings?: unknown[] }> {
  try {
    const res = await fetch("/api/matches/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Failed to record match." };
    }
    return { ok: true, standings: json.standings };
  } catch {
    return { ok: false, error: "Network error submitting results." };
  }
}

export async function fetchLeaderboard(): Promise<{
  configured: boolean;
  entries: LeaderboardEntry[];
  message?: string;
}> {
  try {
    const res = await fetch("/api/leaderboard", { cache: "no-store" });
    if (!res.ok) {
      return { configured: false, entries: [], message: "Could not load leaderboard." };
    }
    return (await res.json()) as {
      configured: boolean;
      entries: LeaderboardEntry[];
      message?: string;
    };
  } catch {
    return { configured: false, entries: [], message: "Offline or unreachable." };
  }
}
