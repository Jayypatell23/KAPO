import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      entries: [],
      message: "Connect Supabase in .env.local to view live global rankings.",
    });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ configured: false, entries: [] });
  }

  const { data, error } = await supabase
    .from("leaderboard")
    .select("*")
    .order("total_score", { ascending: false })
    .order("total_wins", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ configured: true, entries: [], error: error.message });
  }

  const entries = (data ?? []).map((row, idx) => ({
    rank: idx + 1,
    playerId: row.player_id,
    username: row.username,
    avatarId: row.avatar,
    totalWins: row.total_wins,
    totalCuts: row.total_cuts,
    totalScore: row.total_score,
    totalMatches: row.total_matches,
    winPercentage:
      row.total_matches > 0
        ? Math.round((row.total_wins / row.total_matches) * 100)
        : 0,
    updatedAt: row.updated_at,
  }));

  return NextResponse.json({ configured: true, entries });
}
