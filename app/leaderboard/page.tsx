"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Database, RefreshCw, Trophy } from "lucide-react";
import { getAvatarById } from "@/lib/kites";
import { fetchLeaderboard } from "@/services/matchService";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/ui/Footer";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { Navbar } from "@/components/ui/Navbar";
import type { LeaderboardEntry } from "@/types/multiplayer";

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [configured, setConfigured] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetchLeaderboard();
    setConfigured(res.configured);
    setEntries(res.entries);
    setMessage(res.message ?? null);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-brand via-navy-deep to-navy-deep text-white">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-marigold-brand">
              Server-Validated Rankings
            </p>
            <h1 className="mt-1 flex items-center gap-2.5 font-display text-3xl font-black sm:text-4xl">
              <Trophy className="h-8 w-8 text-marigold-brand" /> Global Leaderboard
            </h1>
          </div>
          <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>

        <GlassPanel className="overflow-hidden p-5 sm:p-6">
          {loading ? (
            <div className="py-16 text-center text-sky-pale/80">Loading rankings...</div>
          ) : !configured ? (
            <div className="py-14 text-center">
              <Database className="mx-auto mb-3 h-10 w-10 text-sky-bright" />
              <h2 className="font-display text-xl font-black">Supabase Not Connected Yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-sky-pale/80">
                {message ??
                  "Add your Supabase environment variables in .env.local and run the migration SQL to enable persistent, validated global leaderboards."}
              </p>
              <div className="mt-6">
                <Link href="/play?mode=free-flight">
                  <Button>Practice in Free Flight</Button>
                </Link>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-14 text-center">
              <Trophy className="mx-auto mb-3 h-10 w-10 text-marigold-brand/60" />
              <h2 className="font-display text-xl font-black">No Ranked Matches Yet</h2>
              <p className="mt-2 text-sm text-sky-pale/80">
                Host a private battle and claim the very first #1 spot above Ahmedabad!
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-sky-pale/75">
                  <tr>
                    <th className="py-3 pr-4">Rank</th>
                    <th className="py-3 pr-4">Flyer</th>
                    <th className="py-3 pr-4">Score</th>
                    <th className="py-3 pr-4">Wins</th>
                    <th className="py-3 pr-4">Cuts</th>
                    <th className="py-3">Win %</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((row) => {
                    const av = getAvatarById(row.avatarId);
                    return (
                      <tr key={row.playerId} className="border-b border-white/5 hover:bg-white/5">
                        <td className="py-3 pr-4 font-display text-lg font-black text-marigold-brand">
                          #{row.rank}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${av.bg} text-sm`}
                            >
                              {av.emoji}
                            </span>
                            <span className="font-bold">{row.username}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-extrabold tabular-nums">{row.totalScore}</td>
                        <td className="py-3 pr-4 tabular-nums">{row.totalWins}</td>
                        <td className="py-3 pr-4 tabular-nums">{row.totalCuts}</td>
                        <td className="py-3 tabular-nums text-sky-pale">{row.winPercentage}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </GlassPanel>
      </main>

      <Footer />
    </div>
  );
}
