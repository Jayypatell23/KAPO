import { describe, expect, it } from "vitest";
import {
  evaluateStringDuel,
  segmentToSegmentDistance,
  type EngagementRecord,
  type StringCombatant,
} from "@/game/physics/cuttingEngine";
import { DEFAULT_CUTTING_CONFIG } from "@/lib/constants";

describe("Kite Cutting Engine", () => {
  it("computes exact closest distance between crossing 3D segments", () => {
    const res = segmentToSegmentDistance(
      { x: -10, y: 20, z: 0 },
      { x: 10, y: 20, z: 0 },
      { x: 0, y: 20, z: -10 },
      { x: 0, y: 20, z: 10 }
    );
    expect(res.distance).toBeCloseTo(0, 4);
    expect(res.pointA.x).toBeCloseTo(0, 3);
  });

  it("does NOT cut when strings are far apart", () => {
    const tracker = new Map<string, EngagementRecord>();
    const a: StringCombatant = {
      playerId: "a",
      nickname: "A",
      anchor: { x: -20, y: 12, z: 20 },
      position: { x: -20, y: 35, z: 0 },
      velocity: { x: 12, y: 0, z: 0 },
      stringTension: 0.9,
      isPulling: true,
      isReleasing: false,
      isCut: false,
    };
    const b: StringCombatant = {
      playerId: "b",
      nickname: "B",
      anchor: { x: 20, y: 12, z: 20 },
      position: { x: 20, y: 35, z: 0 },
      velocity: { x: -12, y: 0, z: 0 },
      stringTension: 0.9,
      isPulling: true,
      isReleasing: false,
      isCut: false,
    };
    const res = evaluateStringDuel(a, b, tracker, 0.5, 1000, DEFAULT_CUTTING_CONFIG);
    expect(res.cut).toBeNull();
    expect(res.progress).toBe(0);
  });

  it("cuts after engagement threshold under high tension and prevents duplicate cuts", () => {
    const tracker = new Map<string, EngagementRecord>();
    const a: StringCombatant = {
      playerId: "p1",
      nickname: "Amdavadi",
      anchor: { x: 0, y: 12, z: 25 },
      position: { x: 0, y: 36, z: -15 },
      velocity: { x: 8, y: 4, z: 0 },
      stringTension: 0.92,
      isPulling: true,
      isReleasing: false,
      isCut: false,
      cutBonus: 1.1,
    };
    const b: StringCombatant = {
      playerId: "p2",
      nickname: "Rival",
      anchor: { x: 20, y: 12, z: 5 },
      position: { x: -20, y: 36, z: 5 },
      velocity: { x: -4, y: 0, z: 0 },
      stringTension: 0.55,
      isPulling: false,
      isReleasing: false,
      isCut: false,
    };

    const step1 = evaluateStringDuel(a, b, tracker, 0.06, 5000, DEFAULT_CUTTING_CONFIG);
    expect(step1.cut).toBeNull();
    expect(step1.progress).toBeGreaterThan(0);

    const step2 = evaluateStringDuel(a, b, tracker, 0.16, 5160, DEFAULT_CUTTING_CONFIG);
    expect(step2.cut).not.toBeNull();
    expect(step2.cut?.attackerId).toBe("p1");
    expect(step2.cut?.victimId).toBe("p2");

    // Duplicate within cooldown window must be blocked
    const dup = evaluateStringDuel(a, b, tracker, 0.5, 5400, DEFAULT_CUTTING_CONFIG);
    expect(dup.cut).toBeNull();
  });
});
