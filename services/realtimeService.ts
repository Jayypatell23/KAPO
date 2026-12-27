"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { NETWORK } from "@/lib/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ConnectionStatus,
  CutEventPayload,
  KiteNetworkSnapshot,
  MatchLifecyclePayload,
  PresencePlayerState,
  RemoteKiteInterpolation,
} from "@/types/multiplayer";

export interface RealtimeHandlers {
  onStatus?: (status: ConnectionStatus) => void;
  onPresence?: (players: PresencePlayerState[]) => void;
  onSnapshot?: (snapshot: KiteNetworkSnapshot) => void;
  onCutEvent?: (event: CutEventPayload) => void;
  onMatchLifecycle?: (payload: MatchLifecyclePayload) => void;
  onHostNotification?: (payload: { title: string; subtitle?: string }) => void;
}

/**
 * Interpolates a remote player's transform from a timestamped snapshot buffer
 * so all 8 kites glide smoothly even over variable mobile networks.
 */
export function interpolateRemoteSnapshot(
  entry: RemoteKiteInterpolation,
  renderTimeMs: number
): KiteNetworkSnapshot | null {
  const snaps = entry.snapshots;
  if (snaps.length === 0) return null;
  if (snaps.length === 1) return snaps[0];

  const targetTime = renderTimeMs - NETWORK.INTERPOLATION_DELAY_MS;

  let prev = snaps[0];
  let next = snaps[snaps.length - 1];

  for (let i = 0; i < snaps.length - 1; i++) {
    if (snaps[i].timestamp <= targetTime && snaps[i + 1].timestamp >= targetTime) {
      prev = snaps[i];
      next = snaps[i + 1];
      break;
    }
  }

  if (targetTime >= next.timestamp) {
    // Short dead-reckoning clamp (max 160ms) to avoid jitter on packet drops
    const extraSec = Math.min(0.16, (targetTime - next.timestamp) / 1000);
    return {
      ...next,
      position: {
        x: next.position.x + next.velocity.x * extraSec,
        y: next.position.y + next.velocity.y * extraSec,
        z: next.position.z + next.velocity.z * extraSec,
      },
    };
  }

  const span = Math.max(1, next.timestamp - prev.timestamp);
  const t = Math.max(0, Math.min(1, (targetTime - prev.timestamp) / span));

  const lerp = (a: number, b: number) => a + (b - a) * t;

  return {
    playerId: next.playerId,
    seq: next.seq,
    timestamp: targetTime,
    position: {
      x: lerp(prev.position.x, next.position.x),
      y: lerp(prev.position.y, next.position.y),
      z: lerp(prev.position.z, next.position.z),
    },
    velocity: {
      x: lerp(prev.velocity.x, next.velocity.x),
      y: lerp(prev.velocity.y, next.velocity.y),
      z: lerp(prev.velocity.z, next.velocity.z),
    },
    rotation: {
      x: lerp(prev.rotation.x, next.rotation.x),
      y: lerp(prev.rotation.y, next.rotation.y),
      z: lerp(prev.rotation.z, next.rotation.z),
    },
    anchor: next.anchor,
    stringLength: lerp(prev.stringLength, next.stringLength),
    stringTension: lerp(prev.stringTension, next.stringTension),
    isPulling: next.isPulling,
    isReleasing: next.isReleasing,
    isCut: next.isCut || prev.isCut,
  };
}

export function pushSnapshotToBuffer(
  map: Map<string, RemoteKiteInterpolation>,
  snapshot: KiteNetworkSnapshot,
  meta?: Pick<
    RemoteKiteInterpolation,
    "nickname" | "selectedKite" | "kiteColors" | "kitePattern"
  >
): void {
  const existing = map.get(snapshot.playerId);
  if (existing && snapshot.seq <= existing.lastSeq) {
    // Drop out-of-order / duplicate packet
    return;
  }

  const entry: RemoteKiteInterpolation = existing ?? {
    playerId: snapshot.playerId,
    nickname: meta?.nickname ?? "Flyer",
    selectedKite: meta?.selectedKite ?? "classic",
    kiteColors: meta?.kiteColors ?? {
      primary: "#1BA8F0",
      secondary: "#FFC933",
      accent: "#0B1D3A",
      tail: "#FF6B1A",
    },
    kitePattern: meta?.kitePattern ?? "diamond",
    isEliminated: snapshot.isCut,
    snapshots: [],
    lastSeq: -1,
    lastUpdated: Date.now(),
  };

  if (meta) {
    entry.nickname = meta.nickname;
    entry.selectedKite = meta.selectedKite;
    entry.kiteColors = meta.kiteColors;
    entry.kitePattern = meta.kitePattern;
  }

  entry.snapshots.push(snapshot);
  if (entry.snapshots.length > NETWORK.MAX_SNAPSHOT_BUFFER) {
    entry.snapshots.shift();
  }
  entry.lastSeq = snapshot.seq;
  entry.lastUpdated = Date.now();
  if (snapshot.isCut) entry.isEliminated = true;

  map.set(snapshot.playerId, entry);
}

