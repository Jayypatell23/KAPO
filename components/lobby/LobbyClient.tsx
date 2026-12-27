"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  ShieldAlert,
  UserMinus,
  Wifi,
  WifiOff,
  Wind,
} from "lucide-react";
import { getAvatarById, KITE_DESIGN_LIST } from "@/lib/kites";
import { isSupabaseConfigured } from "@/lib/env";
import {
  fetchRoom,
  joinRoom,
  leaveRoom,
  updateRoomAction,
} from "@/services/roomService";
import { KapoRealtimeRoom } from "@/services/realtimeService";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { KitePreview } from "@/components/ui/KitePreview";
import { Navbar } from "@/components/ui/Navbar";
import type { ConnectionStatus, GameRoom, RoomPlayer } from "@/types/multiplayer";

export function LobbyClient({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const { profile, hydrated, setKiteDesign, setNickname } = usePlayerStore();

  const [room, setRoom] = useState<GameRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connStatus, setConnStatus] = useState<ConnectionStatus>("idle");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [nicknamePrompt, setNicknamePrompt] = useState("");
  const [needsJoin, setNeedsJoin] = useState(false);

  const realtimeRef = useRef<KapoRealtimeRoom | null>(null);
  const roomRef = useRef<GameRoom | null>(null);
  roomRef.current = room;
  const code = roomCode.toUpperCase();

  const loadRoomState = useCallback(async () => {
    const res = await fetchRoom(code);
    if (!res.ok || !res.data) {
      setError(res.error ?? "Room could not be found or has expired.");
      setLoading(false);
      return null;
    }
    setRoom(res.data);
    setLoading(false);
    return res.data;
  }, [code]);

  useEffect(() => {
    if (!hydrated) return;
    if (!isSupabaseConfigured()) {
      setError(
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env.local to enable live 8-player lobbies."
      );
      setLoading(false);
      return;
    }

    (async () => {
      const loaded = await loadRoomState();
      if (!loaded) return;

      const alreadyIn = loaded.players.some((p) => p.playerId === profile.id);
      if (!alreadyIn) {
        if (!profile.nickname || profile.nickname.trim().length < 2) {
          setNeedsJoin(true);
          return;
        }
        const joinRes = await joinRoom(code, {
          playerId: profile.id,
          nickname: profile.nickname,
          avatarId: profile.avatarId,
          selectedKite: profile.selectedKite,
          kiteColors: profile.kiteColors,
          kitePattern: profile.kitePattern,
        });
        if (joinRes.ok && joinRes.data) {
          setRoom(joinRes.data);
        } else {
          setError(joinRes.error ?? "Could not join room.");
          return;
        }
      }
    })();
  }, [hydrated, code, profile, loadRoomState]);

  // Real-time presence sync + match-start redirect
  const roomId = room?.id;
  useEffect(() => {
    const activeRoom = roomRef.current;
    if (!roomId || !activeRoom || !isSupabaseConfigured()) return;

    const rt = new KapoRealtimeRoom(code, {
      onStatus: setConnStatus,
      onPresence: (onlinePlayers) => {
        const onlineIds = new Set(onlinePlayers.map((p) => p.playerId));
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                players: prev.players.map((p) => ({
                  ...p,
                  isOnline: onlineIds.has(p.playerId) || p.playerId === profile.id,
                })),
              }
            : prev
        );
      },
      onMatchLifecycle: (payload) => {
        if (payload.phase === "countdown" || payload.phase === "started") {
          router.push(`/play?mode=private&room=${code}`);
        }
      },
      onHostNotification: () => {
        void loadRoomState();
      },
    });

    realtimeRef.current = rt;
    const me = activeRoom.players.find((p) => p.playerId === profile.id);

    void rt.connect({
      playerId: profile.id,
      nickname: profile.nickname || "Guest Flyer",
      avatarId: profile.avatarId,
      selectedKite: profile.selectedKite,
      kiteColors: profile.kiteColors,
      kitePattern: profile.kitePattern,
      isReady: me?.isReady ?? false,
      isHost: activeRoom.hostId === profile.id,
      anchorIndex: me?.anchorIndex ?? 0,
      joinedAt: Date.now(),
      platform: window.matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop",
    });

    const poll = setInterval(() => {
      void loadRoomState();
    }, 6000);

    return () => {
      clearInterval(poll);
      void rt.disconnect();
      realtimeRef.current = null;
    };
  }, [
    roomId,
    code,
    profile.id,
    profile.nickname,
    profile.avatarId,
    profile.selectedKite,
    profile.kiteColors,
    profile.kitePattern,
    loadRoomState,
    router,
  ]);

  const handleConfirmInviteJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nicknamePrompt.trim();
    if (clean.length < 2) return;
    setNickname(clean);
    const res = await joinRoom(code, {
      playerId: profile.id,
      nickname: clean,
      avatarId: profile.avatarId,
      selectedKite: profile.selectedKite,
      kiteColors: profile.kiteColors,
      kitePattern: profile.kitePattern,
    });
    if (res.ok && res.data) {
      setRoom(res.data);
      setNeedsJoin(false);
    } else {
      setError(res.error ?? "Could not join room.");
    }
  };

  const me: RoomPlayer | undefined = room?.players.find((p) => p.playerId === profile.id);
  const isHost = Boolean(room && room.hostId === profile.id);
  const inviteUrl =
    typeof window !== "undefined" ? `${window.location.origin}/lobby/${code}` : `/lobby/${code}`;

  const copyText = async (text: string, which: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // Clipboard blocked in insecure contexts
    }
  };

  const handleToggleReady = async () => {
    if (!room || !me) return;
    const res = await updateRoomAction(code, {
      action: "ready",
      playerId: profile.id,
      isReady: !me.isReady,
    });
    if (res.ok && res.data) {
      setRoom(res.data);
      realtimeRef.current?.broadcastNotice("Lobby Updated");
    }
  };

  const handleKiteSwitch = async (designId: typeof profile.selectedKite) => {
    setKiteDesign(designId, true);
    const updated = usePlayerStore.getState().profile;
    const res = await updateRoomAction(code, {
      action: "kite",
      playerId: profile.id,
      selectedKite: updated.selectedKite,
      kiteColors: updated.kiteColors,
      kitePattern: updated.kitePattern,
    });
    if (res.ok && res.data) {
      setRoom(res.data);
      realtimeRef.current?.broadcastNotice("Kite Changed");
    }
  };

  const handleKick = async (targetId: string) => {
    const res = await updateRoomAction(code, {
      action: "kick",
      playerId: profile.id,
      targetPlayerId: targetId,
    });
    if (res.ok && res.data) {
      setRoom(res.data);
      realtimeRef.current?.broadcastNotice("Roster Updated");
    }
  };

  const handleStartMatch = async () => {
    if (!room || !isHost) return;
    await updateRoomAction(code, {
      action: "status",
      playerId: profile.id,
      status: "playing",
    });
    realtimeRef.current?.broadcastMatchLifecycle({
      matchId: `match-${Date.now()}`,
      roomCode: code,
      phase: "countdown",
      durationSeconds: room.settings.durationSeconds,
      windSeed: Math.floor(Math.random() * 10000),
    });
    router.push(`/play?mode=private&room=${code}`);
  };

  const handleLeave = async () => {
    await leaveRoom(code, profile.id);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-brand via-navy-deep to-navy-deep text-white">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {loading ? (
          <GlassPanel className="p-12 text-center">
            <p className="font-display text-xl font-bold">Connecting to Room {code}...</p>
          </GlassPanel>
        ) : error ? (
          <GlassPanel className="mx-auto max-w-xl p-8 text-center">
            <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-marigold-brand" />
            <h1 className="font-display text-2xl font-black">Lobby Unavailable</h1>
            <p className="mt-2 text-sm text-sky-pale/85">{error}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => router.push("/play?mode=free-flight")}>
                Play Free Flight Instead
              </Button>
              <Button variant="secondary" onClick={() => router.push("/")}>
                Back Home
              </Button>
            </div>
          </GlassPanel>
        ) : needsJoin ? (
          <GlassPanel className="mx-auto max-w-md p-6">
            <h1 className="font-display text-2xl font-black">Join Room {code}</h1>
            <p className="mt-1 text-sm text-sky-pale/80">Choose a nickname to step onto the terrace.</p>
            <form onSubmit={handleConfirmInviteJoin} className="mt-4 space-y-4">
              <input
                type="text"
                value={nicknamePrompt}
                onChange={(e) => setNicknamePrompt(e.target.value)}
                placeholder="Your nickname"
                maxLength={18}
                className="w-full rounded-xl border border-white/20 bg-navy-deep/70 px-4 py-3 text-sm font-semibold text-white"
                required
              />
              <Button type="submit" className="w-full" size="lg">
                Enter Lobby
              </Button>
            </form>
          </GlassPanel>
        ) : room ? (
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            {/* Left: Roster */}
            <div className="space-y-4">
              <GlassPanel className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-marigold-brand">
                      <span>Private Room Lobby</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
                          connStatus === "connected"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-200"
                        }`}
                      >
                        {connStatus === "connected" ? (
                          <Wifi className="h-3 w-3" />
                        ) : (
                          <WifiOff className="h-3 w-3" />
                        )}
                        {connStatus}
                      </span>
                    </div>
                    <h1 className="mt-1 font-mono text-3xl font-black tracking-[0.2em] sm:text-4xl">
                      {code}
                    </h1>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => copyText(code, "code")}>
                      {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copiedCode ? "Copied" : "Copy Code"}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => copyText(inviteUrl, "link")}
                    >
                      {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                      {copiedLink ? "Link Copied" : "Copy Invite URL"}
                    </Button>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-pale/75">
                  <span>
                    Players ({room.players.length}/{room.maxPlayers})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="h-3.5 w-3.5 text-sky-bright" />
                    {room.settings.windStrength} wind • {Math.round(room.settings.durationSeconds / 60)} min
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {room.players.map((p) => {
                    const av = getAvatarById(p.avatarId);
                    return (
                      <div
                        key={p.playerId}
                        className={`flex items-center justify-between rounded-2xl border p-3 ${
                          p.playerId === profile.id
                            ? "border-marigold-brand/60 bg-saffron-brand/15"
                            : "border-white/10 bg-white/5"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${av.bg} text-lg`}
                          >
                            {av.emoji}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-extrabold">{p.nickname}</span>
                              {p.isHost && <Crown className="h-3.5 w-3.5 text-marigold-brand" />}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] font-semibold">
                              <span
                                className={
                                  p.isReady ? "text-emerald-300" : "text-white/50"
                                }
                              >
                                {p.isReady ? "Ready" : "Waiting"}
                              </span>
                              <span className="text-white/30">•</span>
                              <span className="capitalize text-sky-pale/80">{p.selectedKite}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <KitePreview
                            designId={p.selectedKite}
                            colors={p.kiteColors}
                            pattern={p.kitePattern}
                            className="h-10 w-8"
                          />
                          {isHost && p.playerId !== profile.id && (
                            <button
                              type="button"
                              onClick={() => handleKick(p.playerId)}
                              className="rounded-lg bg-white/10 p-1.5 text-rose-300 hover:bg-crimson-cut/40"
                              title="Remove player"
                            >
                              <UserMinus className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassPanel>
            </div>

            {/* Right: Kite Selection & Host Controls */}
            <div className="space-y-4">
              <GlassPanel className="p-5">
                <h2 className="font-display text-lg font-black">Your Patang</h2>
                <div className="my-3 flex justify-center">
                  <KitePreview
                    designId={profile.selectedKite}
                    colors={profile.kiteColors}
                    pattern={profile.kitePattern}
                    className="h-28 w-24"
                  />
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {KITE_DESIGN_LIST.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleKiteSwitch(d.id)}
                      className={`rounded-xl border p-1 text-[10px] font-bold transition ${
                        profile.selectedKite === d.id
                          ? "border-marigold-brand bg-saffron-brand/25 text-white"
                          : "border-white/15 bg-white/5 text-white/70 hover:bg-white/15"
                      }`}
                    >
                      {d.name.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </GlassPanel>

              <GlassPanel className="space-y-3 p-5">
                <Button
                  variant={me?.isReady ? "secondary" : "primary"}
                  className="w-full"
                  onClick={handleToggleReady}
                >
                  {me?.isReady ? "Cancel Ready" : "Ready to Fly!"}
                </Button>

                {isHost && (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleStartMatch}
                    disabled={room.players.length < 1}
                  >
                    <Play className="h-4 w-4 fill-current" /> Start Match ({room.players.length})
                  </Button>
                )}

                <Button variant="ghost" className="w-full text-rose-200" onClick={handleLeave}>
                  <LogOut className="h-4 w-4" /> Leave Room
                </Button>
              </GlassPanel>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
