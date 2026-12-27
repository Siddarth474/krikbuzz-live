# Krikbuzz Live — Architecture

Krikbuzz Live is a **modular monolith** backed by a single PostgreSQL database (used for both Prisma application tables and BullMQ v6 job queues), an Express + Socket.IO server, and a Next.js App Router frontend.

---

## 1. High-Level System Diagram

```mermaid
flowchart LR
  subgraph Client["Frontend (Next.js App Router)"]
    UI["Dashboard UI (shadcn/ui)"]
    Axios["Axios Client (auto refresh)"]
    SocketClient["useMatchSocket (/ws)"]
  end

  subgraph Server["Backend (Node.js + Express + Socket.IO)"]
    API["REST Modules (auth, matches, predictions, chat, ai, simulator)"]
    WS["Socket.IO Server (/ws)"]
    Sim["Ball Simulator (recursive setTimeout)"]
    Worker["BullMQ Commentary Worker (batch 4 / 10s)"]
  end

  subgraph DB["PostgreSQL (Supabase)"]
    Public["public schema (Prisma ORM)"]
    Queue["bullmq schema (BullMQ v6 LISTEN/NOTIFY)"]
  end

  Gemini["Google Gemini API"]

  UI --> Axios --> API
  UI --> SocketClient <--> WS
  API --> Public
  API --> Gemini
  Sim --> Public
  Sim --> WS
  Sim -. "fire-and-forget enqueue" .-> Queue
  Queue --> Worker
  Worker --> Gemini
  Worker --> Public
  Worker --> WS
```

### Backend Module Layout
```text
backend/src/
├── lib/
│   ├── prisma.ts          # Prisma 7 + @prisma/adapter-pg (Supabase SSL)
│   ├── socket.ts          # Socket.IO server (/ws), replay buffer, room broadcasts
│   ├── bullmq.ts          # PostgreSQL-backed BullMQ queue & enqueue helper
│   └── gemini.ts          # Lazy @google/genai client & env model loader
├── middlewares/
│   ├── authenticate.ts    # JWT cookie / Bearer verification
│   ├── authorize.ts       # Role guard (FAN / ADMIN)
│   ├── chatRateLimit.ts   # 5 msgs / 10s per userId
│   ├── askRateLimit.ts    # 5 questions / min per IP
│   └── errorHandler.ts    # Normalized ApiError + Zod message flattening
└── modules/
    ├── auth/              # signup, login, refresh, logout, me
    ├── matches/           # GET /api/matches, GET /api/matches/:id/balls?since=
    ├── simulator/         # 5-over scripted loop, 15s prediction window, admin controls
    ├── predictions/       # submit, my predictions, scoring, leaderboard
    ├── chat/              # history (latest 30), Gemini moderation + keyword fallback
    ├── ai/                # prompts, MatchFacts aggregator, Ask the Match, batch commentary
    └── queues/            # commentary.worker.ts (4-ball / 10s batching)
```

---

## 2. Key Runtime Flows

### Gap-Free Reconnection Sync (`Join → Buffer → Replay → Flush → Live`)
```mermaid
sequenceDiagram
  participant Client as Fan Client
  participant WS as Socket.IO (/ws)
  participant DB as PostgreSQL
  participant Sim as Ball Simulator

  Client->>WS: Connect ?matchId=demo&since=lastSeq
  WS->>WS: Join room "match:demo" (isSyncing=true, buffer=[])
  WS->>DB: getBallsSince(matchId, since) [ORDER BY seq ASC]
  Sim-->>WS: New live ball arrives mid-query
  WS->>WS: Push ball into per-socket buffer
  DB-->>WS: Missed balls (with Commentary)
  WS->>Client: Emit missed balls in ascending seq
  WS->>WS: Flush buffer (skip seq <= lastSentSeq)
  WS->>Client: Emit live balls directly (isSyncing=false)
```

### Over Prediction Lifecycle
```mermaid
stateDiagram-v2
  [*] --> OPEN: Cycle start (Over 0) or Over complete
  OPEN --> LOCKED: 15s timer expires (emit prediction:locked)
  LOCKED --> BOWLING: Resume 3s ball ticks
  BOWLING --> SCORED: 6th legal ball finishes over
  SCORED --> OPEN: Emit prediction:scored + leaderboard:update
```

---

## 3. Data Model

