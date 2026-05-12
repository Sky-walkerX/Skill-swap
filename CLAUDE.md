# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Orientation

**Read `architecture.md` (repo root) first.** It is the authoritative map of services, layering, routes, runtime flows, and a "Where To Change What" playbook. `.github/copilot-instructions.md` covers the same ground tersely. This file only adds what those don't, or what has drifted since they were written.

SkillSwap is a monorepo with two deployable apps:

- `backend/skillswap/` — Go 1.25 / Gin / GORM / PostgreSQL REST API + WebSocket server (port 8080)
- `frontend/` — Next.js 15 App Router, React 19, TypeScript, Tailwind v4, TanStack Query (port 3000)

## Commands

### Backend (`backend/skillswap/`)

```bash
go build ./...
go test ./...
go test ./internal/app/service -run TestSendMessage       # single test (or -run TestSetE2EEKeys)
go vet ./...                                               # no separate linter; rely on vet + gofmt
go run ./cmd/server                                        # needs DATABASE_URL + JWT_SECRET (see README)
```

Tests are sparse — only E2EE units exist (`internal/app/service/*_e2ee_test.go`).

### Frontend (`frontend/`)

```bash
npm run dev            # next dev --turbopack
npm run build          # next build
npm run lint           # next lint (ESLint 9 + eslint-config-next)
npm run test           # vitest run (node env per vitest.config.ts; matches src/**/*.test.ts)
npx vitest run src/lib/e2ee/crypto.test.ts                 # single test file
npm run format         # prettier . --write
```

### Full stack

```bash
docker compose up -d --build                       # db + backend + frontend; backend auto-migrates on boot
docker compose --profile seed up db-seed           # load backend/skillswap/seeds/mock_data.sql
docker compose down -v                             # stop AND wipe postgres_data + uploads_data volumes
```

## Architecture (the parts that span files)

**Backend layering is strict:** `internal/router/*_routes.go` → `internal/<domain>/handler.go` → `internal/app/service/*.go` → `internal/app/repository/*.go` → `internal/model/*.go`. Do not call repositories from handlers. Each product domain has both a top-level package (`internal/auth`, `internal/chat`, `internal/cohort`, `internal/qa`, `internal/session`, `internal/moderation`, ...) holding its handler, and a matching `*_service.go` under `internal/app/service`. Note: `architecture.md` predates the `cohort`, `qa`, `session`, and `moderation` domains and the rooms / voice-note features — trust the code over the doc for those.

**API base prefix is `/api/v1`.** WebSocket lives at `/api/v1/ws?token=...`.

**Realtime:** `internal/chat/hub.go` maps `user_id → set of connections` (multi-tab supported). `ws_handler` validates the JWT + participant membership, persists via `ChatService`, then broadcasts through the hub. Slow clients are dropped when their buffers fill.

**Frontend REST goes through one client:** `frontend/src/lib/api.ts` (`apiRequest` wrapper) injects the token, auto-refreshes once on 401, then clears auth and redirects to signin. **Never call `fetch` directly** for backend endpoints — extend the per-domain client objects exported from this file. Chat is split across several (`conversations`, `messages`, `chatImages`, `chatAudio`, `chatUnread`) and E2EE lives in `e2eeKeys`; others include `auth`, `users`, `skills`, `swaps`, `ratings`, `notifications`, `availability`, `files`, `video`, `moderation`, `sessions`, `cohorts`, `questions`, `answers`, `votes`.

**Frontend WebSocket is a single tab-wide singleton** (`frontend/src/lib/websocket.ts`) with exponential reconnect (cap 30s), pub/sub dispatch, and fresh-token URL rebuild on reconnect.

**Trusted identity comes from the JWT, not localStorage:** `useAuth` decodes the signed JWT payload for `user_id`/`email`. The localStorage `user` object is display cache only — never use it for authorization.

## Conventions & gotchas

