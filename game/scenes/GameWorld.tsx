"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  DEFAULT_CUTTING_CONFIG,
  DEFAULT_PHYSICS_CONFIG,
  QUALITY_PRESETS,
  ROOFTOP_ANCHORS,
  SCORING,
  WIND_PRESETS,
} from "@/lib/constants";
import { KITE_DESIGNS } from "@/lib/kites";
import { generateUuid } from "@/lib/validation";
import { soundEngine } from "@/game/audio/soundEngine";
import { FollowCamera } from "@/game/camera/FollowCamera";
import {
  PaperBurstEffect,
  WindParticles,
  type FragmentBurst,
} from "@/game/effects/CuttingEffects";
import { FirkiViewmodel } from "@/game/entities/FirkiViewmodel";
import { KiteMesh } from "@/game/entities/KiteMesh";
import {
  evaluateStringDuel,
  type EngagementRecord,
  type StringCombatant,
} from "@/game/physics/cuttingEngine";
import {
  createInitialKiteState,
  stepKitePhysics,
  triggerKiteCut,
} from "@/game/physics/kitePhysics";
import {
  createInitialWind,
  getWindDirectionDegrees,
  updateWind,
} from "@/game/physics/windSystem";
import { AhmedabadCity } from "@/game/scenes/AhmedabadCity";
import { SkyEnvironment } from "@/game/scenes/SkyEnvironment";
import {
  interpolateRemoteSnapshot,
  type KapoRealtimeRoom,
} from "@/services/realtimeService";
import { useGameStore } from "@/store/useGameStore";
import { usePlayerStore } from "@/store/usePlayerStore";
import type {
  GameMode,
  KiteColors,
  KiteDesignId,
  KiteInputState,
  KitePatternId,
  KiteSimulationState,
  Vec3,
  WindState,
} from "@/types/game";
import type {
  CutEventPayload,
  KiteNetworkSnapshot,
  RemoteKiteInterpolation,
} from "@/types/multiplayer";

interface PracticeBotState {
  playerId: string;
  nickname: string;
  designId: KiteDesignId;
  colors: KiteColors;
  pattern: KitePatternId;
  anchor: Vec3;
  sim: KiteSimulationState;
  phaseOffset: number;
  respawnAt: number;
}

const PRACTICE_BOT_CONFIGS: Array<{
  nickname: string;
  designId: KiteDesignId;
  colors: KiteColors;
  pattern: KitePatternId;
  anchorIndex: number;
}> = [
  {
    nickname: "Bot • Ravi",
    designId: "fighter",
    colors: { primary: "#EF233C", secondary: "#FFF7E6", accent: "#0B1D3A", tail: "#FFC933" },
    pattern: "stripe",
    anchorIndex: 1,
  },
  {
    nickname: "Bot • Diya",
    designId: "butterfly",
    colors: { primary: "#1BA8F0", secondary: "#FFC933", accent: "#FFFFFF", tail: "#FF6B1A" },
    pattern: "sunburst",
    anchorIndex: 7,
  },
  {
    nickname: "Bot • Dev",
    designId: "traditional",
    colors: { primary: "#8A2BE2", secondary: "#FF6B1A", accent: "#FFC933", tail: "#1BA8F0" },
    pattern: "checker",
    anchorIndex: 4,
  },
];

interface GameWorldProps {
  mode: GameMode;
  anchorIndex: number;
  matchId: string | null;
  windStrength: "calm" | "breezy" | "gusty";
  windSeed?: number;
  isHost?: boolean;
  isMobile?: boolean;
  inputSamplerRef: React.MutableRefObject<() => KiteInputState>;
  resetCounter: number;
  realtimeRef: React.MutableRefObject<KapoRealtimeRoom | null>;
  remoteKitesRef: React.MutableRefObject<Map<string, RemoteKiteInterpolation>>;
  onLocalCutEvent?: (event: CutEventPayload) => void;
}

