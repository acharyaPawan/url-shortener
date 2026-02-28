# URL Shortener with Rate Limiting and Analytics

A full-stack monorepo implementing:
- Backend REST API for URL shortening, redirect tracking, analytics, and health checks
- Frontend React dashboard for creating short URLs and visualizing 7-day click trends
- Custom in-memory sliding-window rate limiter (`5 requests / minute / IP`)
- Docker and Docker Compose infra for one-command evaluation
- CI (GitHub Actions) and Dependabot dependency upkeep

## Tech Stack
- Node.js `24.14.0`
- pnpm `10.28.0`
- Backend: Hono, Drizzle ORM, PostgreSQL, Zod, TypeScript
- Frontend: React 19, React Router (declarative mode), TanStack Query, Chart.js, Tailwind CSS
- Shared contracts: `packages/contracts`

## Monorepo Structure
```text
.
├── backend/                # API server + rate limiter + DB access
├── frontend/               # React app (creator + analytics dashboard)
├── packages/contracts/     # Shared request/response types
├── infra/                  # Docker compose + Dockerfiles + nginx + init.sql
├── scripts/                # Local dev helpers and SQL sync script
└── .github/                # CI workflow + Dependabot
```

## What I Did?
### Backend
- URL shortening endpoint returns a 6-char alias (`POST /urls/shorten`)
- Redirect + click tracking (`GET /urls/:alias`)
- Custom rate limiter (no limiter library):
  - limit: `5` shorten requests
  - window: `60s`
  - key: client IP (`x-forwarded-for` / `x-real-ip` / `cf-connecting-ip` / socket IP)
  - on exceed: `429` with `retryAfterSeconds` JSON and `Retry-After` header

### Frontend
- Creator form to shorten URLs
- If API returns `429`, UI displays live countdown until retry
- Analytics dashboard:
  - Fetch shortened URLs (paginated/infinite loading)
  - Select URL to render 7-day line chart (Chart.js)
  - `Refresh` button updates analytics without full reload

### Deliverables
- Backend + frontend folders present
- Infra included (`infra/docker-compose.yml`, Dockerfiles, nginx)
- CI included (`.github/workflows/ci.yml`)
- API docs included in this README

## Rate Limiter Logic (Brief)
Implementation lives in:
- `backend/src/lib/sliding-window-rate-limiter.ts`

How it works:(Sliding Window Approach)
1. For each IP, keep an in-memory timestamp list of successful requests.
2. On each new request, remove timestamps older than `now - windowMs`.
3. If remaining timestamps count is already `>= max`, reject with `429`.
4. Compute retry time from the oldest timestamp still in window.
5. Return rate limit headers (`Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`).


Why I choosed Sliding Approach?
I went with a sliding window because the requirement is pretty strict: only 5 shorten requests per minute per IP.

A fixed window is easy to implement, but it has that annoying boundary issue. Someone can hit the limit at the end of one minute, then immediately send more at the start of the next minute, which creates a burst that feels unfair for this use case.

Sliding window handles that better since it always checks the last 60 seconds, not a calendar minute boundary. I did consider token bucket too, but that’s more useful when you want to smooth traffic over time. Here, I just needed a clear hard cap, so sliding window felt like the right choice.

Cleanup:
- A periodic lazy cleanup removes stale IP entries from the in-memory map.

Note:
- This is process-memory based, suitable for single-instance runtime.
- For multi-instance production, we should use a shared store (e.g., Redis).

## API Documentation
Base URL (local): `http://localhost:3000`

### 1) Health
`GET /health`

Response `200`
```json
{
  "status": "ok",
  "service": "url-shortener-backend"
}
```

### 2) Shorten URL
`POST /urls/shorten`

Request
```json
{
  "url": "https://example.com/very/long/path"
}
```

Success `201`
```json
{
  "id": "1",
  "alias": "Ab12Cd",
  "originalUrl": "https://example.com/very/long/path",
  "shortUrl": "http://localhost:3000/urls/Ab12Cd",
  "createdAt": "2026-02-28T10:30:00.000Z"
}
```

Rate limit `429`
```json
{
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "Too many URL shortening requests.",
  "retryAfterSeconds": 42
}
```

