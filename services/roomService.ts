"use client";

import { normalizeRoomCode } from "@/lib/validation";
import type { KiteColors, KiteDesignId, KitePatternId } from "@/types/game";
import type { GameRoom, RoomSettings } from "@/types/multiplayer";

export interface RoomServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export interface PlayerJoinPayload {
  playerId: string;
  nickname: string;
  avatarId: string;
  selectedKite: KiteDesignId;
  kiteColors: KiteColors;
  kitePattern: KitePatternId;
}

export async function createRoom(
  player: PlayerJoinPayload,
  settings?: Partial<RoomSettings>
): Promise<RoomServiceResult<{ roomCode: string; roomId: string; expiresAt: string }>> {
  try {
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hostId: player.playerId,
        nickname: player.nickname,
        avatarId: player.avatarId,
        selectedKite: player.selectedKite,
        kiteColors: player.kiteColors,
        kitePattern: player.kitePattern,
        settings,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Failed to create room.", code: json.code };
    }
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: "Network error while creating room." };
  }
}

export async function fetchRoom(roomCode: string): Promise<RoomServiceResult<GameRoom>> {
  const code = normalizeRoomCode(roomCode);
  try {
    const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Room unavailable.", code: json.code };
    }
    return { ok: true, data: json.room as GameRoom };
  } catch {
    return { ok: false, error: "Network error while loading room." };
  }
}

export async function joinRoom(
  roomCode: string,
  player: PlayerJoinPayload
): Promise<RoomServiceResult<GameRoom>> {
  const code = normalizeRoomCode(roomCode);
  try {
    const res = await fetch(`/api/rooms/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(player),
    });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Could not join room.", code: json.code };
    }
    return { ok: true, data: json.room as GameRoom };
  } catch {
    return { ok: false, error: "Network error while joining room." };
  }
}

export async function updateRoomAction(
  roomCode: string,
  payload: Record<string, unknown>
): Promise<RoomServiceResult<GameRoom>> {
  const code = normalizeRoomCode(roomCode);
  try {
    const res = await fetch(`/api/rooms/${code}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Room action failed.", code: json.code };
    }
    return { ok: true, data: json.room as GameRoom };
  } catch {
    return { ok: false, error: "Network error while updating room." };
  }
}

export async function leaveRoom(roomCode: string, playerId: string): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  try {
    await fetch(`/api/rooms/${code}?playerId=${encodeURIComponent(playerId)}`, {
      method: "DELETE",
    });
  } catch {
    // Best-effort cleanup
  }
}
