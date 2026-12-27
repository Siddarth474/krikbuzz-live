# Krikbuzz Live — Real-Time Cricket Match Center with AI

A full-stack, mobile-first real-time cricket match application featuring a continuously looping demo match simulator, ball-by-ball Socket.IO streaming with gap-free reconnection sync, over predictions with a live leaderboard, AI-moderated fan chat, batched async AI ball commentary, and grounded **Ask the Match** Q&A.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, Axios, Socket.IO Client
- **Backend:** Node.js, Express 5, TypeScript, Socket.IO, Zod, `express-rate-limit`, `bcryptjs`, JWT cookies
- **Database:** PostgreSQL (Supabase compatible) with Prisma ORM 7 (`@prisma/adapter-pg`)
- **Queue & Workers:** BullMQ v6 with **native PostgreSQL backend** (`createPostgresBackend`, isolated in the `bullmq` schema — no Redis required)
- **AI:** Google Gemini API (`@google/genai`) with Zod-validated structured JSON outputs

---

## Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 13+ (or a Supabase project using the **Session Pooler** URI on port `5432`, required for BullMQ `LISTEN`/`NOTIFY`)
- A Google Gemini API key

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # or create backend/.env using the template below
npm run prisma:generate
npm run prisma:migrate
npm run seed           # creates the default ADMIN user
npm run dev
```

Available backend scripts:
- `npm run dev` — start Express + Socket.IO + simulator + BullMQ commentary worker
- `npm run build` — compile TypeScript into `dist/`
- `npm run start` — run compiled production build (`node dist/src/server.js`)
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — `eslint src`
- `npm run seed` — seed/upsert the `ADMIN` account (`prisma/seed.ts`)
- `npm run prisma:generate` / `prisma:migrate` / `prisma:studio`

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env   # or create frontend/.env using the template below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/dashboard`).

---

## `.env.example`

### `backend/.env`
```env
# Use Supabase Session Pooler (port 5432, IPv4-compatible, supports LISTEN/NOTIFY)
DATABASE_URL="postgresql://postgres.<project-ref>:<PASSWORD>@aws-0-<region>.pooler.supabase.com:5432/postgres"

PORT=5000
FRONTEND_URL=http://localhost:3000

# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_ACCESS_SECRET=your_access_secret_hex
JWT_ACCESS_SECRET_EXPIRY=15m
JWT_REFRESH_SECRET=your_refresh_secret_hex
JWT_REFRESH_SECRET_EXPIRY=7d
NODE_ENV=development

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.1-flash-lite

# Optional admin seed overrides (defaults shown below)
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@krikbuzz.live
ADMIN_PASSWORD=Admin@123
```

### `frontend/.env`
```env
# Do NOT append /api — services already prefix /api/... and Socket.IO connects to the origin
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
```

---

## Test Logins

