import { NextRequest, NextResponse } from "next/server";
import { SCORING } from "@/lib/constants";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { matchCompleteSchema } from "@/lib/validation";

export const runtime = "nodejs";

/**
 * Trusted server-side match validator.
 * Rejects duplicate events, impossible cuts, and unauthorized non-host submissions.
 * Computes scores authoritatively instead of trusting client-submitted totals.
 */
export async function POST(req: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase admin credentials are not configured.", code: "SUPABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = matchCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid match payload." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
    }

    const { roomCode, hostId, durationSeconds, events, participants } = parsed.data;

    const { data: room } = await supabase
      .from("game_rooms")
      .select("id, host_id, settings")
      .eq("room_code", roomCode)
      .single();

    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    if (room.host_id !== hostId) {
      return NextResponse.json(
        { error: "Only the room host may submit match results." },
        { status: 403 }
      );
    }

    const participantIds = new Set(participants.map((p) => p.playerId));
    const seenEvents = new Set<string>();
    const cutCountByPlayer = new Map<string, number>();

    for (const ev of events) {
      if (seenEvents.has(ev.eventId)) continue;
      if (ev.attackerId === ev.victimId) continue;
      if (!participantIds.has(ev.attackerId) || !participantIds.has(ev.victimId)) continue;
      if (ev.engagementDuration < 0.2 || ev.relativeSpeed < 3.5) continue;
      if (ev.attackerTension + ev.victimTension < 0.55) continue;
      seenEvents.add(ev.eventId);
      cutCountByPlayer.set(ev.attackerId, (cutCountByPlayer.get(ev.attackerId) ?? 0) + 1);
    }

    const standings = participants
      .map((p) => {
        const cuts = cutCountByPlayer.get(p.playerId) ?? 0;
        const survivalTime = Math.min(Math.round(p.survivalTime), Math.round(durationSeconds));
        const score =
          cuts * SCORING.CUT_POINTS +
          Math.floor(survivalTime / 10) * SCORING.SURVIVAL_POINTS_PER_10S +
          SCORING.PARTICIPATION_BONUS;
        return {
          playerId: p.playerId,
          nickname: p.nickname,
          avatarId: p.avatarId,
          cuts,
          survivalTime,
          score,
          placement: 0,
        };
      })
      .sort((a, b) => b.score - a.score || b.cuts - a.cuts || b.survivalTime - a.survivalTime);

    standings.forEach((s, i) => {
      s.placement = i + 1;
      if (i === 0 && standings.length > 1) {
        s.score += SCORING.WIN_BONUS;
      }
    });

    const winner = standings[0];

    const { data: match, error: matchErr } = await supabase
      .from("matches")
      .insert({
        room_id: room.id,
        ended_at: new Date().toISOString(),
        status: "completed",
        winner_id: winner?.playerId ?? null,
        settings: room.settings,
      })
      .select("id")
      .single();

    if (matchErr || !match) {
      return NextResponse.json({ error: "Failed to persist match." }, { status: 500 });
    }

    await supabase.from("match_results").insert(
      standings.map((s) => ({
        match_id: match.id,
        player_id: s.playerId,
        nickname: s.nickname,
        score: s.score,
        cuts: s.cuts,
        survival_time: s.survivalTime,
        placement: s.placement,
      }))
    );

    for (const s of standings) {
      await supabase.rpc("record_leaderboard_delta", {
        p_player_id: s.playerId,
        p_username: s.nickname,
        p_avatar: s.avatarId,
        p_score: s.score,
        p_cuts: s.cuts,
        p_won: s.placement === 1 && standings.length > 1,
      });
    }

    await supabase.from("game_rooms").update({ status: "finished" }).eq("id", room.id);

    return NextResponse.json({ matchId: match.id, standings });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
