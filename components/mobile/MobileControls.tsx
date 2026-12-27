"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import { VirtualJoystick } from "./VirtualJoystick";
import type { JoystickPosition } from "@/types/game";

interface MobileControlsProps {
  joystickMode: JoystickPosition;
  isFreeFlight: boolean;
  onJoystickChange: (x: number, y: number) => void;
  onPullChange: (active: boolean) => void;
  onReleaseChange: (active: boolean) => void;
  onReset: () => void;
}

/**
 * Dedicated mobile landscape touch layout with independent multitouch Pointer Events
 * for steering (left thumb) and Pull/Release/Reset actions (right thumb).
 */
export function MobileControls({
  joystickMode,
  isFreeFlight,
  onJoystickChange,
  onPullChange,
  onReleaseChange,
  onReset,
}: MobileControlsProps) {
  const [pullPressed, setPullPressed] = useState(false);
  const [releasePressed, setReleasePressed] = useState(false);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6"
      style={{
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        paddingLeft: "max(1rem, env(safe-area-inset-left))",
        paddingRight: "max(1rem, env(safe-area-inset-right))",
      }}
    >
      {/* Left thumb: Virtual Joystick */}
      <VirtualJoystick mode={joystickMode} onChange={onJoystickChange} />

      {/* Right thumb: Pull (Khech) & Release (Dheel) action buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-3 select-none touch-none">
        {isFreeFlight && (
          <button
            type="button"
            onClick={onReset}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-navy-deep/55 text-white shadow-lg backdrop-blur-md active:scale-95"
            aria-label="Relaunch kite"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        )}

        <div className="flex items-end gap-3.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setReleasePressed(true);
              onReleaseChange(true);
            }}
            onPointerUp={() => {
              setReleasePressed(false);
              onReleaseChange(false);
            }}
            onPointerCancel={() => {
              setReleasePressed(false);
              onReleaseChange(false);
            }}
            className={`flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 text-xs font-extrabold tracking-wide shadow-xl backdrop-blur-md transition-transform ${
              releasePressed
                ? "scale-95 border-white bg-sky-brand text-navy-deep"
                : "border-sky-bright/70 bg-navy-deep/55 text-white"
            }`}
            aria-label="Release string (Dheel)"
          >
            <ArrowDown className="mb-0.5 h-6 w-6" />
            DHEEL
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setPullPressed(true);
              onPullChange(true);
            }}
            onPointerUp={() => {
              setPullPressed(false);
              onPullChange(false);
            }}
            onPointerCancel={() => {
              setPullPressed(false);
              onPullChange(false);
            }}
            className={`flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 text-sm font-black tracking-wide shadow-saffron backdrop-blur-md transition-transform ${
              pullPressed
                ? "scale-95 border-white bg-marigold-brand text-navy-deep"
                : "border-marigold-brand bg-gradient-to-br from-saffron-brand to-saffron-deep text-white"
            }`}
            aria-label="Pull string (Khech)"
          >
            <ArrowUp className="mb-0.5 h-7 w-7" />
            KHECH
          </button>
        </div>
      </div>
    </div>
  );
}
