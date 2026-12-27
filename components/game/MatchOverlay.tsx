"use client";

import Link from "next/link";
import { Home, Play, RotateCcw, Trophy } from "lucide-react";
import { useGameStore } from "@/store/useGameStore";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface MatchOverlayProps {
  onResume: () => void;
  onRelaunch: () => void;
  onExit: () => void;
}

export function MatchOverlay({ onResume, onRelaunch, onExit }: MatchOverlayProps) {
  const { mode, phase, score, cuts, winnerName, standings } = useGameStore();

  if (phase !== "paused" && phase !== "finished" && phase !== "eliminated") {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-deep/65 p-4 backdrop-blur-md">
      <GlassPanel className="w-full max-w-md p-6 text-center">
        {phase === "paused" && (
          <>
            <h2 className="font-display text-3xl font-black text-white">Paused</h2>
            <p className="mt-1 text-sm text-sky-pale/80">
              {mode === "free-flight"
                ? "Catch your breath above Ahmedabad."
                : "The match keeps running live for other players."}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Button onClick={onResume} size="lg" className="w-full">
                <Play className="h-4 w-4" /> Resume Flying
              </Button>
              {mode === "free-flight" && (
                <Button onClick={onRelaunch} variant="secondary" className="w-full">
                  <RotateCcw className="h-4 w-4" /> Relaunch Kite
                </Button>
              )}
              <Button onClick={onExit} variant="ghost" className="w-full">
                <Home className="h-4 w-4" /> Back to Home
              </Button>
            </div>
          </>
        )}

        {phase === "eliminated" && (
          <>
            <div className="mx-auto mb-3 inline-flex rounded-full bg-crimson-cut/25 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-rose-200">
              KAI PO CHE!
            </div>
            <h2 className="font-display text-3xl font-black text-white">Your String Was Cut!</h2>
            <p className="mt-2 text-sm text-sky-pale/80">
              Score: <strong className="text-marigold-brand">{score}</strong> • Cuts:{" "}
              <strong>{cuts}</strong>
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              {mode === "free-flight" && (
                <Button onClick={onRelaunch} size="lg" className="w-full">
                  <RotateCcw className="h-4 w-4" /> Launch New Patang
                </Button>
              )}
              <Button onClick={onExit} variant="secondary" className="w-full">
                <Home className="h-4 w-4" /> Return to Lobby / Home
              </Button>
            </div>
          </>
        )}

        {phase === "finished" && (
          <>
            <Trophy className="mx-auto mb-2 h-12 w-12 text-marigold-brand" />
            <h2 className="font-display text-3xl font-black text-white">
              {winnerName ? `${winnerName} Wins!` : "Match Complete!"}
            </h2>
            <p className="mt-1 text-sm text-sky-pale/80">
              Your Score: <strong className="text-marigold-brand">{score}</strong> • Cuts:{" "}
              <strong>{cuts}</strong>
            </p>

            {standings.length > 0 && (
              <div className="mt-5 max-h-48 space-y-1.5 overflow-y-auto text-left">
                {standings.map((s) => (
                  <div
                    key={s.playerId}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                      s.isSelf ? "border border-marigold-brand/50 bg-saffron-brand/20" : "bg-white/10"
                    }`}
                  >
                    <span className="font-bold">
                      #{s.placement} {s.nickname}
                    </span>
                    <span className="text-xs font-semibold text-marigold-brand">
                      {s.score} pts • {s.cuts} cuts
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              <Button onClick={onRelaunch} size="lg" className="w-full">
                <RotateCcw className="h-4 w-4" /> Fly Again
              </Button>
              <Link href="/leaderboard" className="w-full">
                <Button variant="secondary" className="w-full">
                  <Trophy className="h-4 w-4" /> View Leaderboard
                </Button>
              </Link>
              <Button onClick={onExit} variant="ghost" className="w-full">
                <Home className="h-4 w-4" /> Home
              </Button>
            </div>
          </>
        )}
      </GlassPanel>
    </div>
  );
}
