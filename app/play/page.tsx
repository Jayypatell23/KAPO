"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { GameViewport } from "@/components/game/GameViewport";
import type { GameMode } from "@/types/game";

const VALID_MODES: GameMode[] = ["free-flight", "private", "quick", "1v1", "tournament"];

function PlayPageInner() {
  const params = useSearchParams();
  const rawMode = params.get("mode") ?? "free-flight";
  const mode: GameMode = VALID_MODES.includes(rawMode as GameMode)
    ? (rawMode as GameMode)
    : "free-flight";
  const rawRoom = params.get("room");
  const roomCode = rawRoom ? rawRoom.toUpperCase().slice(0, 6) : undefined;

  return <GameViewport mode={mode} roomCode={roomCode} />;
}

/**
 * Static edge-cached route (prerendered at build time on Vercel CDN)
 * so navigating to /play never waits on a cold serverless function!
 */
export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[100dvh] w-screen flex-col items-center justify-center bg-gradient-to-r from-[#C4CDD4] via-[#DCCBC0] to-[#F6BE84] text-navy-deep">
          <div className="h-12 w-12 animate-bounce rounded-2xl bg-gradient-to-br from-saffron-brand to-marigold-brand shadow-saffron" />
          <p className="mt-4 font-display text-xl font-black">Launching Patang...</p>
        </div>
      }
    >
      <PlayPageInner />
    </Suspense>
  );
}
