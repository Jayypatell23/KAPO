"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_ROOM_SETTINGS, SCORING } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { soundEngine } from "@/game/audio/soundEngine";
import { useKeyboardInput } from "@/game/controls/useKeyboardInput";
import { GameHUD } from "./GameHUD";
import { MatchOverlay } from "./MatchOverlay";
import { MobileControls } from "@/components/mobile/MobileControls";
import { RotatePrompt } from "@/components/mobile/RotatePrompt";
import {
  KapoRealtimeRoom,
  pushSnapshotToBuffer,
} from "@/services/realtimeService";
import { submitMatchResults } from "@/services/matchService";
import { fetchRoom, leaveRoom } from "@/services/roomService";
import { useGameStore } from "@/store/useGameStore";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { GameMode, KiteInputState } from "@/types/game";
import type {
  CutEventPayload,
  GameRoom,
  PresencePlayerState,
  RemoteKiteInterpolation,
} from "@/types/multiplayer";

const GameCanvas = dynamic(
  () => import("./GameCanvas").then((m) => m.GameCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-gradient-to-b from-sky-brand via-sky-bright to-marigold-warm/60 text-navy-deep">
        <div className="h-14 w-14 animate-bounce rounded-2xl bg-gradient-to-br from-saffron-brand to-marigold-brand shadow-saffron" />
        <p className="mt-4 font-display text-xl font-black">Preparing Ahmedabad Sky...</p>
      </div>
    ),
  }
);

interface GameViewportProps {
  mode: GameMode;
  roomCode?: string;
}

