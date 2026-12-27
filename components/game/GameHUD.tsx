"use client";

import {
  Camera,
  Compass,
  Pause,
  Play,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Wind,
} from "lucide-react";
import { useGameStore } from "@/store/useGameStore";
import { usePlayerStore } from "@/store/usePlayerStore";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface GameHUDProps {
  isMobile: boolean;
  onPauseToggle: () => void;
  onResetKite: () => void;
  onToggleFreeCam: () => void;
  onToggleMute: () => void;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function GameHUD({
  isMobile,
  onPauseToggle,
  onResetKite,
  onToggleFreeCam,
  onToggleMute,
}: GameHUDProps) {
  const profile = usePlayerStore((s) => s.profile);
  const settings = usePlayerStore((s) => s.settings);

  const {
    mode,
    phase,
    score,
    cuts,
    timeRemaining,
    countdownRemaining,
    playersAlive,
    playersTotal,
    windSpeed,
    windDirectionDeg,
    stringLength,
    stringTension,
    fps,
    connectionStatus,
    freeCamera,
    engagementProgress,
    engagedOpponentName,
    nearestOpponentName,
    nearestOpponentDist,
    radarBlips,
    notifications,
    isPulling,
    isReleasing,
  } = useGameStore();

  const tensionPct = Math.round(stringTension * 100);
  const tensionColor =
    tensionPct > 78
      ? "bg-crimson-cut"
      : tensionPct > 55
      ? "bg-marigold-brand"
      : "bg-sky-bright";

  const showNetBadge = mode !== "free-flight";

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4"
      style={{
        paddingTop: "max(0.75rem, env(safe-area-inset-top))",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right))",
      }}
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top Left: Player identity, score & compact Sky Radar */}
        <div className="flex flex-col items-start gap-2">
          <GlassPanel className="px-3 py-2 sm:px-4 sm:py-2.5">
            <div className="flex items-center gap-2.5">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="max-w-[110px] truncate text-xs font-extrabold sm:max-w-[150px] sm:text-sm">
                    {profile.nickname || "Guest Flyer"}
                  </span>
                  {showNetBadge && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        connectionStatus === "connected"
                          ? "bg-emerald-500/25 text-emerald-300"
                          : "bg-amber-500/25 text-amber-200"
                      }`}
                    >
                      {connectionStatus === "connected" ? (
                        <Wifi className="h-2.5 w-2.5" />
                      ) : (
                        <WifiOff className="h-2.5 w-2.5" />
                      )}
                      {connectionStatus}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] font-semibold text-sky-pale/85 sm:text-xs">
                  <span className="text-marigold-brand">{score} pts</span>
                  <span>•</span>
                  <span>{cuts} cuts</span>
                </div>
              </div>
            </div>
          </GlassPanel>

          {/* Sky Radar + Nearest Rival distance badge */}
          <div className="flex items-center gap-2">
            <div
              className="relative h-14 w-14 overflow-hidden rounded-full border border-white/25 bg-navy-deep/65 shadow-lg backdrop-blur-md sm:h-16 sm:w-16"
              aria-label="Sky radar showing nearby kites"
            >
              {/* Crosshairs */}
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
              <div className="absolute inset-3 rounded-full border border-white/15" />
              {/* Self kite center dot */}
              <div className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-marigold-brand shadow-[0_0_8px_#FFC933]" />
              {/* Rival blips */}
              {radarBlips.map((b) => (
                <div
                  key={b.id}
                  title={b.nickname}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${50 + b.dx * 40}%`,
                    top: `${50 + b.dz * 40}%`,
                  }}
                >
                  {b.isDanger && !b.isCut && (
                    <span className="absolute inset-0 h-2.5 w-2.5 animate-ping rounded-full bg-crimson-cut opacity-75" />
                  )}
                  <span
                    className={`relative block h-2 w-2 rounded-full ${
                      b.isCut
                        ? "bg-white/30"
                        : b.isDanger
                        ? "bg-crimson-cut ring-1 ring-white/70"
                        : "bg-sky-bright"
                    }`}
                  />
                </div>
              ))}
            </div>

            {nearestOpponentName && nearestOpponentDist !== null && (
              <div
                className={`rounded-xl border px-2.5 py-1 text-[10px] font-extrabold backdrop-blur-md sm:text-xs ${
                  nearestOpponentDist <= 18
                    ? "border-marigold-brand bg-saffron-brand/75 text-white"
                    : "border-white/20 bg-navy-deep/65 text-sky-pale"
                }`}
              >
                <div>{nearestOpponentDist <= 18 ? "CROSS STRING!" : "Nearest Rival"}</div>
                <div className="text-[11px] font-black text-white tabular-nums">
                  {nearestOpponentName} • {nearestOpponentDist}m
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top Center: Timer / Countdown */}
        <GlassPanel className="px-3.5 py-1.5 text-center sm:px-5 sm:py-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-sky-pale/75">
            {mode === "free-flight"
              ? "Free Flight"
              : phase === "countdown"
              ? "Launch In"
              : "Match Time"}
          </div>
          <div className="font-display text-lg font-black tabular-nums leading-tight sm:text-2xl">
            {mode === "free-flight"
              ? "∞"
              : phase === "countdown"
              ? countdownRemaining
              : formatTimer(timeRemaining)}
          </div>
        </GlassPanel>

        {/* Top Right: Remaining players, Wind, Controls */}
        <div className="flex flex-col items-end gap-1.5">
          <GlassPanel className="flex items-center gap-3 px-3 py-2 text-xs font-bold sm:px-4 sm:py-2.5">
            <span className="inline-flex items-center gap-1 text-white">
              <Users className="h-3.5 w-3.5 text-marigold-brand" />
              {playersAlive}/{playersTotal}
            </span>
            <span className="inline-flex items-center gap-1 text-sky-pale">
              <Wind className="h-3.5 w-3.5 text-sky-bright" />
              {windSpeed} m/s
            </span>
            <span
              className="hidden items-center gap-1 text-sky-pale/85 sm:inline-flex"
              title="Wind direction"
            >
              <Compass
                className="h-3.5 w-3.5 text-marigold-brand transition-transform"
                style={{ transform: `rotate(${windDirectionDeg}deg)` }}
              />
            </span>
            {settings.showFps && (
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-emerald-300 tabular-nums">
                {fps} FPS
              </span>
            )}
          </GlassPanel>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-navy-deep/65 text-white backdrop-blur-md hover:bg-navy-deep/85"
              aria-label={settings.muted ? "Unmute sound" : "Mute sound"}
            >
              {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            {!isMobile && (
              <button
                type="button"
                onClick={onToggleFreeCam}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border backdrop-blur-md ${
                  freeCamera
                    ? "border-marigold-brand bg-saffron-brand/40 text-white"
                    : "border-white/20 bg-navy-deep/65 text-white hover:bg-navy-deep/85"
                }`}
                aria-label="Toggle Rooftop POV or Chase Camera"
                title="Switch Rooftop POV / Chase Cam (C)"
              >
                <Camera className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onPauseToggle}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-navy-deep/65 text-white backdrop-blur-md hover:bg-navy-deep/85"
              aria-label={phase === "paused" ? "Resume" : "Pause"}
            >
              {phase === "paused" ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* String Duel Engagement Indicator */}
      {engagementProgress > 0.08 && engagedOpponentName && (
        <div className="pointer-events-none mx-auto mt-1 flex flex-col items-center">
          <div className="rounded-full border border-marigold-brand/60 bg-navy-deep/80 px-4 py-1.5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-marigold-brand">
              <span>⚡ Manjha Locked • {engagedOpponentName}</span>
            </div>
            <div className="mt-1 h-1.5 w-44 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-gradient-to-r from-marigold-brand to-crimson-cut transition-all duration-75"
                style={{ width: `${Math.round(engagementProgress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* KAI PO CHE & Match Toast Notifications */}
      <div className="pointer-events-none fixed left-1/2 top-24 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-2xl border px-5 py-2 text-center shadow-2xl backdrop-blur-md ${
              n.type === "cut"
                ? "border-marigold-brand bg-gradient-to-r from-saffron-brand/90 to-marigold-brand/90 text-navy-deep"
                : n.type === "eliminated"
                ? "border-white/40 bg-crimson-cut/90 text-white"
                : "border-white/25 bg-navy-deep/80 text-white"
            }`}
          >
            <div className="font-display text-sm font-black tracking-wide sm:text-base">
              {n.title}
            </div>
            {n.subtitle && <div className="text-[11px] font-semibold opacity-90">{n.subtitle}</div>}
          </div>
        ))}
      </div>

      {/* Bottom Desktop Controls & Tension Gauge */}
      {!isMobile ? (
        <div className="flex items-end justify-between gap-4">
          <GlassPanel className="px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-4 text-[11px] font-bold uppercase tracking-wider text-sky-pale/80">
              <span>String Tension</span>
              <span className="tabular-nums text-white">{tensionPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-44 overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full transition-all duration-75 ${tensionColor}`}
                style={{ width: `${tensionPct}%` }}
              />
            </div>
            <div className="mt-1 text-[11px] text-white/70">Length: {stringLength}m</div>
          </GlassPanel>

          <GlassPanel className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-white/85">
            <span>
              <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] text-white">
                WASD
              </kbd>{" "}
              Steer
            </span>
            <span className={isPulling ? "text-marigold-brand" : ""}>
              <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] text-white">
                Space
              </kbd>{" "}
              Pull (Khech)
            </span>
            <span className={isReleasing ? "text-sky-bright" : ""}>
              <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] text-white">
                Shift
              </kbd>{" "}
              Release (Dheel)
            </span>
            {mode === "free-flight" && (
              <button
                type="button"
                onClick={onResetKite}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-white hover:bg-white/20"
              >
                <RotateCcw className="h-3 w-3" /> R
              </button>
            )}
          </GlassPanel>
        </div>
      ) : (
        /* Compact tension bar for mobile landscape tucked above controls */
        <div className="pointer-events-none mx-auto mb-1">
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-navy-deep/55 px-3 py-1 backdrop-blur-sm">
            <span className="text-[10px] font-bold uppercase text-white/75">Tension</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full ${tensionColor}`}
                style={{ width: `${tensionPct}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-white tabular-nums">{stringLength}m</span>
          </div>
        </div>
      )}
    </div>
  );
}
