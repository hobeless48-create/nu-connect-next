# NU Connect Demo (`NU-Connect-Demo`)

Interactive 3D campus, Grand Hall, and live study-room web application for Naresuan University students and tutors, built around the recovered `nu-connect-mobile` frontend bundle (`assets/index-CeRBcmkp.js`, `assets/index-BJQHbx-I.css`, and 12 `.glb` 3D assets) and extended with a Node.js API/static server, PostgreSQL/Supabase RPC backend, local PGlite demo runner, WebSocket media/movement relays, and client-side PDF whiteboard.

> **Source note:** The frontend scene bundle (`assets/index-CeRBcmkp.js`) is prebuilt/minified. The separate uncompiled 2.5D React/TypeScript prototype lives in `../nu-connect/`.

---

## Requirements

- **Node.js 22** (uses `process.loadEnvFile`, built-in `node:http` / `node:crypto` / `fetch`, and ESM browser modules)
- Install dependencies before running:

```sh
npm ci
```

Runtime dependencies (`@azure/msal-node`, `jose`, `ws`) and dev dependencies (`@electric-sql/pglite`, `@fontsource-variable/noto-sans-thai`) are listed in `package.json`.

---

## Running Locally

### 1. Local Course Demo (`npm run demo`)

```sh
npm run demo
```

Runs `demo.cjs`, which:
- Starts an in-memory `@electric-sql/pglite` database and applies all 7 SQL migrations in `supabase/migrations/`.
- Seeds 6 sample profiles (`ฟ้า`, `เหนือ`, `ต้น`, `มะลิ`, `พิม`, `นนท์`), 4 sample rooms (including one password-protected room using `2468`), sample 24-hour notes, friendships, and chat messages.
- Binds `server.cjs` to `http://127.0.0.1:5198` (override with `PORT`) with `NU_DEMO=1` and `NU_LOCAL_FIXTURES=1`, and attaches the local WebSocket relay (`local-stream.cjs`) at `/realtime/v1/websocket`.

Usage notes:
- Open `http://127.0.0.1:5198/` in two browser profiles/windows to test multi-user flows.
- Open `http://127.0.0.1:5198/?preview` to enter immediately as a pre-seeded sample Tutor (`Sky`) with a Student/Tutor role switch in the membership panel.
- Newly registered demo accounts start with **500 demo coins**, simulated Wallet deposits/withdrawals (`demo` / `extra` banks), and a **Become a Tutor** subscription (**129 coins/month**, auto-renew/cancel).
- All in-memory demo data resets when the server restarts. See `DEMO.md` for additional demo testing notes.

### 2. Hosted / Supabase Server (`npm start` / `npm run dev`)

```sh
npm start
```

Runs `server.cjs` on `PORT` (default `5173`, listening on `0.0.0.0` unless `NU_DEMO=1`). Loads `.env` automatically if present.

Required environment variables for `campus.cjs` / `db.cjs`:
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_PUBLISHABLE_KEY` — Publishable key (must start with `sb_publishable_` to enable Realtime WebSocket lesson/movement streaming)
- `CAMPUS_KEY` — Shared secret key; insert only `sha256(convert_to('<CAMPUS_KEY>', 'UTF8'))` into `nu_campus.access_key` as `bytea` and do not expose `nu_campus` directly via the Data API
- `NU_ORIGIN` — Public origin (defaults to `http://localhost:5173`; sets the `Secure` cookie flag when starting with `https:`)

In hosted mode (`NU_DEMO` unset):
- Database calls go to Supabase RPCs (`/rest/v1/rpc/nu_campus_api`, `nu_friends`, `nu_motion`, `nu_room_feed`).
- Demo wallet/transfer and mock subscribe/cancel endpoints return `403`.
- `vercel.json` and `api/gateway.js` provide Vercel deployment rewrites for `/api/:action`, `/hall/:action`, and `/auth/:action`.

---

## Testing

```sh
npm test
```

Runs five regression test scripts sequentially:
- `node test-auth.cjs` — Verifies Microsoft Entra (`@nu.ac.th`) OAuth PKCE URL generation and RS256 JWT validation rules in `nu-auth.cjs`.
- `node test-walk.cjs` — Verifies Grand Hall walkability, stairs, bridge, 5 collectible stars, and 83 chair positions in `assets/hall.js`.
- `node test-hall.cjs` — Load-tests `hall.cjs` with 100 concurrent clients, 1,000 updates, 101st-client rejection (`409`), slot reuse, seat-claim race conditions, and invalid payload rejection.
- `node test-voice.cjs` — Tests `assets/voice-worklet.js` (`nu-voice` / `nu-speaker`) resampling and jitter-buffered playback at 44.1 kHz and 48 kHz.
- `node test-friends.cjs` — Runs all `supabase/migrations/*.sql` in `@electric-sql/pglite` and verifies access-key isolation, friend lifecycle, notes, room creation/locking/joining/fees/receipts, wallet transfers, file upload/cleanup, and room chat/raise-hand events.

