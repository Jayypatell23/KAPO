"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Check, Flame, Play, Trophy } from "lucide-react";
import {
  KITE_COLOR_SWATCHES,
  KITE_DESIGN_LIST,
  KITE_PATTERN_OPTIONS,
  PLAYER_AVATARS,
} from "@/lib/kites";
import { nicknameSchema } from "@/lib/validation";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/ui/Footer";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { KitePreview } from "@/components/ui/KitePreview";
import { Navbar } from "@/components/ui/Navbar";

export default function ProfilePage() {
  const {
    profile,
    setNickname,
    setAvatar,
    setKiteDesign,
    setKiteColors,
    setKitePattern,
  } = usePlayerStore();

  const [nameDraft, setNameDraft] = useState(profile.nickname);
  const [nameStatus, setNameStatus] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = nicknameSchema.safeParse(nameDraft);
    if (!parsed.success) {
      setNameStatus(parsed.error.issues[0]?.message ?? "Invalid nickname.");
      return;
    }
    setNickname(parsed.data);
    setNameStatus(null);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const winPct =
    profile.stats.matches > 0
      ? Math.round((profile.stats.wins / profile.stats.matches) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-brand via-navy-deep to-navy-deep text-white">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-marigold-brand">
              Guest Identity &amp; Workshop
            </p>
            <h1 className="mt-1 font-display text-3xl font-black sm:text-4xl">
              Your Flyer Profile
            </h1>
          </div>
          <Link href="/play?mode=free-flight">
            <Button>
              <Play className="h-4 w-4 fill-current" /> Launch This Patang
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          {/* Left: Identity & Stats */}
          <div className="space-y-5">
            <GlassPanel className="p-6">
              <h2 className="font-display text-lg font-black">Identity</h2>
              <form onSubmit={handleSaveName} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                    Nickname
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder={profile.nickname || "Enter nickname"}
                      maxLength={18}
                      className="flex-1 rounded-xl border border-white/20 bg-navy-deep/70 px-3.5 py-2.5 text-sm font-semibold text-white"
                    />
                    <Button type="submit" size="sm">
                      {savedToast ? <Check className="h-4 w-4" /> : "Save"}
                    </Button>
                  </div>
                  {nameStatus && <p className="mt-1 text-xs text-rose-300">{nameStatus}</p>}
                </div>
              </form>

              <div className="mt-5">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                  Avatar
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PLAYER_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      className={`flex flex-col items-center rounded-xl border py-2 text-lg transition ${
                        profile.avatarId === av.id
                          ? `border-marigold-brand bg-gradient-to-br ${av.bg} shadow`
                          : "border-white/15 bg-white/5 hover:bg-white/15"
                      }`}
                    >
                      <span>{av.emoji}</span>
                      <span className="mt-0.5 text-[10px] font-bold">{av.label.split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </GlassPanel>

            <GlassPanel className="p-6">
              <h2 className="font-display text-lg font-black">Stats (Local Device)</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { icon: Trophy, label: "Total Score", value: profile.stats.score },
                  { icon: Flame, label: "Total Cuts", value: profile.stats.cuts },
                  { icon: Award, label: "Wins", value: `${profile.stats.wins} (${winPct}%)` },
                  { icon: Play, label: "Matches", value: profile.stats.matches },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl bg-white/5 p-3.5">
                    <s.icon className="h-4 w-4 text-marigold-brand" />
                    <div className="mt-2 font-display text-2xl font-black tabular-nums">
                      {s.value}
                    </div>
                    <div className="text-[11px] font-semibold text-sky-pale/75">{s.label}</div>
                  </div>
                ))}
              </div>
            </GlassPanel>
          </div>

          {/* Right: Patang Customizer */}
          <GlassPanel className="p-6">
            <h2 className="font-display text-xl font-black">Patang Customizer</h2>

            <div className="my-5 flex flex-col items-center rounded-2xl border border-white/10 bg-gradient-to-b from-sky-brand/30 via-sky-bright/15 to-navy-deep/70 py-6">
              <div className="animate-float">
                <KitePreview
                  designId={profile.selectedKite}
                  colors={profile.kiteColors}
                  pattern={profile.kitePattern}
                  className="h-44 w-36 drop-shadow-2xl"
                />
              </div>
              <p className="mt-2 font-display text-lg font-black">
                {KITE_DESIGN_LIST.find((d) => d.id === profile.selectedKite)?.name}
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                  Design
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {KITE_DESIGN_LIST.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setKiteDesign(d.id, false)}
                      className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                        profile.selectedKite === d.id
                          ? "border-marigold-brand bg-saffron-brand/25 text-white"
                          : "border-white/15 bg-white/5 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      {d.name.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                  Paper Pattern
                </label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {KITE_PATTERN_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setKitePattern(p.id)}
                      className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        profile.kitePattern === p.id
                          ? "border-sky-bright bg-sky-brand/25 text-white"
                          : "border-white/15 bg-white/5 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                  Color Palette
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {KITE_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.name}
                      type="button"
                      onClick={() => setKiteColors(sw.colors)}
                      className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold hover:border-marigold-brand/60"
                    >
                      <span className="flex -space-x-1">
                        <span
                          className="h-4 w-4 rounded-full border border-white/50"
                          style={{ backgroundColor: sw.colors.primary }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-white/50"
                          style={{ backgroundColor: sw.colors.secondary }}
                        />
                      </span>
                      <span className="truncate">{sw.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </GlassPanel>
        </div>

        {/* Recent match history */}
        <GlassPanel className="mt-6 p-6">
          <h2 className="font-display text-lg font-black">Recent Matches</h2>
          {profile.history.length === 0 ? (
            <p className="mt-3 text-sm text-sky-pale/70">
              No completed matches yet. Jump into a room to start recording your results!
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-sky-pale/70">
                  <tr>
                    <th className="py-2 pr-4">Mode</th>
                    <th className="py-2 pr-4">Place</th>
                    <th className="py-2 pr-4">Cuts</th>
                    <th className="py-2 pr-4">Score</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.history.map((m) => (
                    <tr key={m.id} className="border-b border-white/5">
                      <td className="py-2.5 pr-4 font-semibold capitalize">{m.mode}</td>
                      <td className="py-2.5 pr-4">
                        #{m.placement}/{m.totalPlayers}
                      </td>
                      <td className="py-2.5 pr-4">{m.cuts}</td>
                      <td className="py-2.5 pr-4 font-bold text-marigold-brand">{m.score}</td>
                      <td className="py-2.5 text-xs text-white/60">
                        {new Date(m.playedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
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
