import { describe, expect, it } from "vitest";
import {
  interpolateRemoteSnapshot,
  pushSnapshotToBuffer,
} from "@/services/realtimeService";
import type { KiteNetworkSnapshot, RemoteKiteInterpolation } from "@/types/multiplayer";

describe("Realtime Snapshot Interpolation", () => {
  it("drops duplicate/out-of-order packets and interpolates smoothly", () => {
    const map = new Map<string, RemoteKiteInterpolation>();
    const s1: KiteNetworkSnapshot = {
      playerId: "u1",
      seq: 1,
      timestamp: 1000,
      position: { x: 0, y: 20, z: 0 },
      velocity: { x: 10, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      anchor: { x: 0, y: 12, z: 30 },
      stringLength: 40,
      stringTension: 0.5,
      isPulling: false,
      isReleasing: false,
      isCut: false,
    };
    const s2: KiteNetworkSnapshot = {
      ...s1,
      seq: 2,
      timestamp: 1200,
      position: { x: 20, y: 30, z: 0 },
    };
    const stale: KiteNetworkSnapshot = { ...s1, seq: 1, timestamp: 1100 };

    pushSnapshotToBuffer(map, s1);
    pushSnapshotToBuffer(map, s2);
    pushSnapshotToBuffer(map, stale);

    const entry = map.get("u1")!;
    expect(entry.snapshots).toHaveLength(2);
    expect(entry.lastSeq).toBe(2);

    // INTERPOLATION_DELAY_MS is 110ms -> renderTimeMs 1210 samples t = (1100 - 1000)/200 = 0.5
    const interp = interpolateRemoteSnapshot(entry, 1210)!;
    expect(interp.position.x).toBeCloseTo(10, 2);
    expect(interp.position.y).toBeCloseTo(25, 2);
  });
});
