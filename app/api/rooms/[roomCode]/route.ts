import { NextRequest, NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  joinRoomRequestSchema,
  roomCodeSchema,
  roomSettingsSchema,
} from "@/lib/validation";

export const runtime = "nodejs";

function mapRoomResponse(
  room: Record<string, unknown>,
  players: Array<Record<string, unknown>>
) {
  return {
    id: room.id,
    roomCode: room.room_code,
    hostId: room.host_id,
    status: room.status,
    maxPlayers: room.max_players,
    settings: room.settings,
    createdAt: room.created_at,
    expiresAt: room.expires_at,
    players: players.map((p) => ({
      id: p.id,
      playerId: p.player_id,
      nickname: p.nickname,
      avatarId: p.avatar,
      selectedKite: p.selected_kite,
      kiteColors: p.kite_colors,
      kitePattern: p.kite_pattern,
      isReady: p.is_ready,
      isHost: p.player_id === room.host_id,
      isOnline: true,
      isEliminated: false,
      score: 0,
      cuts: 0,
      joinedAt: p.joined_at,
      anchorIndex: p.anchor_index,
    })),
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured.", code: "SUPABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const { roomCode: rawCode } = await context.params;
  const codeParsed = roomCodeSchema.safeParse(rawCode);
  if (!codeParsed.success) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: room, error } = await supabase
    .from("game_rooms")
    .select("*")
    .eq("room_code", codeParsed.data)
    .single();

  if (error || !room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  if (room.status === "expired" || new Date(room.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This room has expired." }, { status: 410 });
  }

  const { data: players } = await supabase
    .from("room_players")
    .select("*")
    .eq("room_id", room.id)
    .order("joined_at", { ascending: true });

  return NextResponse.json({ room: mapRoomResponse(room, players ?? []) });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured.", code: "SUPABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const { roomCode: rawCode } = await context.params;
  const codeParsed = roomCodeSchema.safeParse(rawCode);
  if (!codeParsed.success) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const body = await req.json();
  const parsed = joinRoomRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid player data." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: room, error } = await supabase
    .from("game_rooms")
    .select("*")
    .eq("room_code", codeParsed.data)
    .single();

  if (error || !room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  if (room.status === "expired" || new Date(room.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This room has expired." }, { status: 410 });
  }

  const { data: existingPlayers } = await supabase
    .from("room_players")
    .select("*")
    .eq("room_id", room.id)
    .order("joined_at", { ascending: true });

  const currentList = existingPlayers ?? [];
  const alreadyJoined = currentList.find((p) => p.player_id === parsed.data.playerId);

  if (!alreadyJoined) {
    if (currentList.length >= room.max_players) {
      return NextResponse.json({ error: "This room is full (max 8 players)." }, { status: 409 });
    }

    const usedAnchors = new Set(currentList.map((p) => p.anchor_index));
    let anchorIndex = 0;
    for (let i = 0; i < 8; i++) {
      if (!usedAnchors.has(i)) {
        anchorIndex = i;
        break;
      }
    }

    const { error: insertErr } = await supabase.from("room_players").insert({
      room_id: room.id,
      player_id: parsed.data.playerId,
      nickname: parsed.data.nickname,
      avatar: parsed.data.avatarId,
      selected_kite: parsed.data.selectedKite,
      kite_colors: parsed.data.kiteColors,
      kite_pattern: parsed.data.kitePattern,
      is_ready: false,
      anchor_index: anchorIndex,
    });

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }
  } else {
    await supabase
      .from("room_players")
      .update({
        nickname: parsed.data.nickname,
        avatar: parsed.data.avatarId,
        selected_kite: parsed.data.selectedKite,
        kite_colors: parsed.data.kiteColors,
        kite_pattern: parsed.data.kitePattern,
      })
      .eq("id", alreadyJoined.id);
  }

  const { data: updatedPlayers } = await supabase
    .from("room_players")
    .select("*")
    .eq("room_id", room.id)
    .order("joined_at", { ascending: true });

  return NextResponse.json({ room: mapRoomResponse(room, updatedPlayers ?? []) });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured.", code: "SUPABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const { roomCode: rawCode } = await context.params;
  const codeParsed = roomCodeSchema.safeParse(rawCode);
  if (!codeParsed.success) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const body = (await req.json()) as {
    action: "ready" | "kite" | "settings" | "status" | "kick";
    playerId: string;
    isReady?: boolean;
    selectedKite?: string;
    kiteColors?: Record<string, string>;
    kitePattern?: string;
    settings?: unknown;
    status?: string;
    targetPlayerId?: string;
  };

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: room } = await supabase
    .from("game_rooms")
    .select("*")
    .eq("room_code", codeParsed.data)
    .single();

  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  if (body.action === "ready") {
    await supabase
      .from("room_players")
      .update({ is_ready: Boolean(body.isReady) })
      .eq("room_id", room.id)
      .eq("player_id", body.playerId);
  } else if (body.action === "kite" && body.selectedKite) {
    await supabase
      .from("room_players")
      .update({
        selected_kite: body.selectedKite,
        ...(body.kiteColors ? { kite_colors: body.kiteColors } : {}),
        ...(body.kitePattern ? { kite_pattern: body.kitePattern } : {}),
      })
      .eq("room_id", room.id)
      .eq("player_id", body.playerId);
  } else if (body.action === "settings") {
    if (room.host_id !== body.playerId) {
      return NextResponse.json({ error: "Only host can update room settings." }, { status: 403 });
    }
    const parsedSettings = roomSettingsSchema.safeParse(body.settings);
    if (!parsedSettings.success) {
      return NextResponse.json({ error: "Invalid room settings." }, { status: 400 });
    }
    await supabase
      .from("game_rooms")
      .update({
        settings: parsedSettings.data,
        max_players: parsedSettings.data.maxPlayers,
      })
      .eq("id", room.id);
  } else if (body.action === "status" && body.status) {
    if (room.host_id !== body.playerId) {
      return NextResponse.json({ error: "Only host can change match status." }, { status: 403 });
    }
    if (!["waiting", "countdown", "playing", "finished"].includes(body.status)) {
      return NextResponse.json({ error: "Invalid room status." }, { status: 400 });
    }
    await supabase.from("game_rooms").update({ status: body.status }).eq("id", room.id);
  } else if (body.action === "kick" && body.targetPlayerId) {
    if (room.host_id !== body.playerId) {
      return NextResponse.json({ error: "Only host can remove players." }, { status: 403 });
    }
    await supabase
      .from("room_players")
      .delete()
      .eq("room_id", room.id)
      .eq("player_id", body.targetPlayerId);
  }

  const { data: refreshedRoom } = await supabase
    .from("game_rooms")
    .select("*")
    .eq("id", room.id)
    .single();
  const { data: players } = await supabase
    .from("room_players")
    .select("*")
    .eq("room_id", room.id)
    .order("joined_at", { ascending: true });

  return NextResponse.json({
    room: mapRoomResponse(refreshedRoom ?? room, players ?? []),
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: true });
  }

  const { roomCode: rawCode } = await context.params;
  const codeParsed = roomCodeSchema.safeParse(rawCode);
  if (!codeParsed.success) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const playerId = req.nextUrl.searchParams.get("playerId");
  if (!playerId) {
    return NextResponse.json({ error: "playerId required." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: true });

  const { data: room } = await supabase
    .from("game_rooms")
    .select("id")
    .eq("room_code", codeParsed.data)
    .single();

  if (room) {
    await supabase
      .from("room_players")
      .delete()
      .eq("room_id", room.id)
      .eq("player_id", playerId);
  }

  return NextResponse.json({ ok: true });
}
