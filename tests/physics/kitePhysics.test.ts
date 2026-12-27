import { describe, expect, it } from "vitest";
import {
  createInitialKiteState,
  sampleStringCurve,
  stepKitePhysics,
  triggerKiteCut,
} from "@/game/physics/kitePhysics";
import { createInitialWind, updateWind } from "@/game/physics/windSystem";
import { DEFAULT_PHYSICS_CONFIG } from "@/lib/constants";

describe("Wind System", () => {
  it("evolves wind speed smoothly with gusts and stays bounded", () => {
    let wind = createInitialWind(9.0, 0.3);
    for (let i = 0; i < 120; i++) {
      wind = updateWind(wind, 0.05, 42);
      expect(wind.currentSpeed).toBeGreaterThanOrEqual(2.5);
      expect(wind.gustIntensity).toBeGreaterThanOrEqual(0);
      expect(wind.gustIntensity).toBeLessThanOrEqual(1);
    }
  });
});

describe("Kite Physics Engine", () => {
  const anchor = { x: 0, y: 11.5, z: 36 };

  it("responds to upward and rightward steering input", () => {
    const start = createInitialKiteState(anchor, 32, 18);
    const wind = createInitialWind(9.2, 0.4);
    let state = start;
    for (let i = 0; i < 30; i++) {
      state = stepKitePhysics(
        state,
        { moveX: 1, moveY: 1, pull: false, release: false },
        wind,
        0.03,
        DEFAULT_PHYSICS_CONFIG
      );
    }
    expect(state.position.y).toBeGreaterThan(start.position.y);
    expect(state.position.x).not.toBe(start.position.x);
  });

  it("shortens string and increases tension when pulling (khech)", () => {
    const start = createInitialKiteState(anchor, 34, 18);
    const wind = createInitialWind(10, 0);
    let state = start;
    for (let i = 0; i < 40; i++) {
      state = stepKitePhysics(
        state,
        { moveX: 0, moveY: 0, pull: true, release: false },
        wind,
        0.03,
        DEFAULT_PHYSICS_CONFIG
      );
    }
    expect(state.stringLength).toBeLessThan(start.stringLength);
    expect(state.stringTension).toBeGreaterThan(start.stringTension);
  });

  it("lengthens string and lowers tension when releasing (dheel)", () => {
    const start = createInitialKiteState(anchor, 28, 18);
    const wind = createInitialWind(8, 0);
    let state = { ...start, stringTension: 0.9 };
    for (let i = 0; i < 40; i++) {
      state = stepKitePhysics(
        state,
        { moveX: 0, moveY: 0, pull: false, release: true },
        wind,
        0.03,
        DEFAULT_PHYSICS_CONFIG
      );
    }
    expect(state.stringLength).toBeGreaterThan(start.stringLength);
    expect(state.stringTension).toBeLessThan(0.9);
  });

  it("never exceeds the configured string length tether distance", () => {
    const start = createInitialKiteState(anchor, 32, 18);
    const wind = createInitialWind(18, 0.2);
    let state = start;
    for (let i = 0; i < 80; i++) {
      state = stepKitePhysics(
        state,
        { moveX: 1, moveY: 1, pull: false, release: false },
        wind,
        0.03,
        DEFAULT_PHYSICS_CONFIG
      );
      const dist = Math.hypot(
        state.position.x - anchor.x,
        state.position.y - anchor.y,
        state.position.z - anchor.z
      );
      expect(dist).toBeLessThanOrEqual(state.stringLength + 0.05);
    }
  });

  it("tumbles downward and zeroes tension when cut", () => {
    const initial = createInitialKiteState(anchor, 30, 26);
    const cutState = triggerKiteCut(initial, 1000);
    expect(cutState.isCut).toBe(true);
    expect(cutState.stringTension).toBe(0);

    const wind = createInitialWind(8, 0);
    let state = cutState;
    for (let i = 0; i < 60; i++) {
      state = stepKitePhysics(
        state,
        { moveX: 1, moveY: 1, pull: true, release: false },
        wind,
        0.04,
        DEFAULT_PHYSICS_CONFIG
      );
    }
    expect(state.position.y).toBeLessThan(initial.position.y);
  });

  it("samples sagging string curve with endpoints anchored cleanly", () => {
    const pts = sampleStringCurve(anchor, { x: 0, y: 36, z: 0 }, 0.3, 10);
    expect(pts).toHaveLength(11);
    expect(pts[0]).toEqual(anchor);
    expect(pts[10]).toEqual({ x: 0, y: 36, z: 0 });
    expect(pts[5].y).toBeLessThan((anchor.y + 36) / 2);
  });
});
