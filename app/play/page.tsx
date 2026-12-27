import { Suspense } from "react";
import { GameViewport } from "@/components/game/GameViewport";
import type { GameMode } from "@/types/game";

const VALID_MODES: GameMode[] = ["free-flight", "private", "quick", "1v1", "tournament"];

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; room?: string }>;
}) {
  const params = await searchParams;
  const rawMode = params.mode ?? "free-flight";
  const mode: GameMode = VALID_MODES.includes(rawMode as GameMode)
    ? (rawMode as GameMode)
    : "free-flight";
  const roomCode = params.room ? params.room.toUpperCase().slice(0, 6) : undefined;

  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-navy-deep text-white font-display text-xl font-bold">
          Launching Patang...
        </div>
      }
    >
      <GameViewport mode={mode} roomCode={roomCode} />
    </Suspense>
  );
}
