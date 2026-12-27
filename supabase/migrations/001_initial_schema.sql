-- =============================================================================
-- KAPO! - Realistic 3D Multiplayer Gujarati Kite Flying Game
-- Initial Supabase PostgreSQL Schema Migration
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  username text not null check (char_length(username) between 2 and 18),
  avatar text not null default 'saffron-kite',
  selected_kite text not null default 'classic'
    check (selected_kite in ('classic', 'fighter', 'butterfly', 'traditional', 'premium')),
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles (lower(username));

-- -----------------------------------------------------------------------------
-- 2. GAME ROOMS
-- -----------------------------------------------------------------------------
create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-Z0-9]{6}$'),
  host_id uuid not null,
  status text not null default 'waiting'
    check (status in ('waiting', 'countdown', 'playing', 'finished', 'expired')),
  max_players integer not null default 8 check (max_players between 2 and 8),
  settings jsonb not null default '{
    "mode": "private",
    "maxPlayers": 8,
    "durationSeconds": 300,
    "countdownSeconds": 10,
    "windStrength": "breezy",
    "allowRespawn": false
  }'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours')
);

create index if not exists idx_game_rooms_code on public.game_rooms (room_code);
create index if not exists idx_game_rooms_status_expires on public.game_rooms (status, expires_at);

-- -----------------------------------------------------------------------------
-- 3. ROOM PLAYERS
-- -----------------------------------------------------------------------------
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  player_id uuid not null,
  nickname text not null check (char_length(nickname) between 2 and 18),
  avatar text not null default 'saffron-kite',
  selected_kite text not null default 'classic'
    check (selected_kite in ('classic', 'fighter', 'butterfly', 'traditional', 'premium')),
  kite_colors jsonb not null default '{"primary":"#FF6B1A","secondary":"#FFC933","accent":"#0B1D3A","tail":"#FF6B1A"}'::jsonb,
  kite_pattern text not null default 'diamond'
    check (kite_pattern in ('diamond', 'stripe', 'sunburst', 'checker', 'mandala')),
  is_ready boolean not null default false,
  anchor_index integer not null default 0 check (anchor_index between 0 and 7),
  joined_at timestamptz not null default now(),
  unique (room_id, player_id)
);

create index if not exists idx_room_players_room_id on public.room_players (room_id);
create index if not exists idx_room_players_player_id on public.room_players (player_id);

-- -----------------------------------------------------------------------------
-- 4. MATCHES
-- -----------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.game_rooms(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'playing'
    check (status in ('playing', 'completed', 'aborted')),
  winner_id uuid,
  settings jsonb not null default '{}'::jsonb
);

create index if not exists idx_matches_room_id on public.matches (room_id);
create index if not exists idx_matches_started_at on public.matches (started_at desc);

-- -----------------------------------------------------------------------------
-- 5. MATCH RESULTS
-- -----------------------------------------------------------------------------
create table if not exists public.match_results (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null,
  nickname text not null check (char_length(nickname) between 2 and 18),
  score integer not null check (score >= 0 and score <= 10000),
  cuts integer not null check (cuts >= 0 and cuts <= 50),
  survival_time integer not null check (survival_time >= 0 and survival_time <= 1800),
  placement integer not null check (placement between 1 and 8),
  created_at timestamptz not null default now(),
  unique (match_id, player_id)
);

create index if not exists idx_match_results_match_id on public.match_results (match_id);
create index if not exists idx_match_results_player_id on public.match_results (player_id);

-- -----------------------------------------------------------------------------
-- 6. LEADERBOARD (Updated ONLY by trusted server / Edge Function / RPC)
-- -----------------------------------------------------------------------------
create table if not exists public.leaderboard (
  player_id uuid primary key,
  username text not null check (char_length(username) between 2 and 18),
  avatar text not null default 'saffron-kite',
  total_wins integer not null default 0 check (total_wins >= 0),
  total_cuts integer not null default 0 check (total_cuts >= 0),
  total_score integer not null default 0 check (total_score >= 0),
  total_matches integer not null default 0 check (total_matches >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_score on public.leaderboard (total_score desc, total_wins desc);

-- -----------------------------------------------------------------------------
-- 7. TRUSTED FUNCTIONS (Room cleanup, ownership transfer, match recording)
-- -----------------------------------------------------------------------------
create or replace function public.cleanup_expired_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_count integer;
begin
  delete from public.game_rooms
  where expires_at < now()
     or (status = 'waiting' and id not in (select distinct room_id from public.room_players) and created_at < now() - interval '15 minutes');
  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;

create or replace function public.transfer_room_host_if_needed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_host uuid;
  next_host uuid;
begin
  select host_id into current_host from public.game_rooms where id = old.room_id;
  if current_host = old.player_id then
    select player_id into next_host
    from public.room_players
    where room_id = old.room_id
    order by joined_at asc
    limit 1;

    if next_host is not null then
      update public.game_rooms set host_id = next_host where id = old.room_id;
    else
      update public.game_rooms set status = 'expired', expires_at = now() where id = old.room_id;
    end if;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_transfer_host_on_leave on public.room_players;
create trigger trg_transfer_host_on_leave
after delete on public.room_players
for each row execute function public.transfer_room_host_if_needed();

-- Atomic trusted leaderboard increment invoked by service_role only
create or replace function public.record_leaderboard_delta(
  p_player_id uuid,
  p_username text,
  p_avatar text,
  p_score integer,
  p_cuts integer,
  p_won boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.leaderboard (player_id, username, avatar, total_wins, total_cuts, total_score, total_matches, updated_at)
  values (
    p_player_id,
    p_username,
    coalesce(p_avatar, 'saffron-kite'),
    case when p_won then 1 else 0 end,
    greatest(0, p_cuts),
    greatest(0, p_score),
    1,
    now()
  )
  on conflict (player_id) do update set
    username = excluded.username,
    avatar = excluded.avatar,
    total_wins = public.leaderboard.total_wins + excluded.total_wins,
    total_cuts = public.leaderboard.total_cuts + excluded.total_cuts,
    total_score = public.leaderboard.total_score + excluded.total_score,
    total_matches = public.leaderboard.total_matches + 1,
    updated_at = now();
end;
$$;

revoke execute on function public.record_leaderboard_delta(uuid, text, text, integer, integer, boolean) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS)
-- Note: Server route handlers & Edge Functions use service_role for mutations
-- that must be validated (room membership, match scoring, leaderboard writes).
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.game_rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.matches enable row level security;
alter table public.match_results enable row level security;
alter table public.leaderboard enable row level security;

-- Public read access for active rooms, room rosters, completed matches & leaderboard
create policy "Public can read active rooms"
  on public.game_rooms for select
  using (status <> 'expired' and expires_at > now());

create policy "Public can read room players"
  on public.room_players for select
  using (true);

create policy "Public can read leaderboard"
  on public.leaderboard for select
  using (true);

create policy "Public can read match results"
  on public.match_results for select
  using (true);

create policy "Public can read matches"
  on public.matches for select
  using (true);

create policy "Users can read own profile or public profiles"
  on public.profiles for select
  using (true);

-- Authenticated users may update only their own profile
create policy "Authenticated users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Authenticated users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Explicitly deny direct client inserts/updates on sensitive scoring & leaderboard tables
-- (Only service_role inside API routes / Edge Functions can write match results & leaderboard)