Validation error `400`
```json
{
  "error": "INVALID_URL",
  "message": "Invalid request body. Provide a full URL in \"url\" (example: https://example.com/path). url: Invalid URL"
}
```

### 3) Redirect + Track Click
`GET /urls/:alias`

- Success: `302` redirect to original URL
- Tracks one click row with timestamp

Not found `404`
```json
{
  "error": "ALIAS_NOT_FOUND",
  "message": "Invalid alias format. Alias must be exactly 6 alphanumeric characters (example: Ab12Cd)."
}
```

Pagination validation error `400` (for `GET /urls`)
```json
{
  "error": "INVALID_PAGINATION",
  "message": "Invalid pagination. \"limit\" must be an integer between 1 and 100, and \"offset\" must be an integer >= 0. limit: Too big: expected number to be <=100"
}
```

### 4) List Shortened URLs (Paginated)
`GET /urls?limit=10&offset=0`

Success `200`
```json
{
  "items": [
    {
      "id": "1",
      "alias": "Ab12Cd",
      "originalUrl": "https://example.com",
      "shortUrl": "http://localhost:3000/urls/Ab12Cd",
      "createdAt": "2026-02-28T10:30:00.000Z",
      "totalClicks": 3
    }
  ],
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 1
  }
}
```

### 5) URL Analytics (Last 7 Days)
`GET /urls/:alias/analytics`

Success `200`
```json
{
  "alias": "Ab12Cd",
  "range": {
    "days": 7,
    "from": "2026-02-22",
    "to": "2026-02-28",
    "timezone": "UTC"
  },
  "series": [
    { "date": "2026-02-22", "clicks": 0 },
    { "date": "2026-02-23", "clicks": 1 }
  ],
  "totalClicks": 1
}
```

## Shared Contracts
Types are centralized in `packages/contracts/src/index.ts` and imported by both backend and frontend for request/response safety.

## Local Development
### Prerequisites
- Node `24.14.0`
- pnpm `10.28.0`
- Docker (for Postgres)

### 1) Install dependencies
```bash
pnpm install
```

### 2) Start Postgres (local helper)
```bash
pnpm run start-db
```

Default DB URL:
```bash
postgresql://postgres:postgres@localhost:5432/url_shortener
```

### 3) Run backend
```bash
pnpm --filter backend dev
```

### 4) Run frontend
```bash
pnpm --filter frontend dev
```

Frontend default URL: `http://localhost:5173`

## Environment Variables
### Backend
- `DATABASE_URL` (default: `postgresql://postgres:postgres@localhost:5432/url_shortener`)
- `CORS_ORIGIN` (default: `http://localhost:5173`, comma-separated allowed)

### Frontend
- `VITE_API_BASE_URL` (default: `http://localhost:3000`)

## Docker (Production)
Compose file is under `infra/` as requested.

### Run all services
```bash
docker compose -f infra/docker-compose.yml up --build
```

Services:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Health: `http://localhost:3000/health`
- Postgres: `localhost:5432`

### Stop
```bash
docker compose -f infra/docker-compose.yml down
```

### Reset DB volume
```bash
docker compose -f infra/docker-compose.yml down -v
```

## Drizzle SQL Sync for Docker Init
`infra/docker/postgres/init.sql` is generated from Drizzle migrations.

Before push:
```bash
pnpm run db:init-sql:sync
```

Pre-push hook is configured to enforce this sync and block pushes when generated SQL artifacts changed but are not committed.

## Quality Checks
### Local pre-commit checks
```bash
pnpm run check:precommit
```

### Backend tests
```bash
pnpm run test:backend
```

### Full CI-equivalent check
```bash
pnpm run ci:check
```

## CI / Dependency Upkeep
- CI workflow: `.github/workflows/ci.yml`
  - triggers: PRs, push to `main`/`dev`, manual dispatch
  - runs static checks + backend tests + frontend build
- Dependabot: `.github/dependabot.yml`
  - weekly npm updates
  - weekly GitHub Actions updates

## Known Constraints
- Rate limiter is in-memory and resets on server restart.
- Docker `init.sql` applies on fresh Postgres volume initialization.
- `VITE_API_BASE_URL` is build-time for Docker frontend image.