export function GameViewport({ mode, roomCode }: GameViewportProps) {
  const router = useRouter();
  const profile = usePlayerStore((s) => s.profile);
  const settings = usePlayerStore((s) => s.settings);
  const updateSettings = usePlayerStore((s) => s.updateSettings);
  const recordMatch = usePlayerStore((s) => s.recordMatch);

  const { phase, setHudMetrics, resetMatchHud, pushNotification } = useGameStore();

  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [allowPortrait, setAllowPortrait] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);
  const [roomInfo, setRoomInfo] = useState<GameRoom | null>(null);
  const [anchorIndex, setAnchorIndex] = useState(0);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [windSeed, setWindSeed] = useState(1);

  const realtimeRef = useRef<KapoRealtimeRoom | null>(null);
  const remoteKitesRef = useRef<Map<string, RemoteKiteInterpolation>>(new Map());
  const recordedEventsRef = useRef<CutEventPayload[]>([]);
  const presenceMapRef = useRef<Map<string, PresencePlayerState>>(new Map());
  const matchStartRef = useRef<number>(Date.now());
  const survivedSecondsRef = useRef<Map<string, number>>(new Map());

  // Touch input state kept in refs for zero-lag 60 FPS reads
  const touchInputRef = useRef<KiteInputState>({
    moveX: 0,
    moveY: 0,
    pull: false,
    release: false,
  });

  const handleReset = useCallback(() => {
    setResetCounter((c) => c + 1);
  }, []);

  const handleTogglePause = useCallback(() => {
    const current = useGameStore.getState().phase;
    if (current === "playing") {
      setHudMetrics({ phase: "paused" });
    } else if (current === "paused") {
      setHudMetrics({ phase: "playing" });
    }
  }, [setHudMetrics]);

  const handleToggleFreeCam = useCallback(() => {
    const current = useGameStore.getState().freeCamera;
    setHudMetrics({ freeCamera: !current });
  }, [setHudMetrics]);

  const handleToggleMute = useCallback(() => {
    updateSettings({ muted: !settings.muted });
  }, [settings.muted, updateSettings]);

  const { sampleInput: sampleKeyboard } = useKeyboardInput(phase === "playing", {
    onReset: handleReset,
    onTogglePause: handleTogglePause,
    onToggleFreeCam: handleToggleFreeCam,
  });

  // Combined input sampler: touch + keyboard work independently and seamlessly
  const inputSamplerRef = useRef<() => KiteInputState>(() => ({
    moveX: 0,
    moveY: 0,
    pull: false,
    release: false,
  }));

  useEffect(() => {
    inputSamplerRef.current = () => {
      const kb = sampleKeyboard();
      const touch = touchInputRef.current;
      return {
        moveX: Math.abs(touch.moveX) > 0.05 ? touch.moveX : kb.moveX,
        moveY: Math.abs(touch.moveY) > 0.05 ? touch.moveY : kb.moveY,
        pull: kb.pull || touch.pull,
        release: kb.release || touch.release,
      };
    };
  });

  // Detect mobile viewport & portrait orientation (never assume orientation lock succeeds)
  useEffect(() => {
    const checkViewport = () => {
      const touchDevice =
        window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900;
      setIsMobile(touchDevice);
      setIsPortrait(touchDevice && window.innerHeight > window.innerWidth);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    window.addEventListener("orientationchange", checkViewport);

    // Best-effort landscape lock only on supported fullscreen mobile browsers
    const orientation = screen?.orientation as { lock?: (o: string) => Promise<void> } | undefined;
    if (orientation?.lock && window.matchMedia("(pointer: coarse)").matches) {
      orientation.lock("landscape").catch(() => {
        // Unsupported on iOS Safari or outside fullscreen — graceful fallback
      });
    }

    return () => {
      window.removeEventListener("resize", checkViewport);
      window.removeEventListener("orientationchange", checkViewport);
    };
  }, []);

  // Initialize match HUD and ambient audio
  useEffect(() => {
    resetMatchHud(mode, roomCode ?? null);
    matchStartRef.current = Date.now();
    soundEngine.startFestiveLoop();

    const unlockOnce = () => {
      soundEngine.unlock();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce, { passive: true });

    return () => {
      soundEngine.stopFestiveLoop();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
  }, [mode, roomCode, resetMatchHud]);

  // Connect real Supabase Realtime room for multiplayer matches
  const isHost = !roomInfo || roomInfo.hostId === profile.id;

  useEffect(() => {
    if (mode === "free-flight" || !roomCode || !isSupabaseConfigured()) {
      return;
    }

    let active = true;
    const room = new KapoRealtimeRoom(roomCode, {
      onStatus: (status) => {
        if (!active) return;
        setHudMetrics({ connectionStatus: status });
      },
      onPresence: (players) => {
        if (!active) return;
        const map = new Map<string, PresencePlayerState>();
        players.forEach((p) => map.set(p.playerId, p));
        presenceMapRef.current = map;

        const selfPresence = map.get(profile.id);
        if (selfPresence) {
          setAnchorIndex(selfPresence.anchorIndex);
        }
      },
      onSnapshot: (snapshot) => {
        if (!active || snapshot.playerId === profile.id) return;
        const meta = presenceMapRef.current.get(snapshot.playerId);
        pushSnapshotToBuffer(remoteKitesRef.current, snapshot, meta
          ? {
              nickname: meta.nickname,
              selectedKite: meta.selectedKite,
              kiteColors: meta.kiteColors,
              kitePattern: meta.kitePattern,
            }
          : undefined);
      },
      onCutEvent: (ev) => {
        if (!active) return;
        if (!recordedEventsRef.current.some((e) => e.eventId === ev.eventId)) {
          recordedEventsRef.current.push(ev);
          const elapsed = Math.round((Date.now() - matchStartRef.current) / 1000);
          survivedSecondsRef.current.set(ev.victimId, elapsed);
        }
        window.dispatchEvent(new CustomEvent("kapo:remote-cut", { detail: ev }));
      },
      onMatchLifecycle: (payload) => {
        if (!active) return;
        setWindSeed(payload.windSeed);
        setMatchId(payload.matchId);
        if (payload.phase === "countdown") {
          setHudMetrics({
            phase: "countdown",
            matchId: payload.matchId,
            timeRemaining: payload.durationSeconds,
          });
        } else if (payload.phase === "started") {
          matchStartRef.current = Date.now();
          setHudMetrics({
            phase: "playing",
            countdownRemaining: 0,
            timeRemaining: payload.durationSeconds,
          });
        } else if (payload.phase === "ended") {
          soundEngine.playVictory();
          const st = useGameStore.getState();
          const standings = (payload.standings ?? []).map((s) => ({
            ...s,
            isSelf: s.playerId === profile.id,
          }));
          const selfRow = standings.find((s) => s.isSelf);
          recordMatch({
            id: payload.matchId,
            mode,
            playedAt: new Date().toISOString(),
            score: selfRow?.score ?? st.score,
            cuts: selfRow?.cuts ?? st.cuts,
            survivalTime: selfRow?.survivalTime ?? 0,
            placement: selfRow?.placement ?? 1,
            totalPlayers: Math.max(1, standings.length),
            won: payload.winnerId === profile.id,
          });
          setHudMetrics({
            phase: "finished",
            winnerName: payload.winnerName ?? "Champion",
            standings,
          });
        }
      },
    });

    realtimeRef.current = room;

    (async () => {
      const infoRes = await fetchRoom(roomCode);
      if (!active) return;
      if (!infoRes.ok || !infoRes.data) {
        pushNotification({
          type: "system",
          title: "Room Unavailable",
          subtitle: infoRes.error ?? "Returning to home...",
        });
        return;
      }

      const info = infoRes.data;
      setRoomInfo(info);
      const me = info.players.find((p) => p.playerId === profile.id);
      const myAnchor = me?.anchorIndex ?? 0;
      setAnchorIndex(myAnchor);

      await room.connect({
        playerId: profile.id,
        nickname: profile.nickname || "Guest Flyer",
        avatarId: profile.avatarId,
        selectedKite: profile.selectedKite,
        kiteColors: profile.kiteColors,
        kitePattern: profile.kitePattern,
        isReady: true,
        isHost: info.hostId === profile.id,
        anchorIndex: myAnchor,
        joinedAt: Date.now(),
        platform: window.matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop",
      });

      if (info.hostId === profile.id) {
        const seed = Math.floor(Math.random() * 10000);
        const newMatchId = `match-${Date.now()}`;
        setWindSeed(seed);
        setMatchId(newMatchId);
        room.broadcastMatchLifecycle({
          matchId: newMatchId,
          roomCode,
          phase: "countdown",
          durationSeconds: info.settings.durationSeconds ?? DEFAULT_ROOM_SETTINGS.durationSeconds,
          windSeed: seed,
        });
        setHudMetrics({
          phase: "countdown",
          matchId: newMatchId,
          countdownRemaining: info.settings.countdownSeconds ?? 5,
          timeRemaining: info.settings.durationSeconds ?? 300,
        });
      }
    })();

    return () => {
      active = false;
      void room.disconnect();
      realtimeRef.current = null;
    };
  }, [mode, roomCode, profile, setHudMetrics, pushNotification, recordMatch]);

  // Countdown & match clock tick
  useEffect(() => {
    if (mode === "free-flight") return;
    if (phase !== "countdown" && phase !== "playing") return;

    const timer = setInterval(() => {
      const st = useGameStore.getState();

      if (st.phase === "countdown") {
        if (st.countdownRemaining <= 1) {
          soundEngine.playCountdownTick(true);
          matchStartRef.current = Date.now();
          st.setHudMetrics({ phase: "playing", countdownRemaining: 0 });
          if (isHost && roomCode) {
            realtimeRef.current?.broadcastMatchLifecycle({
              matchId: st.matchId ?? `match-${Date.now()}`,
              roomCode,
              phase: "started",
              durationSeconds: st.timeRemaining,
              windSeed,
            });
          }
          pushNotification({
            type: "info",
            title: "KAI PO CHE! FLY!",
            subtitle: "Pull tight and slice opponent strings.",
          });
        } else {
          if (st.countdownRemaining <= 4) soundEngine.playCountdownTick(false);
          st.setHudMetrics({ countdownRemaining: st.countdownRemaining - 1 });
        }
      } else if (st.phase === "playing") {
        const shouldEnd = st.timeRemaining <= 1 || (st.playersTotal > 1 && st.playersAlive <= 1);
        if (shouldEnd) {
          if (isHost && roomCode && roomInfo) {
            const elapsed = Math.round((Date.now() - matchStartRef.current) / 1000);
            const participants = roomInfo.players.map((p) => ({
              playerId: p.playerId,
              nickname: p.nickname,
              avatarId: p.avatarId,
              survivalTime: survivedSecondsRef.current.get(p.playerId) ?? elapsed,
            }));

            void submitMatchResults({
              roomCode,
              matchId: st.matchId ?? `match-${Date.now()}`,
              hostId: profile.id,
              durationSeconds: roomInfo.settings.durationSeconds,
              events: recordedEventsRef.current,
              participants,
            }).then((res) => {
              const standings = (
                (res.standings as Array<{
                  playerId: string;
                  nickname: string;
                  score: number;
                  cuts: number;
                  survivalTime: number;
                  placement: number;
                }>) ??
                participants.map((p, idx) => ({
                  playerId: p.playerId,
                  nickname: p.nickname,
                  score: p.playerId === profile.id ? st.score : SCORING.PARTICIPATION_BONUS,
                  cuts: p.playerId === profile.id ? st.cuts : 0,
                  survivalTime: p.survivalTime,
                  placement: idx + 1,
                }))
              );
              const winner = standings[0];
              realtimeRef.current?.broadcastMatchLifecycle({
                matchId: st.matchId ?? `match-${Date.now()}`,
                roomCode,
                phase: "ended",
                durationSeconds: roomInfo.settings.durationSeconds,
                windSeed,
                winnerId: winner?.playerId,
                winnerName: winner?.nickname,
                standings,
              });
              st.setHudMetrics({
                phase: "finished",
                winnerName: winner?.nickname ?? "Champion",
                standings: standings.map((s) => ({ ...s, isSelf: s.playerId === profile.id })),
              });
            });
          }
        } else {
          st.setHudMetrics({ timeRemaining: st.timeRemaining - 1 });
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [mode, phase, isHost, roomCode, roomInfo, windSeed, profile.id, pushNotification]);

  const handleExit = async () => {
    if (mode !== "free-flight" && roomCode) {
      await leaveRoom(roomCode, profile.id);
    }
    router.push(mode !== "free-flight" && roomCode ? `/lobby/${roomCode}` : "/");
  };

  const handleLocalCutEvent = (ev: CutEventPayload) => {
    if (!recordedEventsRef.current.some((e) => e.eventId === ev.eventId)) {
      recordedEventsRef.current.push(ev);
      const elapsed = Math.round((Date.now() - matchStartRef.current) / 1000);
      survivedSecondsRef.current.set(ev.victimId, elapsed);
    }
  };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-navy-deep touch-none select-none">
      <GameCanvas
        mode={mode}
        anchorIndex={anchorIndex}
        matchId={matchId}
        windStrength={roomInfo?.settings.windStrength ?? "breezy"}
        windSeed={windSeed}
        isHost={isHost}
        isMobile={isMobile}
        inputSamplerRef={inputSamplerRef}
        resetCounter={resetCounter}
        realtimeRef={realtimeRef}
        remoteKitesRef={remoteKitesRef}
        onLocalCutEvent={handleLocalCutEvent}
      />

      <GameHUD
        isMobile={isMobile}
        onPauseToggle={handleTogglePause}
        onResetKite={handleReset}
        onToggleFreeCam={handleToggleFreeCam}
        onToggleMute={handleToggleMute}
      />

      {isMobile && phase === "playing" && (
        <MobileControls
          joystickMode={settings.joystickPosition}
          isFreeFlight={mode === "free-flight"}
          onJoystickChange={(x, y) => {
            touchInputRef.current.moveX = x;
            touchInputRef.current.moveY = y;
          }}
          onPullChange={(active) => {
            touchInputRef.current.pull = active;
          }}
          onReleaseChange={(active) => {
            touchInputRef.current.release = active;
          }}
          onReset={handleReset}
        />
      )}

      <MatchOverlay
        onResume={() => setHudMetrics({ phase: "playing" })}
        onRelaunch={handleReset}
        onExit={handleExit}
      />

      {isMobile && isPortrait && !allowPortrait && (
        <RotatePrompt onContinuePortrait={() => setAllowPortrait(true)} />
      )}
    </div>
  );
}
