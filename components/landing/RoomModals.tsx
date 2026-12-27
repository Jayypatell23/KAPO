"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Plus, Users, X } from "lucide-react";
import { KITE_DESIGN_LIST, PLAYER_AVATARS } from "@/lib/kites";
import { nicknameSchema, normalizeRoomCode, roomCodeSchema } from "@/lib/validation";
import { createRoom, joinRoom } from "@/services/roomService";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { KitePreview } from "@/components/ui/KitePreview";

export type RoomModalKind = "create" | "join" | "guest" | null;

interface RoomModalsProps {
  kind: RoomModalKind;
  onClose: () => void;
}

export function RoomModals({ kind, onClose }: RoomModalsProps) {
  const router = useRouter();
  const { profile, setNickname, setAvatar, setKiteDesign } = usePlayerStore();

  const [nameInput, setNameInput] = useState(profile.nickname);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [windStrength, setWindStrength] = useState<"calm" | "breezy" | "gusty">("breezy");
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!kind) return null;

  const validateAndSaveNickname = (): string | null => {
    const parsed = nicknameSchema.safeParse(nameInput);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid nickname.");
      return null;
    }
    setNickname(parsed.data);
    return parsed.data;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validName = validateAndSaveNickname();
    if (!validName) return;

    if (kind === "guest") {
      onClose();
      router.push("/play?mode=free-flight");
      return;
    }

    const playerPayload = {
      playerId: profile.id,
      nickname: validName,
      avatarId: profile.avatarId,
      selectedKite: profile.selectedKite,
      kiteColors: profile.kiteColors,
      kitePattern: profile.kitePattern,
    };

    if (kind === "create") {
      setLoading(true);
      const res = await createRoom(playerPayload, {
        mode: "private",
        maxPlayers,
        windStrength,
        durationSeconds: 300,
        countdownSeconds: 10,
      });
      setLoading(false);
      if (!res.ok || !res.data) {
        setError(res.error ?? "Failed to create room.");
        return;
      }
      onClose();
      router.push(`/lobby/${res.data.roomCode}`);
      return;
    }

    if (kind === "join") {
      const codeParsed = roomCodeSchema.safeParse(roomCodeInput);
      if (!codeParsed.success) {
        setError(codeParsed.error.issues[0]?.message ?? "Enter a 6-character room code.");
        return;
      }
      setLoading(true);
      const res = await joinRoom(codeParsed.data, playerPayload);
      setLoading(false);
      if (!res.ok) {
        setError(res.error ?? "Could not join room.");
        return;
      }
      onClose();
      router.push(`/lobby/${codeParsed.data}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/75 p-4 backdrop-blur-md">
      <GlassPanel className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-2xl font-black text-white">
          {kind === "create"
            ? "Create Private Room"
            : kind === "join"
            ? "Join Room"
            : "Fly as Guest"}
        </h2>
        <p className="mt-1 text-sm text-sky-pale/80">
          {kind === "create"
            ? "Invite up to 7 friends with a 6-character code or link."
            : kind === "join"
            ? "Enter the 6-character room code shared by your host."
            : "Pick your nickname, avatar, and patang to launch instantly."}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {kind === "join" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-pale">
                Room Code
              </label>
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="ABC123"
                maxLength={6}
                className="w-full rounded-xl border border-white/20 bg-navy-deep/70 px-4 py-3 text-center font-mono text-2xl font-black tracking-[0.35em] text-marigold-brand placeholder:text-white/25 focus:border-marigold-brand focus:outline-none"
                required
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-pale">
              Your Nickname
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g. AmdavadiAce"
              maxLength={18}
              className="w-full rounded-xl border border-white/20 bg-navy-deep/70 px-4 py-2.5 text-sm font-semibold text-white placeholder:text-white/35 focus:border-marigold-brand focus:outline-none"
              required
            />
          </div>

          {/* Avatar selection */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-pale">
              Avatar
            </label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {PLAYER_AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatar(av.id)}
                  className={`flex h-10 w-full items-center justify-center rounded-xl border text-lg transition ${
                    profile.avatarId === av.id
                      ? `border-marigold-brand bg-gradient-to-br ${av.bg} scale-105 shadow`
                      : "border-white/15 bg-white/10 hover:bg-white/20"
                  }`}
                  title={av.label}
                >
                  {av.emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Kite design quick picker */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-pale">
              Choose Patang
            </label>
            <div className="grid grid-cols-5 gap-2">
              {KITE_DESIGN_LIST.map((d) => {
                const selected = profile.selectedKite === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setKiteDesign(d.id, true)}
                    className={`flex flex-col items-center rounded-xl border p-1.5 transition ${
                      selected
                        ? "border-marigold-brand bg-saffron-brand/20"
                        : "border-white/15 bg-white/5 hover:bg-white/15"
                    }`}
                  >
                    <KitePreview
                      designId={d.id}
                      colors={d.defaultColors}
                      pattern={d.defaultPattern}
                      className="h-12 w-10"
                    />
                    <span className="mt-1 line-clamp-1 text-[10px] font-bold">
                      {d.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {kind === "create" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-sky-pale">
                  Max Players
                </label>
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/20 bg-navy-deep px-3 py-2 text-sm font-semibold text-white"
                >
                  <option value={2}>2 (1v1 Duel)</option>
                  <option value={4}>4 Players</option>
                  <option value={6}>6 Players</option>
                  <option value={8}>8 Players (Full Sky)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-sky-pale">
                  Wind Strength
                </label>
                <select
                  value={windStrength}
                  onChange={(e) =>
                    setWindStrength(e.target.value as "calm" | "breezy" | "gusty")
                  }
                  className="w-full rounded-xl border border-white/20 bg-navy-deep px-3 py-2 text-sm font-semibold text-white"
                >
                  <option value="calm">Calm Morning</option>
                  <option value="breezy">Breezy Uttarayan</option>
                  <option value="gusty">Gusty Rooftops</option>
                </select>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-crimson-cut/60 bg-crimson-cut/20 px-3.5 py-2.5 text-xs font-semibold text-rose-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {kind === "create" ? (
              <>
                <Plus className="h-4 w-4" />
                {loading ? "Creating Room..." : "Create Room & Open Lobby"}
              </>
            ) : kind === "join" ? (
              <>
                <Users className="h-4 w-4" />
                {loading ? "Joining..." : "Join Lobby"}
              </>
            ) : (
              <>
                Launch Free Flight <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </GlassPanel>
    </div>
  );
}
