// Supabase Edge Function: validate-match
// Authoritatively validates reported cut events and writes match_results + leaderboard updates.
// Deploy with: supabase functions deploy validate-match

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const CUT_POINTS = 100;
const WIN_BONUS = 500;
const PARTICIPATION_BONUS = 50;
const SURVIVAL_PER_10S = 10;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CutEvent {
  eventId: string;
  attackerId: string;
  victimId: string;
  timestamp: number;
  engagementDuration: number;
  relativeSpeed: number;
  attackerTension: number;
  victimTension: number;
}

interface Participant {
  playerId: string;
  nickname: string;
  avatarId: string;
  survivalTime: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: "Server misconfigured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { roomCode, hostId, durationSeconds, events = [], participants = [] } = body as {
      roomCode: string;
      hostId: string;
      durationSeconds: number;
      events: CutEvent[];
      participants: Participant[];
    };

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    const { data: room, error: roomError } = await admin
      .from("game_rooms")
      .select("id, host_id, settings")
      .eq("room_code", String(roomCode).toUpperCase())
      .single();

    if (roomError || !room) {
      return new Response(JSON.stringify({ error: "Room not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (room.host_id !== hostId) {
      return new Response(JSON.stringify({ error: "Only the room host can finalize match" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const validIds = new Set(participants.map((p) => p.playerId));
    const seenEventIds = new Set<string>();
    const cutCounts = new Map<string, number>();

    for (const ev of events) {
      if (seenEventIds.has(ev.eventId)) continue;
      if (!validIds.has(ev.attackerId) || !validIds.has(ev.victimId)) continue;
      if (ev.attackerId === ev.victimId) continue;
      if (ev.engagementDuration < 0.2 || ev.relativeSpeed < 3.5) continue;
      if (ev.attackerTension + ev.victimTension < 0.6) continue;
      seenEventIds.add(ev.eventId);
      cutCounts.set(ev.attackerId, (cutCounts.get(ev.attackerId) ?? 0) + 1);
    }

    const clampedDuration = Math.min(Math.max(Number(durationSeconds) || 60, 10), 1200);

    const standings = participants
      .map((p) => {
        const cuts = cutCounts.get(p.playerId) ?? 0;
        const survival = Math.min(Math.max(0, Math.round(p.survivalTime)), clampedDuration);
        const survivalBonus = Math.floor(survival / 10) * SURVIVAL_PER_10S;
        const baseScore = cuts * CUT_POINTS + survivalBonus + PARTICIPATION_BONUS;
        return {
          ...p,
          cuts,
          survivalTime: survival,
          score: baseScore,
          placement: 0,
        };
      })
      .sort((a, b) => b.score - a.score || b.cuts - a.cuts || b.survivalTime - a.survivalTime);

    standings.forEach((s, idx) => {
      s.placement = idx + 1;
      if (idx === 0 && standings.length > 1) {
        s.score += WIN_BONUS;
      }
    });

    const winner = standings[0];

    const { data: match, error: matchErr } = await admin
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
      throw new Error(matchErr?.message ?? "Failed to create match record");
    }

    await admin.from("match_results").insert(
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
      await admin.rpc("record_leaderboard_delta", {
        p_player_id: s.playerId,
        p_username: s.nickname,
        p_avatar: s.avatarId,
        p_score: s.score,
        p_cuts: s.cuts,
        p_won: s.placement === 1 && standings.length > 1,
      });
    }

    await admin.from("game_rooms").update({ status: "finished" }).eq("id", room.id);

    return new Response(JSON.stringify({ matchId: match.id, standings }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