```mermaid
erDiagram
  User ||--o{ RefreshToken : has
  User ||--o{ Prediction : submits
  User ||--o{ ChatMessage : sends
  Match ||--o{ Ball : contains
  Match ||--o{ Prediction : tracks
  Match ||--o{ ChatMessage : hosts
  Ball ||--o| Commentary : has

  User {
    uuid id PK
    string name
    string email UK
    string password
    Role role "FAN | ADMIN"
    datetime createdAt
  }
  RefreshToken {
    uuid id PK
    string token UK
    uuid userId FK
    datetime expiresAt
    boolean revoked
  }
  Match {
    string id PK "e.g. demo"
    string teamA
    string teamB
    MatchStatus status
    int currentSeq
    int currentCycle
    int cycleStartSeq
    int currentInnings
    int totalRuns
    int wickets
    int legalBalls
    PredictionStatus predictionStatus
    datetime predictionLocksAt
  }
  Ball {
    uuid id PK
    string matchId FK
    int seq "unique(matchId, seq)"
    int cycle
    int overNumber
    int ballNumber
    string batterName
    string bowlerName
    int batterRuns
    int extras
    int totalRuns
    boolean isWicket
    boolean isLegal
    datetime createdAt
  }
  Commentary {
    uuid id PK
    uuid ballId FK "unique"
    string content "nullable"
    CommentaryStatus status "PENDING | GENERATED | FAILED"
    datetime generatedAt
  }
  Prediction {
    uuid id PK
    uuid userId FK
    string matchId FK
    int cycle
    int innings
    int overNumber
    PredictionBucket predictedBucket "ZERO_TO_FIVE | SIX_TO_TEN | ELEVEN_PLUS"
    int points "nullable (null=pending, 0/3/10)"
  }
  ChatMessage {
    uuid id PK
    uuid userId FK
    string matchId FK
    string message "varchar(500)"
    datetime createdAt
  }
```

### Key Integrity Constraints
- **`Ball @@unique([matchId, seq])`** — guarantees strictly unique, incrementing sequence numbers per match and fast `seq > since` replay queries.
- **`Prediction @@unique([userId, matchId, cycle, innings, overNumber])`** — enforces one prediction per user per over at the database level (mapped from `P2002` to `HTTP 409`).
- **`Commentary.ballId @unique`** — keeps `Ball` rows completely immutable while async commentary transitions `PENDING → GENERATED | FAILED`.
- **`Match.cycleStartSeq`** — lets clients replay only the **current cycle's** deliveries on page load without fetching older cycles.

---

## 4. Key Trade-offs & Design Decisions

| Decision | Trade-off Chosen | Why |
| --- | --- | --- |
| **BullMQ v6 on PostgreSQL (`schema: "bullmq"`)** instead of Redis | Slightly higher DB connection usage (requires Session Pooler port `5432` for `LISTEN`/`NOTIFY`) | Eliminates managing a separate Redis instance for the MVP while keeping queues isolated from Prisma's `public` schema. |
| **4-ball / 10s batching for AI commentary** instead of 1 request per ball | Adds up to ~10s latency before commentary appears | Cuts Gemini API calls by **4×** (~4–5 RPM vs ~16–20 RPM), allowing real AI commentary for **every ball** on the free tier. |
| **Separate `Commentary` table** instead of column on `Ball` | One extra `include` join on replay | Preserves strict `Ball` immutability and cleanly models `PENDING` / `GENERATED` / `FAILED` states. |
| **Keep previous-cycle `Ball` & `Commentary` rows** | Gradual storage growth over very long runtimes | Rows are tiny (~150 bytes each), avoids race conditions with in-flight commentary batches during rollover, and preserves history. |
| **Pre-computed `MatchFacts` + compact `balls` array** for Ask the Match | Slightly larger prompt (~1.5–10 KB up to 30 overs) | Zero hallucinated math on common stats while still answering arbitrary custom delivery/matchup questions without building SQL tool-calling. |
| **In-memory `express-rate-limit`** instead of Redis | State resets on restart; single-instance only | Zero extra infrastructure for the MVP while accurately enforcing `5 msgs / 10s` per `userId` and `5 Q/min` per IP. |
| **Keyword fallback for chat moderation** on Gemini outage | Less nuanced than Gemini | Ensures abusive English/Hinglish profanity isn't blindly persisted if Gemini times out or fails. |
| **Socket.IO at `path: "/ws"`** | Requires `socket.io-client` (not raw `new WebSocket`) | Gives built-in rooms, automatic reconnection, and reliable transport fallback out of the box. |
| **Recursive `setTimeout` instead of `setInterval`** | Slight drift of transaction duration per tick | Prevents overlapping DB transactions and duplicate `seq` collisions under slow database latency. |