/**
 * Modular Supabase Realtime channel controller.
 * Uses Presence for connected players and throttled Broadcast for kite movement & match events.
 * Designed so it can be swapped for a dedicated authoritative WebSocket server later.
 */
export class KapoRealtimeRoom {
  private channel: RealtimeChannel | null = null;
  private roomCode: string;
  private selfPresence: PresencePlayerState | null = null;
  private seq = 0;
  private lastBroadcastAt = 0;
  private handlers: RealtimeHandlers;

  constructor(roomCode: string, handlers: RealtimeHandlers) {
    this.roomCode = roomCode.toUpperCase();
    this.handlers = handlers;
  }

  async connect(presence: PresencePlayerState): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      this.handlers.onStatus?.("error");
      return false;
    }

    this.selfPresence = presence;
    this.handlers.onStatus?.("connecting");

    const channel = supabase.channel(`kapo-room:${this.roomCode}`, {
      config: {
        presence: { key: presence.playerId },
        broadcast: { self: false, ack: false },
      },
    });

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<PresencePlayerState>();
      const players: PresencePlayerState[] = [];
      Object.values(state).forEach((entries) => {
        if (entries && entries[0]) {
          players.push(entries[0]);
        }
      });
      players.sort((a, b) => a.joinedAt - b.joinedAt);
      this.handlers.onPresence?.(players);
    });

    channel.on("broadcast", { event: "kite_state" }, ({ payload }) => {
      if (payload) {
        this.handlers.onSnapshot?.(payload as KiteNetworkSnapshot);
      }
    });

    channel.on("broadcast", { event: "cut_event" }, ({ payload }) => {
      if (payload) {
        this.handlers.onCutEvent?.(payload as CutEventPayload);
      }
    });

    channel.on("broadcast", { event: "match_lifecycle" }, ({ payload }) => {
      if (payload) {
        this.handlers.onMatchLifecycle?.(payload as MatchLifecyclePayload);
      }
    });

    channel.on("broadcast", { event: "room_notice" }, ({ payload }) => {
      if (payload) {
        this.handlers.onHostNotification?.(payload as { title: string; subtitle?: string });
      }
    });

    return new Promise((resolve) => {
      channel.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          this.handlers.onStatus?.("connected");
          if (this.selfPresence) {
            await channel.track(this.selfPresence);
          }
          resolve(true);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          this.handlers.onStatus?.("reconnecting");
          resolve(false);
        } else if (status === "CLOSED") {
          this.handlers.onStatus?.("disconnected");
        }
      });
      this.channel = channel;
    });
  }

  async updatePresence(partial: Partial<PresencePlayerState>): Promise<void> {
    if (!this.channel || !this.selfPresence) return;
    this.selfPresence = { ...this.selfPresence, ...partial };
    await this.channel.track(this.selfPresence);
  }

  broadcastKiteState(
    snapshot: Omit<KiteNetworkSnapshot, "seq" | "timestamp">,
    force = false
  ): void {
    if (!this.channel) return;
    const now = performance.now();
    if (!force && now - this.lastBroadcastAt < NETWORK.BROADCAST_INTERVAL_MS) {
      return;
    }
    this.lastBroadcastAt = now;
    this.seq += 1;

    const fullSnapshot: KiteNetworkSnapshot = {
      ...snapshot,
      seq: this.seq,
      timestamp: Date.now(),
    };

    void this.channel.send({
      type: "broadcast",
      event: "kite_state",
      payload: fullSnapshot,
    });
  }

  broadcastCutEvent(event: CutEventPayload): void {
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "cut_event",
      payload: event,
    });
  }

  broadcastMatchLifecycle(payload: MatchLifecyclePayload): void {
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "match_lifecycle",
      payload,
    });
  }

  broadcastNotice(title: string, subtitle?: string): void {
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "room_notice",
      payload: { title, subtitle },
    });
  }

  async disconnect(): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    if (this.channel) {
      try {
        await this.channel.untrack();
      } catch {
        // ignore
      }
      if (supabase) {
        await supabase.removeChannel(this.channel);
      }
      this.channel = null;
    }
  }
}
