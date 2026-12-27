"use client";

import { useEffect, useRef } from "react";
import type { KiteInputState } from "@/types/game";

interface KeyboardCallbacks {
  onReset?: () => void;
  onTogglePause?: () => void;
  onToggleFreeCam?: () => void;
}

/**
 * Responsive desktop keyboard input hook.
 * Prevents default scrolling only for game keys while active and never interferes
 * with text inputs/textareas or normal browser shortcuts (Cmd/Ctrl combos).
 */
export function useKeyboardInput(active: boolean, callbacks?: KeyboardCallbacks) {
  const keysRef = useRef<Set<string>>(new Set());
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    if (!active) {
      keysRef.current.clear();
      return;
    }

    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditable(e.target)) return;
      const code = e.code;

      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space"
      ) {
        e.preventDefault();
      }

      keysRef.current.add(code);

      if (code === "KeyR" && !e.repeat) callbacksRef.current?.onReset?.();
      if ((code === "KeyP" || code === "Escape") && !e.repeat) {
        callbacksRef.current?.onTogglePause?.();
      }
      if (code === "KeyC" && !e.repeat) callbacksRef.current?.onToggleFreeCam?.();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [active]);

  const sampleInput = (): KiteInputState => {
    const k = keysRef.current;
    const left = k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0;
    const right = k.has("KeyD") || k.has("ArrowRight") ? 1 : 0;
    const up = k.has("KeyW") || k.has("ArrowUp") ? 1 : 0;
    const down = k.has("KeyS") || k.has("ArrowDown") ? 1 : 0;

    return {
      moveX: right - left,
      moveY: up - down,
      pull: k.has("Space"),
      release: k.has("ShiftLeft") || k.has("ShiftRight"),
    };
  };

  return { sampleInput, keysRef };
}
