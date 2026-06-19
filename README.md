# JobFinder — Lightweight Job Aggregator

Search jobs from multiple portals (Indeed, LinkedIn, RemoteOK, etc.) in one place. Jobs are aggregated in real-time and never stored permanently.

## Stack

- **Frontend**: Next.js 15, TailwindCSS, Shadcn-style UI, Zustand, TanStack Query
- **Backend**: Bun + Hono REST API
- **Worker**: BullMQ job alert processor
- **Database**: PostgreSQL (Drizzle ORM)
- **Cache**: Redis (Upstash-compatible)
- **Storage**: Supabase (resume uploads)
- **Email**: Resend

## Monorepo Structure

```
apps/web      → Next.js frontend (port 3000)
apps/api      → Hono REST API (port 4000)
apps/worker   → BullMQ background worker
packages/db           → Drizzle schema & migrations
packages/shared       → Zod schemas & shared types
packages/job-sources  → Job aggregator adapters
packages/email        → Resend email templates
```

## Quick Start

### 1. Start infrastructure

```bash
docker compose up -d
cp .env.example .env
```

### 2. Install dependencies

```bash
npm install
```

### 3. Apply database schema

```bash
psql $DATABASE_URL -f packages/db/drizzle/0000_init.sql
npm run db:seed
```

### 4. Run all services

```bash
npm run dev
```

Or individually:

```bash
npm run dev -w @jd/api
npm run dev -w @jd/web
npm run dev -w @jd/worker
```

### Demo credentials

- Email: `demo@example.com`
- Password: `password123`

## Environment Variables

See [`.env.example`](.env.example). Key variables:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection (local or Upstash) |
| `JWT_SECRET` | Secret for access/refresh tokens |
| `RAPIDAPI_KEY` | JSearch API key (optional; mock adapter used if unset) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `RESEND_API_KEY` | Resend email API key |

## API Endpoints

Base URL: `http://localhost:4000/api/v1`

| Method | Path | Auth |
|--------|------|------|
| POST | `/auth/register` | No |
| POST | `/auth/login` | No |
| GET | `/jobs/search` | Optional |
| GET/PATCH | `/profile` | Yes |
| POST | `/resume/upload` | Yes |
| CRUD | `/alerts` | Yes |
| GET | `/notifications` | Yes |

## Job Sources (MVP)

1. **JSearch** (RapidAPI) — multi-board aggregator
2. **RemoteOK** — public API for remote jobs
3. **MockAdapter** — local dev fallback

## Testing

```bash
npm run test        # Unit tests
npm run typecheck   # TypeScript
npm run e2e         # Playwright E2E
```

## Deployment

- **Frontend**: Vercel (`apps/web/vercel.json`)
- **API + Worker**: Railway (`apps/api/railway.toml`, `apps/worker/railway.toml`)
- **Database**: Neon PostgreSQL
- **Redis**: Upstash
