import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_ROOM_SETTINGS, ROOM_EXPIRY_HOURS } from "@/lib/constants";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createRoomRequestSchema, generateRoomCode } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error: "Multiplayer database is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to .env.local.",
        code: "SUPABASE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createRoomRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid room request." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
    }

    const { hostId, nickname, avatarId, selectedKite, kiteColors, kitePattern, settings } =
      parsed.data;

    const mergedSettings = { ...DEFAULT_ROOM_SETTINGS, ...(settings ?? {}) };
    const expiresAt = new Date(Date.now() + ROOM_EXPIRY_HOURS * 60 * 60 * 1000).toISOString();

    let roomCode = generateRoomCode();
    let createdRoom: {
      id: string;
      room_code: string;
      host_id: string;
      status: string;
      max_players: number;
      settings: typeof mergedSettings;
      created_at: string;
      expires_at: string;
    } | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, error } = await supabase
        .from("game_rooms")
        .insert({
          room_code: roomCode,
          host_id: hostId,
          status: "waiting",
          max_players: mergedSettings.maxPlayers,
          settings: mergedSettings,
          expires_at: expiresAt,
        })
        .select("*")
        .single();

      if (!error && data) {
        createdRoom = data;
        break;
      }
      roomCode = generateRoomCode();
    }

    if (!createdRoom) {
      return NextResponse.json({ error: "Could not allocate a unique room code." }, { status: 500 });
    }

    const { error: playerError } = await supabase.from("room_players").insert({
      room_id: createdRoom.id,
      player_id: hostId,
      nickname,
      avatar: avatarId,
      selected_kite: selectedKite,
      kite_colors: kiteColors,
      kite_pattern: kitePattern,
      is_ready: true,
      anchor_index: 0,
    });

    if (playerError) {
      await supabase.from("game_rooms").delete().eq("id", createdRoom.id);
      return NextResponse.json({ error: playerError.message }, { status: 500 });
    }

    return NextResponse.json({
      roomCode: createdRoom.room_code,
      roomId: createdRoom.id,
      expiresAt: createdRoom.expires_at,
      settings: createdRoom.settings,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
