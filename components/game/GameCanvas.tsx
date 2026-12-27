"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { QUALITY_PRESETS } from "@/lib/constants";
import { usePlayerStore } from "@/store/usePlayerStore";
import { GameWorld } from "@/game/scenes/GameWorld";
import { WebGLFallback } from "./WebGLFallback";
import type { GameMode, KiteInputState } from "@/types/game";
import type {
  CutEventPayload,
  RemoteKiteInterpolation,
} from "@/types/multiplayer";
import type { KapoRealtimeRoom } from "@/services/realtimeService";

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return <WebGLFallback reason="A 3D rendering error occurred on this device." />;
    }
    return this.props.children;
  }
}

interface GameCanvasProps {
  mode: GameMode;
  anchorIndex: number;
  matchId: string | null;
  windStrength: "calm" | "breezy" | "gusty";
  windSeed?: number;
  isHost: boolean;
  isMobile: boolean;
  inputSamplerRef: React.MutableRefObject<() => KiteInputState>;
  resetCounter: number;
  realtimeRef: React.MutableRefObject<KapoRealtimeRoom | null>;
  remoteKitesRef: React.MutableRefObject<Map<string, RemoteKiteInterpolation>>;
  onLocalCutEvent?: (event: CutEventPayload) => void;
}

export function GameCanvas(props: GameCanvasProps) {
  const settings = usePlayerStore((s) => s.settings);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
  }, []);

  if (!webglOk) {
    return <WebGLFallback />;
  }

  const effectiveQuality = settings.performanceMode ? "low" : settings.graphicsQuality;
  const preset = QUALITY_PRESETS[effectiveQuality] ?? QUALITY_PRESETS.medium;

  return (
    <CanvasErrorBoundary>
      <div className="h-full w-full touch-none select-none">
        <Canvas
          shadows={preset.shadows ? "soft" : false}
          dpr={preset.dpr}
          camera={{ position: [0, 19.3, 34], fov: props.isMobile ? 64 : 56, near: 0.2, far: 420 }}
          gl={{
            antialias: preset.antialias,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
        >
          <GameWorld {...props} />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