---

## What the Application Does

### Authentication, Profile & Avatar (`campus.cjs`, `assets/campus.js`, `assets/programs.js`, `assets/character.js`)
- Username/password registration and login (`/api/register`, `/api/login`) using PBKDF2-SHA256 (`600,000` iterations) and HMAC-SHA256 signed `HttpOnly` cookies (30-day TTL; `nu_preview_<port>` in demo mode, `nu_guest` otherwise).
- `/auth/*` currently redirects (`302`) to `/?hall`; `nu-auth.cjs` implements Microsoft Entra ID (`@nu.ac.th`) PKCE + JWT verification helpers (requiring `NU_CLIENT_ID` and `NU_CLIENT_SECRET` if re-enabled).
- Student profile onboarding validates display name, full name, 5–15 digit student ID, faculty/department against `assets/programs.js` (undergraduate TCAS program list), and year (`1`–`5`, where `5` represents years 5–8).
- Avatar selection (`0`: เหนือ · ชาย, `1`: มะลิ · หญิง) with outfit customization, breathing idle animation (`resting`), fitting-room camera layer (`fitting`), and 200×200 account portrait capture (`portrait`).

### Grand Hall & Multiplayer Plaza (`/?hall`, `assets/hall.js`, `assets/friends.js`, `assets/movement.js`, `hall.cjs`)
- **3D Grand Hall (`assets/hall.js`)**: Two-level atrium with twin staircases, upper gallery with pinboards, Campus Coffee bar, reading wall, central tree garden, koi pond with curved bridge, cherry trees, conversation nook, **83 seats** (`E` to sit/stand), **5 collectible stars**, and a walkable 8-key **MUSIC WALK** piano stage using Web Audio synthesis.
- **Multiplayer Sync (`assets/friends.js`, `assets/movement.js`)**: Syncs player positions, outfits, and seating via `/api/motion` (`nu_motion`, supporting up to 100 players per zone and expiring stale entries after 12 seconds) paired with transient WebSocket motion broadcasts (`walk` events over `/realtime/v1/websocket`). `hall.cjs` also provides standalone `/hall/sync` and `/hall/leave` endpoints guarded by cookie auth.
- **Social & Discovery (`assets/campus.js`, `assets/social.js`)**: Friend requests/accept/decline/cancel/remove (`nu_friends`), 24-hour status notes (`note`), private direct messages & room invitations (`send`, `reply`, `read`), and room search/creation (`create`, `rooms`, `join`).

### Study Room, Live Relay & PDF Whiteboard (`/?room&id=<uuid>`, `classroom.js`, `lesson.js`, `notebook.js`, `assets/lesson-stream.js`, `assets/voice-worklet.js`, `assets/room-chat.js`, `app-share.js`)
- **Room Lifecycle & Materials**: Supports `prepare` and `ongoing` phases (`start`), room locking (`lock`), fee charging (`nu_campus.charge` + `receipts`), up to 8 uploaded study files per room (2 MB limit per file for `.pdf`, `.pptx`, `.docx`, `.xlsx`, `.png`, `.jpg`, `.jpeg`), and automatic deletion of stored file contents on room close while retaining filenames in `nu_campus.file_log`.
- **Signed Media Relay (`assets/lesson-stream.js`, `assets/voice-worklet.js`, `local-stream.cjs`)**: Tutor generates an ephemeral ECDSA P-256/SHA-256 keypair (`#watch=relay.<pubkey>`), signs JPEG board/screen frames and 24 kHz mono PCM audio packets (`AudioWorklet` processors `nu-voice` and `nu-speaker`), and broadcasts them over WebSockets (`/realtime/v1/websocket`). Includes PeerJS (`assets/peer.js`) WebRTC fallback and Jitsi Meet app-share (`#class=NUStudy...` in `app-share.js`).
- **PDF Whiteboard (`notebook.js`, `assets/pdf/`)**: Renders unencrypted PDFs locally in the tutor's browser via PDF.js (`pdf.min.mjs`, `pdf.worker.min.mjs`, CJK `cmaps/`, `standard_fonts/`, `wasm/`). Supports zoom (`100%`–`500%` and pinch-to-zoom), pan, pen/highlighter/eraser, undo/redo, and stylus-only mode (`เฉพาะปากกา`). Original PDF files stay on the tutor's device; only rendered viewport frames and ink strokes are shared. Ink strokes remain in memory until the PDF, board, or room is closed or reloaded.
- **In-Room Chat & Raise Hand (`assets/room-chat.js`, `nu_room_feed`)**: Temporary ephemeral room chat (messages fade out based on grapheme length with a 1-second minimum) and student Raise Hand (`✋ ยกมือ`) with a 5-second cooldown and host notification chime.