| Role | Email | Password | How to get |
| --- | --- | --- | --- |
| **ADMIN** | `admin@krikbuzz.live` | `Admin@123` | Run `npm run seed` inside `backend/` (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| **FAN** | `user1@mail.com` | `12345678` | Pre-created test fan (or register any new account via `/signup`) |

---

## Feature Status

| Feature | Status | Notes |
| --- | --- | --- |
| Auth & Roles (`FAN`, `ADMIN`) | Done | Signup, login, refresh token rotation, server-side logout, `GET /api/auth/me`, Next.js 16 `proxy.ts` redirect on `/login` & `/signup`. *(Note: `app.use("/api/simulator", simulatorRouter)` is commented out in `backend/src/server.ts` — uncomment to enable admin simulator endpoints.)* |
| Live Match & Ball Simulator | Done | Always-live `demo` match, 5-over scripted loop ticking every `3s`, atomic `prisma.$transaction`, `cycleStartSeq` tracking, accurate legal-ball `overs` & `runRate`. |
| Real-Time Streaming & Reconnection | Done | Socket.IO at `path: "/ws"` (`?matchId=<id>&since=<seq>`). Gap-free **Join → Buffer → Replay → Flush → Live** sync; client tracks `lastSeqRef` and deduplicates by `seq`. |
| Over Predictions & Live Leaderboard | Done | 15s `OPEN` window before Over 0 and after every completed over; auto-locks & resumes ticks; restart-safe. One prediction per user per over (`409` on duplicate). Scoring: `10` exact / `3` adjacent / `0` otherwise (`0-5`, `6-10`, `11+`). Live `leaderboard:update`. |
| Fan Chat, Rate Limit & AI Moderation | Done | Latest 30 approved messages via `GET`, `POST /api/matches/:id/chat { text }`, live `"chat:message"`. Rate limit: `5 msgs / 10s` per `userId` (`429`). Gemini + Zod moderation with English/Hinglish keyword fallback (`422` on block, never saved/broadcast). |
| AI Ball Commentary (Async) | Done | BullMQ (PostgreSQL backend) batches **4 balls** (or flushes after `10s`) into one Gemini request using only ball data. Never blocks the live feed. Persisted in `Commentary` (`PENDING` → `GENERATED` / `FAILED`), broadcast via `"ball:commentary"`, included in replay. |
| Ask the Match (AI Q&A) | Done | Public `POST /api/matches/:id/ask { question }` (`5 req/min/IP`). Pre-computed `MatchFacts` + compact current-cycle `balls` array; strict grounding & refusal prompt; returns `503` on AI failure. |
| Responsive UI & Accessibility | Done | Mobile-first shadcn UI, loading skeleton, empty states, inline errors, live/reconnecting status, `Enter`/`Shift+Enter`, `aria-label`, `aria-live`, `aria-pressed`, `role="alert"` / `role="status"`. |

---

## API & Socket.IO Reference

### REST Endpoints
- **Auth:** `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Matches:** `GET /api/matches`, `GET /api/matches/:id/balls?since=<seq>`
- **Simulator (Admin):** `POST /api/simulator/start`, `POST /api/simulator/pause`, `POST /api/simulator/reset`
- **Predictions:** `POST /api/matches/:id/predictions`, `GET /api/matches/:id/predictions/me`, `GET /api/matches/:id/leaderboard`
- **Chat:** `GET /api/matches/:id/chat`, `POST /api/matches/:id/chat`
- **AI:** `POST /api/matches/:id/ask`
- **Health:** `GET /health`

### Socket.IO Events (`path: "/ws"`, query: `matchId`, `since`)
- `ball` — flat `{ type: "ball", ...ball }`
- `ball:commentary` — `{ ballId, matchId, seq, content, status, generatedAt }`
- `prediction:open` — `{ matchId, cycle, innings, overNumber, locksAt }`
- `prediction:locked` — `{ matchId, cycle, innings, overNumber }`
- `prediction:scored` — `{ matchId, cycle, innings, overNumber, actualRuns, actualBucket, scoredCount }`
- `leaderboard:update` — `{ matchId, entries }`
- `chat:message` — `{ id, matchId, userId, userName, text, createdAt }`

---

## AI Usage Log

### 1. Development Assistance (Antigravity)
Summary of how AI was used to plan, implement, debug, and review this project:

| Area | What AI Helped With | Key Human Decisions / Corrections |
| --- | --- | --- |
| **Auth & Roles** | Express auth module (object-based `authServices` / `authControllers`), JWT cookies + refresh rotation, server-side `logout`, `/api/auth/me`, Next.js 16 `proxy.ts`, admin seed script | Fixed TypeScript `expiresIn` typing (`SignOptions["expiresIn"]`), normalized Zod error output in `errorHandler.ts`, switched logout from client-only to DB revocation + cookie clearing |
| **Database & Setup** | Prisma schema conversion (`User`, `RefreshToken`, `Match`, `Ball`, `Prediction`, `ChatMessage`, `Commentary`) | Diagnosed Supabase IPv6/IPv4 Session Pooler (`5432`), TLS `rejectUnauthorized: false` for `@prisma/adapter-pg`, and recovered partial `Commentary` migration without resetting DB |
| **Ball Simulator & Matches API** | Option A scripted 5-over loop using recursive `setTimeout`, `prisma.$transaction`, `GET /api/matches`, `GET /api/matches/:id/balls?since=` | Chose to retain `Ball` rows across loops using `currentCycle` / `cycle` and added `cycleStartSeq` to replay only current-cycle balls |
| **Real-Time Sync (Socket.IO)** | `/ws` server with `Join → Buffer → Replay → Flush → Live` sync, `useMatchSocket` hook with `lastSeqRef` + `seenSeqRef` | Fixed trailing `/api` in `NEXT_PUBLIC_BACKEND_URL` being parsed as a Socket.IO namespace by extracting `new URL(url).origin` |
| **Predictions & Leaderboard** | 15s `OPEN` window, automatic lock & score (`10`/`3`/`0`), restart recovery, live leaderboard API & UI | Opened prediction window for Over 0 as well; placed UI inside the **Predictions** tab instead of a modal dialog |
| **Fan Chat & Moderation** | Per-user `express-rate-limit` (`5 / 10s`), Gemini structured JSON + Zod (`422` block), latest-30 history, shadcn `Textarea` chat tab with unread dot | Added English/Hinglish keyword fallback when Gemini is unavailable; used inline API error + `Sign in` link on `401` |
| **AI Commentary & Ask the Match** | BullMQ v6 PostgreSQL backend (`schema: "bullmq"`), 4-ball / 10s batching, `MatchFacts` + compact `balls` context, centralized prompts in `prompt.ts`, `z.toJSONSchema()` | Chose batching over big-moments-only to generate commentary for **every ball** under Gemini free-tier RPM limits; chose `FAILED` (`content: null`) over storing fake fallback text |
| **Frontend Polish & Verification** | Mobile-first shadcn dashboard, inline `AI COMMENTARY` highlights, `ScoreboardCard` & `BallByBallFeed` mobile spacing, `DashboardHeader` dropdown + `/api/auth/me` | Fixed self-referential `--font-sans` bug in `globals.css` and Next.js 16 `cacheComponents` redirect issue (`next.config.ts`) |

### 2. Runtime AI Usage (Gemini API)
All Gemini system instructions live in [`backend/src/modules/ai/prompt.ts`](backend/src/modules/ai/prompt.ts). The SDK client is centralized in [`backend/src/lib/gemini.ts`](backend/src/lib/gemini.ts) and strictly reads `GEMINI_API_KEY` and `GEMINI_MODEL` from `.env`.

| Feature | Trigger | Input Given to Gemini | Validation & Safeguards | Failure Fallback |
| --- | --- | --- | --- | --- |
| **Chat Moderation** | Sync on `POST /api/matches/:id/chat` | Single user message (`1–500` chars) | Structured JSON (`z.toJSONSchema(moderationResultSchema)`), `5s` timeout, `5 msgs / 10s` per user rate limit | English + Hinglish keyword blocklist (never lets unmoderated text bypass blindly) |
| **Ball Commentary** | Async via BullMQ worker (`4` balls or `10s` flush) | Only each ball's own fields (`over`, `batter`, `bowler`, `batterRuns`, `extras`, `totalRuns`, `isWicket`, `isLegal`) | Structured JSON (`z.toJSONSchema(batchCommentaryResponseSchema)`), `8s` timeout, `2` batch attempts | Marks `Commentary.status = FAILED`, `content: null` (UI shows subtle unavailable message; never blocks live feed) |
| **Ask the Match** | Sync on `POST /api/matches/:id/ask` | Pre-computed `MatchFacts` JSON + compact current-cycle `balls` array + user `question` | Strict grounding prompt (refuses out-of-data questions), `8s` timeout, `5 req/min/IP` rate limit | Returns `HTTP 503` cleanly (never invents stats) |