export function GameWorld({
  mode,
  anchorIndex,
  matchId,
  windStrength,
  windSeed = 0,
  isHost = true,
  isMobile = false,
  inputSamplerRef,
  resetCounter,
  realtimeRef,
  remoteKitesRef,
  onLocalCutEvent,
}: GameWorldProps) {
  const profile = usePlayerStore((s) => s.profile);
  const settings = usePlayerStore((s) => s.settings);
  const setHudMetrics = useGameStore((s) => s.setHudMetrics);
  const pushNotification = useGameStore((s) => s.pushNotification);
  const dismissOldNotifications = useGameStore((s) => s.dismissOldNotifications);
  const freeCamera = useGameStore((s) => s.freeCamera);
  const phase = useGameStore((s) => s.phase);

  const anchor = useMemo(
    () => ROOFTOP_ANCHORS[anchorIndex % ROOFTOP_ANCHORS.length],
    [anchorIndex]
  );

  const quality = QUALITY_PRESETS[settings.graphicsQuality] ?? QUALITY_PRESETS.medium;
  const design = KITE_DESIGNS[profile.selectedKite] ?? KITE_DESIGNS.classic;

  const selfStateRef = useRef<KiteSimulationState>(createInitialKiteState(anchor));
  const selfPosRef = useRef<Vec3>({ ...selfStateRef.current.position });
  const nearestOppPosRef = useRef<Vec3 | null>(null);
  const isPullingRef = useRef(false);
  const isReleasingRef = useRef(false);
  const stringTensionRef = useRef(0.35);
  const shakeRef = useRef(0);
  const windRef = useRef<WindState>(createInitialWind(WIND_PRESETS[windStrength] ?? 9.2));
  const engagementTrackerRef = useRef<Map<string, EngagementRecord>>(new Map());
  const lastHudSyncRef = useRef(0);
  const fpsAccumRef = useRef({ frames: 0, elapsed: 0 });
  const pendingCutNotifyRef = useRef<string[]>([]);

  // Local practice kites exist ONLY in Free Flight mode so solo flyers can practice duels
  const botsRef = useRef<PracticeBotState[]>([]);
  useEffect(() => {
    if (mode !== "free-flight") {
      botsRef.current = [];
      return;
    }
    botsRef.current = PRACTICE_BOT_CONFIGS.map((cfg, idx) => {
      const botAnchor = ROOFTOP_ANCHORS[cfg.anchorIndex];
      return {
        playerId: `practice-bot-${idx}`,
        nickname: cfg.nickname,
        designId: cfg.designId,
        colors: cfg.colors,
        pattern: cfg.pattern,
        anchor: botAnchor,
        sim: createInitialKiteState(botAnchor, 22 + idx * 3, 18 + idx * 1.5),
        phaseOffset: idx * 2.1,
        respawnAt: 0,
      };
    });
  }, [mode]);

  // Reset local kite position when player presses R or taps reset in Free Flight
  useEffect(() => {
    if (resetCounter === 0) return;
    if (mode !== "free-flight" && !selfStateRef.current.isCut) return;
    selfStateRef.current = createInitialKiteState(anchor);
    selfPosRef.current = { ...selfStateRef.current.position };
    engagementTrackerRef.current.clear();
    useGameStore.getState().setHudMetrics({
      phase: "playing",
      engagementProgress: 0,
      engagedOpponentName: null,
    });
    pushNotification({ type: "info", title: "Kite Launched!", subtitle: "Catch the breeze." });
  }, [resetCounter, anchor, mode, pushNotification]);

  // Render mirrors updated once per frame via React state snapshots for remote/bot kites
  const [selfRender, setSelfRender] = useState<KiteSimulationState>(() => selfStateRef.current);
  const [botsRender, setBotsRender] = useState<PracticeBotState[]>([]);
  const [remoteRender, setRemoteRender] = useState<
    Array<{ entry: RemoteKiteInterpolation; snapshot: KiteNetworkSnapshot }>
  >([]);
  const [bursts, setBursts] = useState<FragmentBurst[]>([]);
  const [contactHint, setContactHint] = useState<{
    point: Vec3;
    progress: number;
    opponentId: string;
  } | null>(null);

  const addBurst = (position: Vec3, color: string) => {
    const burst: FragmentBurst = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      position: { ...position },
      color,
      createdAt: Date.now(),
    };
    setBursts((prev) => [...prev.slice(-6), burst]);
  };

  // Expose cut triggers triggered remotely via Realtime
  useEffect(() => {
    const handleRemoteCut = (e: Event) => {
      const detail = (e as CustomEvent<CutEventPayload>).detail;
      if (!detail) return;
      if (pendingCutNotifyRef.current.includes(detail.eventId)) return;
      pendingCutNotifyRef.current.push(detail.eventId);

      addBurst(detail.position, "#FF6B1A");
      shakeRef.current = 0.7;

      if (detail.victimId === profile.id) {
        selfStateRef.current = triggerKiteCut(selfStateRef.current);
        soundEngine.playKiteFall();
        useGameStore.getState().setHudMetrics({ phase: "eliminated" });
        pushNotification({
          type: "eliminated",
          title: "KITE CUT!",
          subtitle: `${detail.attackerName} sliced your manjha!`,
        });
      } else if (detail.attackerId === profile.id) {
        soundEngine.playCutSnap();
        const st = useGameStore.getState();
        st.setHudMetrics({
          cuts: st.cuts + 1,
          score: st.score + SCORING.CUT_POINTS,
        });
        pushNotification({
          type: "cut",
          title: "KAI PO CHE!",
          subtitle: `Cut ${detail.victimName} (+${SCORING.CUT_POINTS})`,
        });
      } else {
        pushNotification({
          type: "info",
          title: "KAI PO CHE!",
          subtitle: `${detail.attackerName} cut ${detail.victimName}`,
        });
      }
    };

    window.addEventListener("kapo:remote-cut", handleRemoteCut);
    return () => window.removeEventListener("kapo:remote-cut", handleRemoteCut);
  }, [profile.id, pushNotification]);

  // Configure sound engine
  useEffect(() => {
    soundEngine.configure({
      musicVolume: settings.musicVolume,
      sfxVolume: settings.sfxVolume,
      muted: settings.muted,
    });
  }, [settings.musicVolume, settings.sfxVolume, settings.muted]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const nowMs = Date.now();

    // Update FPS counter
    fpsAccumRef.current.frames += 1;
    fpsAccumRef.current.elapsed += rawDelta;

    // 1. Update shared wind simulation
    windRef.current = updateWind(windRef.current, dt, windSeed);
    const wind = windRef.current;

    // 2. Step local player physics when playing (or tumble gently when eliminated)
    const canControl = phase === "playing";
    const input: KiteInputState = canControl
      ? inputSamplerRef.current()
      : { moveX: 0, moveY: 0, pull: false, release: false };

    const scaledInput: KiteInputState = {
      moveX: input.moveX * settings.controlSensitivity,
      moveY: input.moveY * settings.controlSensitivity,
      pull: input.pull,
      release: input.release,
    };

    if (phase === "playing" || phase === "eliminated" || phase === "countdown") {
      selfStateRef.current = stepKitePhysics(
        selfStateRef.current,
        scaledInput,
        wind,
        dt,
        DEFAULT_PHYSICS_CONFIG,
        design
      );
      selfPosRef.current = { ...selfStateRef.current.position };
      isPullingRef.current = selfStateRef.current.isPulling;
      isReleasingRef.current = selfStateRef.current.isReleasing;
      stringTensionRef.current = selfStateRef.current.stringTension;
    }

    // 3. Broadcast local kite transform (throttled inside realtimeService at 15 Hz)
    if (mode !== "free-flight" && realtimeRef.current) {
      const s = selfStateRef.current;
      realtimeRef.current.broadcastKiteState({
        playerId: profile.id,
        position: s.position,
        velocity: s.velocity,
        rotation: s.rotation,
        anchor: s.anchor,
        stringLength: s.stringLength,
        stringTension: s.stringTension,
        isPulling: s.isPulling,
        isReleasing: s.isReleasing,
        isCut: s.isCut,
      });
    }

    // 4. Update practice bots (Free Flight only)
    const activeBotList = botsRef.current;
    if (mode === "free-flight" && phase !== "paused") {
      for (const bot of activeBotList) {
        if (bot.sim.isCut && bot.respawnAt > 0 && nowMs >= bot.respawnAt) {
          bot.sim = createInitialKiteState(bot.anchor, 30, 18);
          bot.respawnAt = 0;
        }
        const t = wind.time + bot.phaseOffset;
        const botInput: KiteInputState = {
          moveX: Math.sin(t * 0.72) * 0.85,
          moveY: Math.cos(t * 0.54) * 0.65,
          pull: Math.sin(t * 1.15) > 0.35,
          release: Math.sin(t * 1.15) < -0.55,
        };
        bot.sim = stepKitePhysics(
          bot.sim,
          botInput,
          wind,
          dt,
          DEFAULT_PHYSICS_CONFIG,
          KITE_DESIGNS[bot.designId]
        );
      }
    }

    // 5. Build remote interpolated snapshots
    const remoteList: Array<{ entry: RemoteKiteInterpolation; snapshot: KiteNetworkSnapshot }> = [];
    if (mode !== "free-flight") {
      remoteKitesRef.current.forEach((entry) => {
        if (nowMs - entry.lastUpdated > 18000) return;
        const snap = interpolateRemoteSnapshot(entry, nowMs);
        if (snap) {
          remoteList.push({ entry, snapshot: snap });
        }
      });
    }

    // 6. String-intersection cutting detection + visual targeting helpers
    let topProgress = 0;
    let engagedName: string | null = null;
    let closestHint: { point: Vec3; progress: number; opponentId: string; distance: number } | null =
      null;
    let nearestOpp: { name: string; dist: number; pos: Vec3 } | null = null;
    const radarList: Array<{
      id: string;
      nickname: string;
      dx: number;
      dz: number;
      isDanger: boolean;
      isCut: boolean;
    }> = [];

    const radarRange = 55;
    const selfP = selfStateRef.current.position;
    const addRadar = (id: string, name: string, pos: Vec3, isCut: boolean) => {
      const dist = Math.hypot(pos.x - selfP.x, pos.y - selfP.y, pos.z - selfP.z);
      if (!isCut && (!nearestOpp || dist < nearestOpp.dist)) {
        nearestOpp = { name, dist, pos };
      }
      const dx = Math.max(-1, Math.min(1, (pos.x - selfP.x) / radarRange));
      const dz = Math.max(-1, Math.min(1, (pos.z - selfP.z) / radarRange));
      radarList.push({ id, nickname: name, dx, dz, isDanger: !isCut && dist < 18, isCut });
    };

    if (mode === "free-flight") {
      for (const bot of activeBotList) {
        addRadar(bot.playerId, bot.nickname, bot.sim.position, bot.sim.isCut);
      }
    } else {
      for (const { entry, snapshot } of remoteList) {
        addRadar(entry.playerId, entry.nickname, snapshot.position, snapshot.isCut || entry.isEliminated);
      }
    }
    nearestOppPosRef.current = nearestOpp ? (nearestOpp as { pos: Vec3 }).pos : null;

    if (phase === "playing" && !selfStateRef.current.isCut) {
      const selfCombatant: StringCombatant = {
        playerId: profile.id,
        nickname: profile.nickname || "You",
        anchor: selfStateRef.current.anchor,
        position: selfStateRef.current.position,
        velocity: selfStateRef.current.velocity,
        stringTension: selfStateRef.current.stringTension,
        isPulling: selfStateRef.current.isPulling,
        isReleasing: selfStateRef.current.isReleasing,
        isCut: selfStateRef.current.isCut,
        cutBonus: design.cutBonus,
      };

      const opponents: Array<{ combatant: StringCombatant; isBot: boolean; color: string }> = [];

      if (mode === "free-flight") {
        for (const bot of activeBotList) {
          if (bot.sim.isCut) continue;
          opponents.push({
            isBot: true,
            color: bot.colors.primary,
            combatant: {
              playerId: bot.playerId,
              nickname: bot.nickname,
              anchor: bot.anchor,
              position: bot.sim.position,
              velocity: bot.sim.velocity,
              stringTension: bot.sim.stringTension,
              isPulling: bot.sim.isPulling,
              isReleasing: bot.sim.isReleasing,
              isCut: bot.sim.isCut,
              cutBonus: 0.9,
            },
          });
        }
      } else if (isHost) {
        // In MVP multiplayer, host coordinates cut adjudication to prevent duplicate conflicts
        for (const { entry, snapshot } of remoteList) {
          if (snapshot.isCut || entry.isEliminated) continue;
          opponents.push({
            isBot: false,
            color: entry.kiteColors.primary,
            combatant: {
              playerId: entry.playerId,
              nickname: entry.nickname,
              anchor: snapshot.anchor,
              position: snapshot.position,
              velocity: snapshot.velocity,
              stringTension: snapshot.stringTension,
              isPulling: snapshot.isPulling,
              isReleasing: snapshot.isReleasing,
              isCut: snapshot.isCut,
              cutBonus: KITE_DESIGNS[entry.selectedKite]?.cutBonus ?? 1.0,
            },
          });
        }
      }

      for (const opp of opponents) {
        const res = evaluateStringDuel(
          selfCombatant,
          opp.combatant,
          engagementTrackerRef.current,
          dt,
          nowMs,
          DEFAULT_CUTTING_CONFIG
        );
        if (
          res.distance < 9.5 &&
          (!closestHint || res.distance < closestHint.distance)
        ) {
          closestHint = {
            point: res.contactPoint,
            progress: res.progress,
            opponentId: opp.combatant.playerId,
            distance: res.distance,
          };
        }
        if (res.progress > topProgress) {
          topProgress = res.progress;
          engagedName = opp.combatant.nickname;
        }
        if (res.cut) {
          if (opp.isBot) {
            const targetBot = activeBotList.find((b) => b.playerId === res.cut!.victimId);
            if (targetBot) {
              targetBot.sim = triggerKiteCut(targetBot.sim, nowMs);
              targetBot.respawnAt = nowMs + 6500;
              addBurst(res.cut.contactPoint, opp.color);
              shakeRef.current = 0.85;
              soundEngine.playCutSnap();
              const st = useGameStore.getState();
              st.setHudMetrics({
                cuts: st.cuts + 1,
                score: st.score + SCORING.CUT_POINTS,
              });
              pushNotification({
                type: "cut",
                title: "KAI PO CHE!",
                subtitle: `Cut ${targetBot.nickname} (+${SCORING.CUT_POINTS})`,
              });
            } else if (res.cut.victimId === profile.id) {
              // In Free Flight, cutting yourself teaches tension timing & respawns gracefully
              addBurst(res.cut.contactPoint, profile.kiteColors.primary);
              shakeRef.current = 0.6;
              soundEngine.playKiteFall();
              selfStateRef.current = triggerKiteCut(selfStateRef.current, nowMs);
              pushNotification({
                type: "eliminated",
                title: "STRING SNAPPED!",
                subtitle: "Press R or tap Launch to fly again.",
              });
            }
          } else {
            // Multiplayer validated cut broadcast
            const payload: CutEventPayload = {
              eventId: generateUuid(),
              matchId: matchId ?? "local",
              attackerId: res.cut.attackerId,
              attackerName: res.cut.attackerName,
              victimId: res.cut.victimId,
              victimName: res.cut.victimName,
              position: res.cut.contactPoint,
              timestamp: nowMs,
              engagementDuration: res.cut.engagementDuration,
              relativeSpeed: res.cut.relativeSpeed,
              attackerTension: res.cut.attackerTension,
              victimTension: res.cut.victimTension,
            };
            realtimeRef.current?.broadcastCutEvent(payload);
            onLocalCutEvent?.(payload);
            window.dispatchEvent(new CustomEvent("kapo:remote-cut", { detail: payload }));
          }
        }
      }
    }

    // 7. Audio wind & tension modulation
    soundEngine.updateAmbience(
      wind.currentSpeed,
      selfStateRef.current.stringTension,
      selfStateRef.current.isPulling
    );

    // 8. Push React visual mirrors
    setSelfRender({ ...selfStateRef.current });
    setContactHint(
      closestHint
        ? {
            point: closestHint.point,
            progress: closestHint.progress,
            opponentId: closestHint.opponentId,
          }
        : null
    );
    if (mode === "free-flight") {
      setBotsRender(activeBotList.map((b) => ({ ...b, sim: { ...b.sim } })));
    } else if (remoteList.length > 0 || remoteRender.length > 0) {
      setRemoteRender(remoteList);
    }

    // 9. Expire old particle bursts
    if (bursts.length > 0 && nowMs - bursts[0].createdAt > 2400) {
      setBursts((prev) => prev.filter((b) => nowMs - b.createdAt <= 2400));
    }

    // 10. Throttled HUD updates (8–10 Hz keeps React super lightweight on mobile)
    if (nowMs - lastHudSyncRef.current > 110) {
      lastHudSyncRef.current = nowMs;
      let nextFps = useGameStore.getState().fps;
      if (fpsAccumRef.current.elapsed >= 0.5) {
        nextFps = Math.round(fpsAccumRef.current.frames / fpsAccumRef.current.elapsed);
        fpsAccumRef.current.frames = 0;
        fpsAccumRef.current.elapsed = 0;
      }

      const aliveRemote = remoteList.filter((r) => !r.snapshot.isCut && !r.entry.isEliminated).length;
      const aliveTotal =
        mode === "free-flight"
          ? activeBotList.filter((b) => !b.sim.isCut).length + (selfStateRef.current.isCut ? 0 : 1)
          : aliveRemote + (selfStateRef.current.isCut ? 0 : 1);

      setHudMetrics({
        windSpeed: Number(wind.currentSpeed.toFixed(1)),
        windDirectionDeg: getWindDirectionDegrees(wind),
        stringLength: Math.round(selfStateRef.current.stringLength),
        stringTension: selfStateRef.current.stringTension,
        altitude: Math.round(selfStateRef.current.position.y),
        isPulling: selfStateRef.current.isPulling,
        isReleasing: selfStateRef.current.isReleasing,
        fps: nextFps,
        engagementProgress: topProgress,
        engagedOpponentName: engagedName,
        nearestOpponentName: nearestOpp ? (nearestOpp as { name: string }).name : null,
        nearestOpponentDist: nearestOpp ? Math.round((nearestOpp as { dist: number }).dist) : null,
        radarBlips: radarList,
        playersAlive: aliveTotal,
        playersTotal:
          mode === "free-flight" ? activeBotList.length + 1 : remoteList.length + 1,
      });
      dismissOldNotifications();
    }
  });

  return (
    <>
      <SkyEnvironment
        daylightMode={settings.daylightMode}
        cloudCount={quality.cloudCount}
        windSpeed={windRef.current.currentSpeed}
        shadows={quality.shadows}
      />

      <AhmedabadCity detailLevel={quality.cityDetail} />

      <WindParticles count={quality.particleCount} windSpeed={windRef.current.currentSpeed} />

      {/* Local player kite */}
      <KiteMesh
        designId={profile.selectedKite}
        colors={profile.kiteColors}
        pattern={profile.kitePattern}
        position={selfRender.position}
        rotation={selfRender.rotation}
        anchor={selfRender.anchor}
        stringTension={selfRender.stringTension}
        flutterPhase={selfRender.flutterPhase}
        isCut={selfRender.isCut}
        isSelf
      />

      {/* Practice bots (Free Flight only) */}
      {mode === "free-flight" &&
        botsRender.map((bot) => (
          <KiteMesh
            key={bot.playerId}
            designId={bot.designId}
            colors={bot.colors}
            pattern={bot.pattern}
            position={bot.sim.position}
            rotation={bot.sim.rotation}
            anchor={bot.anchor}
            stringTension={bot.sim.stringTension}
            flutterPhase={bot.sim.flutterPhase}
            isCut={bot.sim.isCut}
            isHighlighted={contactHint?.opponentId === bot.playerId}
            label={bot.nickname}
          />
        ))}

      {/* Real synchronized multiplayer players */}
      {mode !== "free-flight" &&
        remoteRender.map(({ entry, snapshot }) => (
          <KiteMesh
            key={entry.playerId}
            designId={entry.selectedKite}
            colors={entry.kiteColors}
            pattern={entry.kitePattern}
            position={snapshot.position}
            rotation={snapshot.rotation}
            anchor={snapshot.anchor}
            stringTension={snapshot.stringTension}
            isCut={snapshot.isCut || entry.isEliminated}
            isHighlighted={contactHint?.opponentId === entry.playerId}
            label={entry.nickname}
          />
        ))}

      {/* Glowing 3D spark orb at the exact string-crossing contact point */}
      {contactHint && (
        <group position={[contactHint.point.x, contactHint.point.y, contactHint.point.z]}>
          <mesh>
            <sphereGeometry args={[0.45 + contactHint.progress * 0.55, 12, 12]} />
            <meshBasicMaterial
              color={contactHint.progress > 0.5 ? "#EF233C" : "#FFC933"}
              transparent
              opacity={0.75 + contactHint.progress * 0.2}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.0, 1.35 + contactHint.progress * 0.8, 20]} />
            <meshBasicMaterial
              color="#FF6B1A"
              transparent
              opacity={0.7}
              side={2}
            />
          </mesh>
        </group>
      )}

      {/* Paper fragment bursts */}
      {bursts.map((burst) => (
        <PaperBurstEffect key={burst.id} burst={burst} />
      ))}

      <FollowCamera
        targetPositionRef={selfPosRef}
        nearestOpponentRef={nearestOppPosRef}
        anchor={anchor}
        isPullingRef={isPullingRef}
        shakeRef={shakeRef}
        freeCamera={freeCamera}
        sensitivity={settings.cameraSensitivity}
        isMobile={isMobile}
      />

      {/* First-person hands holding orange-rimmed charkhi/firki & red kalava wrist thread */}
      <FirkiViewmodel
        active={!freeCamera}
        isPullingRef={isPullingRef}
        isReleasingRef={isReleasingRef}
        stringTensionRef={stringTensionRef}
      />
    </>
  );
}