- **Migrations have two sources; runtime wins.** SQL files live in `backend/skillswap/migrations/` (with duplicate `005_*`/`006_*` prefixes), but the active path on startup is `database.Migrate` in `internal/database/database.go` (existence checks + ad-hoc SQL). Change schema in **both**, and treat `database.go` as the source of truth for what auto-applies.
- **Swap completion needs both flags.** A swap becomes `completed` only when `requester_completed` and `responder_completed` are both set — logic lives in `chat_service.go`, not `swap_service.go`.
- **One conversation per swap:** `conversations.swap_id` is unique. Conversations are auto-created on swap acceptance (best-effort) or lazily on first chat open.
- **Unread counts are computed**, not stored: `messages.created_at > message_read_status.last_read_at`.
- **Chat images/audio can exist before being linked to a message** and are attached later by `message_id`. The public chat-image endpoint is intentionally unauthenticated and relies on UUID entropy.
- **Rate limiting is in-memory and per-process** (auth: strict per-IP; chat send/image: per-user). It resets on restart and does not coordinate across instances.
- **WebSocket `CheckOrigin` returns `true` by design** — auth is token-based. Don't "fix" it without adding real origin validation.
- **E2EE is client-side only.** Keys live in IndexedDB; the server stores public keys + a password-encrypted private-key backup and treats encrypted bodies as opaque ciphertext. Never add server-side decryption. See `frontend/src/lib/e2ee/{keys,crypto,backup,init}.ts`.
- **Chat HTML is DOMPurify-sanitized client-side.** Preserve sanitization when touching `ChatWindow`/`ChatInput`.
- **Notifications: create the in-app row first.** Email fan-out via Resend is best-effort and async (goroutine) — never block a request handler on email.
- **Video tokens** (`video_service.go`) use a deterministic room name from the conversation ID, but participant authorization at the handler boundary is weak. If you touch this path, add the participant check.

## Frontend design

For any UI generation, refactor, or visual polish, **invoke the `frontend-design` skill** rather than free-styling — it carries the project's visual language. The **source of truth for design tokens is `frontend/src/app/globals.css`**: the live system is **"Cobalt & Citron on cream paper"** (cobalt `--primary`, citron `--accent` for interactive states only, warm-cream `--background`, cobalt-tinted ink), fonts Geist Sans + Instrument Serif (`font-serif` for editorial headings), pill `rounded-full` buttons. Match `ui/` primitives (`button`, `badge`, `card`, `tabs`, `skeleton`, …) and the Tailwind v4 semantic classes. Note: the older `.impeccable.md` brief (sage/terracotta/amber) is **stale** — trust `globals.css`. Prettier config is tabs (width 4), single quotes, no trailing commas; some older files (`ChatWindow`, `VideoCall`) predate it.

## Feature wiring status (frontend vs backend)

Several backend domains were built API-first; not all have UI yet. **Wired end-to-end:** auth, profile, skills, swaps, chat (+images/audio/E2EE), video, ratings, notifications, moderation, availability (read), **swap sessions**, **cohorts/rooms**, and **Q&A**. Before assuming a feature is "missing," check whether it's backend-only.

**Cohorts & Rooms UI** lives at `/cohorts` (list with Cohorts/Rooms tabs + skill/open-seats filters) and `/cohorts/[id]` (members, join/leave, host-only schedule + remove-member, sessions with a ±15min live-join window). Components in `frontend/src/components/cohorts/`; the live call reuses LiveKit via `CohortCall` (token from `cohorts.joinToken`, parallel to chat's `VideoCall`).

**Q&A UI** lives at `/questions` (list with search + skill filter) and `/questions/[id]` (vote, post/edit/delete answers, asker-accept). Components in `frontend/src/components/qa/`. Note: vote endpoints don't expose per-user vote state, so `VoteButton` highlights only votes cast in the current session.

Shared primitives added for these: `ui/modal.tsx` (no Radix Dialog in the project) and `ui/skill-select.tsx` (native select from the skills catalogue).

**Swap Sessions UI** lives in the conversation view: `ChatWindow` opens a right slide-over `SessionsDrawer` (`frontend/src/components/sessions/`) to propose/accept/cancel/complete sessions and edit shared prep notes (optimistic-concurrency via `If-Match` → 409 → reload prompt). Pure action-gating logic is in `frontend/src/lib/sessionActions.ts` (the one piece with a unit test). Calendar export uses the Google/Outlook deep-links from `api.sessions`; the raw ICS link is intentionally not surfaced (that endpoint needs the JWT, so a plain anchor would 401).

## Environment variables

Backend: `DATABASE_URL`, `JWT_SECRET` (the only hard requirement), `PORT`, `FRONTEND_URL`, `BASE_URL`, `UPLOAD_DIR`. Optional: `GOOGLE_CLIENT_ID`/`SECRET`/`REDIRECT_URL`, `RESEND_API_KEY`/`FROM_EMAIL`, `LIVEKIT_API_KEY`/`API_SECRET`/`URL`.
Frontend: `NEXT_PUBLIC_API_BASE_URL` (e.g. `http://localhost:8080/api/v1`) — baked at build time, so rebuild the frontend image after changing it.
