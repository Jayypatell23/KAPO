# KAPO! — 3D Multiplayer Gujarati Kite Flying Game

> **"One Sky. Many Fighters. Only One Champion."**

A production-ready, mobile-first 3D multiplayer kite flying and kite fighting game inspired by the **Ahmedabad Uttarayan** festival. Playable directly in Chrome, Safari, Edge, Firefox, Android, and iPhone browsers with no app installation required.

---

## Features

- **Realistic 3D Ahmedabad Sky & Rooftops**: Procedural sky dome shader (Morning, Noon, Golden Hour), drifting clouds, atmospheric fog, 8 signature player launch terraces, Gujarati pol houses, water tanks, festival bunting flags, and distant skyline.
- **5 Traditional Indian Patang Models**: Classic, Fighter, Butterfly, Traditional, and Royal Uttarayan — complete with curved bamboo cross-spar (`kamman`), central spine (`thadda`), animated fluttering tails, and 5 procedural paper patterns.
- **Decoupled Kite Physics Engine**: Pure delta-time simulation (`game/physics/kitePhysics.ts`) modeling wind speed, gusts, turbulence, inertia, drag, banking, string sag, pulling (`khech`), and releasing (`dheel`).
- **Authentic String-Intersection Cutting**: Cuts are evaluated using 3D line-segment distance between manjha strings, combined tension, relative cutting motion, engagement window, and duplicate-event cooldowns (`game/physics/cuttingEngine.ts`).
- **Mobile-First Controls & PWA**: Dedicated mobile landscape layout, multitouch Pointer Events virtual joystick (fixed or floating), large `KHECH` & `DHEEL` thumb buttons, orientation prompt with graceful fallback, adaptive DPR/quality tiers, WebGL fallback, service worker, offline shell, and installable manifest.
- **Real Multiplayer Architecture (Up to 8 Players)**:
  - **Supabase Realtime** Presence & throttled Broadcast (15 Hz) with sequence numbers and snapshot interpolation buffer.
  - **PostgreSQL** schema with RLS, room expiration, automatic host ownership transfer, and atomic leaderboard updates.
  - **Trusted Server Validation** via Next.js Route Handlers (`/api/rooms/*`, `/api/matches/complete`) and Supabase Edge Function (`supabase/functions/validate-match`).
- **Procedural Web Audio Synthesizer**: Original wind ambience, string tension whirr, `KAI PO CHE!` cut snap, falling whistle, festival dhol-inspired pulse, and victory fanfare with zero broken external audio assets.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide React
- **3D Engine**: Three.js, React Three Fiber, `@react-three/drei`
- **State**: Zustand (persisted player identity/settings + live match HUD)
- **Validation**: Zod
- **Backend & Realtime**: Supabase (PostgreSQL + Realtime + Edge Functions)
- **Testing**: Vitest (physics, cutting, validation, sync interpolation) & Playwright (desktop + mobile smoke tests)
- **Hosting**: Vercel Hobby + Supabase Free

---

## Local Development

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Required for | Where to find |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Multiplayer & Leaderboard | Supabase Dashboard → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Multiplayer & Realtime | Supabase Dashboard → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only room & match validation | Supabase Dashboard → Project Settings → API (**never expose to client**) |
| `NEXT_PUBLIC_SITE_URL` | Shareable invite URLs | `http://localhost:3000` (or your Vercel URL) |

> **Note:** Free Flight mode (with clearly labeled AI practice sparring bots) runs immediately even without Supabase credentials. Online Private Rooms, 8-player lobbies, and the Global Leaderboard require valid Supabase credentials and explicitly prompt when unconfigured rather than faking multiplayer.

### 3. Apply the Supabase database migration
In Supabase Dashboard → **SQL Editor**, run:
```sql
supabase/migrations/001_initial_schema.sql
```

(Optional) Deploy the standalone Edge Function for match validation:
```bash
supabase functions deploy validate-match
```

### 4. Run dev server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Verification & Testing

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint
npm run test        # Vitest unit tests (physics, cutting, validation, interpolation)
npm run build       # Production build
npm run test:e2e    # Playwright desktop + mobile smoke tests
```

---

## Deployment (Vercel Hobby + Supabase Free)

1. Push this repository to GitHub.
2. Import the repository in **Vercel**.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SITE_URL` in **Project Settings → Environment Variables**.
4. Deploy. All players (mobile and desktop) share the same live URL.

### Free-Tier Limits & Scaling Notes
- **Supabase Free**: Projects pause after 7 days of inactivity; keep Realtime message rate throttled (already set to 15 Hz in `lib/constants.ts`).
- **Vercel Hobby**: Non-commercial hobby use; serverless functions handle lightweight room/match CRUD only — zero high-frequency movement traffic hits Vercel or PostgreSQL.
- **Future Scaling**: `services/realtimeService.ts` encapsulates room messaging behind a clean interface so it can later be replaced by a dedicated authoritative WebSocket game server (e.g., Colyseus, Geckos.io, or Fly.io Node server) with minimal UI changes.

---

## Controls

| Action | Desktop | Mobile (Landscape) |
| --- | --- | --- |
| Steer Kite | `WASD` or Arrow Keys | Left Virtual Joystick |
| Pull String (`KHECH`) | `Space` | Right `KHECH` button |
| Release String (`DHEEL`) | `Shift` | Right `DHEEL` button |
| Relaunch (Free Flight) | `R` | Reset button |
| Toggle Free Camera | `C` | — |
| Pause | `P` / `Esc` | Pause button |

---

## Security Summary

- Guest sessions use cryptographically generated UUIDs & session tokens stored locally.
- Input validation via Zod on all room, nickname, and match endpoints with profanity/abuse filtering.
- Row Level Security (RLS) enabled on all PostgreSQL tables; client writes to `leaderboard` and `match_results` are blocked.
- Only the room host may finalize a match, and the server recomputes scores from deduplicated cut events passing physics sanity checks.