---

## Project Layout

```text
NU-Connect-Demo/
├── server.cjs                  # HTTP server + static asset allowlist + local WS attachment
├── demo.cjs                    # In-memory PGlite demo bootstrapper + sample fixtures (port 5198)
├── local-stream.cjs            # Local WebSocket relay matching Supabase Realtime broadcast format
├── campus.cjs                  # /api/* auth, profile, wallet, rooms, motion, feed & friend handlers
├── db.cjs                      # Supabase PostgREST RPC client (nu_campus_api, nu_friends, nu_motion, nu_room_feed)
├── hall.cjs                    # In-memory Grand Hall seat/position handler (/hall/sync, /hall/leave)
├── nu-auth.cjs                 # Microsoft Entra (@nu.ac.th) OAuth PKCE & JWT verification helper
├── api/gateway.js              # Vercel serverless entrypoint for /api/*, /hall/*, /auth/*
├── vercel.json                 # Vercel routing and static build command
├── index.html                  # App shell loading PeerJS, campus.js, and CSS bundles
├── classroom.js                # 3D Study Room geometry, walk bounds, and 6 table seats
├── lesson.js                   # Seat interaction, whiteboard dialog, PeerJS/relay/app-share orchestration
├── lesson.css                  # Classroom/whiteboard UI styles
├── notebook.js                 # Local PDF.js viewer, zoom/pan, and ink annotation engine
├── app-share.js                # Jitsi Meet external tablet/mobile screen-share integration
├── assets/
│   ├── index-CeRBcmkp.js       # Recovered minified Three.js/app runtime bundle
│   ├── index-BJQHbx-I.css      # Recovered base stylesheet
│   ├── *.glb                   # 12 3D campus/character/prop models
│   ├── campus.js / campus.css  # Account, wallet, membership, rooms, notes, inbox & dock UI
│   ├── hall.js                 # Grand Hall 3D layout, seats, piano keys, koi pond, stars
│   ├── friends.js              # Zone presence polling, interpolation, player tags & cloning
│   ├── movement.js             # Transient WebSocket movement broadcaster/receiver
│   ├── lesson-stream.js        # ECDSA-signed WebSocket board + voice stream client
│   ├── voice-worklet.js        # 24 kHz PCM capture & jitter-buffered playback AudioWorklets
│   ├── room-chat.js            # Ephemeral room chat and Raise Hand UI
│   ├── room-controls.js        # Dropdown positioning, pinch gesture, and study-mode dock menu
│   ├── character.js            # Breathing idle animation, portrait snapshot & fitting layer
│   ├── social.js               # Friends list, profile card & friend requests panel
│   ├── programs.js             # Naresuan University faculty & department catalog
│   ├── confirm.js              # Accessible confirmation/link dialog helper
│   ├── motion.js / motion.css  # UI ripple, button & panel transition animations
│   ├── face-0..3.png           # Sample user portraits
│   ├── thai.woff2              # Noto Sans Thai variable font + Noto-LICENSE.txt
│   ├── demo.pdf                # Sample 2-page PDF
│   ├── peer.js                 # PeerJS 1.5.5 library + peer-LICENSE.txt
│   └── pdf/                    # PDF.js runtime, worker, cmaps, standard fonts & wasm
├── supabase/migrations/
│   ├── 202612190001_nu_campus_backend.sql
│   ├── 202612190002_shared_avatar_motion.sql
│   ├── 202612190003_friends.sql
│   ├── 202612190004_notes_rooms.sql
│   ├── 202612190005_courses.sql
│   ├── 202612190006_membership.sql
│   └── 202612190007_room_feed.sql
├── test-auth.cjs
├── test-walk.cjs
├── test-hall.cjs
├── test-voice.cjs
└── test-friends.cjs
```
