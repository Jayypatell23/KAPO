"use client";

import { useCallback, useRef, useState } from "react";
import type { JoystickPosition } from "@/types/game";

interface VirtualJoystickProps {
  mode: JoystickPosition;
  onChange: (x: number, y: number) => void;
}

const MAX_RADIUS = 46;

/**
 * Multitouch-safe Pointer Events virtual joystick for mobile landscape gameplay.
 * Supports both fixed and floating anchor modes and handles pointer cancellation cleanly.
 */
export function VirtualJoystick({ mode, onChange }: VirtualJoystickProps) {
  const activePointerId = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const zoneRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [floatCenter, setFloatCenter] = useState<{ x: number; y: number } | null>(null);

  const reset = useCallback(() => {
    activePointerId.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    setFloatCenter(null);
    onChange(0, 0);
  }, [onChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    setActive(true);

    const rect = zoneRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (mode === "floating") {
      originRef.current = { x: e.clientX, y: e.clientY };
      setFloatCenter({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    } else {
      originRef.current = { x: rect.left + 76, y: rect.top + rect.height - 76 };
      const dx = e.clientX - originRef.current.x;
      const dy = e.clientY - originRef.current.y;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, MAX_RADIUS);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;
      setKnob({ x: kx, y: ky });
      onChange(kx / MAX_RADIUS, -ky / MAX_RADIUS);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    const dx = e.clientX - originRef.current.x;
    const dy = e.clientY - originRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnob({ x: kx, y: ky });
    onChange(kx / MAX_RADIUS, -ky / MAX_RADIUS);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    reset();
  };

  const showFloating = mode === "floating" && floatCenter;

  return (
    <div
      ref={zoneRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="pointer-events-auto relative h-44 w-48 select-none touch-none"
      aria-label="Virtual kite steering joystick"
    >
      <div
        className={`absolute flex h-32 w-32 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-opacity duration-150 ${
          active
            ? "border-marigold-brand/80 bg-navy-deep/45 opacity-100"
            : "border-white/35 bg-navy-deep/25 opacity-80"
        } backdrop-blur-sm`}
        style={
          showFloating
            ? { left: floatCenter.x, top: floatCenter.y }
            : { left: 76, top: "calc(100% - 76px)" }
        }
      >
        {/* Crosshair guides */}
        <div className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-white/20" />
        <div
          className={`h-14 w-14 rounded-full border-2 shadow-lg transition-transform duration-75 ${
            active
              ? "border-white bg-gradient-to-br from-saffron-brand to-marigold-brand"
              : "border-white/60 bg-white/25"
          }`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>
    </div>
  );
}
