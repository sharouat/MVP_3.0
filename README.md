# ARAMIS — Web Application V1

Low-cost, credible web application for ML demos and prospect meetings.

## Structure

```
.
├── apps/
│   ├── web/        # Next.js frontend
│   ├── api/        # Hono HTTP API
│   └── worker/     # Background job processor
├── packages/
│   ├── shared/     # Zod schemas and types
│   ├── ui/         # React UI components (design system)
│   └── config/     # Environment validation
├── infra/
│   └── sql/        # Database migrations
└── aramis/         # Original Rust CLI (unchanged)
```

## Quick Start

### Prerequisites
- Node.js 20+
- pnpm 9+
- PostgreSQL (local or Neon)

### Installation

```bash
# Install dependencies (all workspaces)
pnpm install

# Setup database
pnpm --filter @aramis/sql migrate

# Start all services in dev mode
pnpm dev
```

### Building

```bash
# Build all packages and apps
pnpm build

# Run type checking
pnpm type-check

# Run tests
pnpm test
```

## Wave 0 — Foundations

**Status:** In Progress

**Deliverables:**
- ✅ Monorepo skeleton (Turborepo + pnpm)
- ✅ Shared schemas (Zod validators)
- ✅ Environment validation (@aramis/config)
- ✅ Database schema (PostgreSQL migrations)
- ✅ Design system tokens (Tailwind CSS)
- ✅ Base UI components scaffold
- ✅ API skeleton (Hono with health endpoint)
- ✅ Web skeleton (Next.js hello-world)
- ✅ Worker skeleton
- ✅ CI pipeline (GitHub Actions)

**Acceptance Criteria:**
- [ ] `pnpm test` passes (no tests yet, will be added)
- [ ] `pnpm type-check` passes
- [ ] `pnpm build` succeeds
- [ ] Web dev server starts and shows hello page
- [ ] API dev server starts and responds to `/health`
- [ ] Database migrations apply successfully
- [ ] All schemas validate correctly

## Next Steps

**Wave 1 — Core Run Submission** will implement:
- Authentication (login/logout)
- Run creation flow
- Job queuing
- Run list display
- Dataset management

## Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS, TanStack Query
- **Backend:** Node.js, Hono, TypeScript
- **Database:** PostgreSQL (Neon)
- **Storage:** Cloudflare R2
- **Monorepo:** Pnpm Workspaces + Turborepo
- **Testing:** Vitest + Playwright
- **Deployment:** Cloudflare Pages (web), Railway (api/worker), Neon (db)

## Environment Variables

### API (.env.local)
```
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://...
R2_ENDPOINT=https://...
R2_BUCKET=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
SESSION_SECRET=... (min 32 chars)
APP_BASE_URL=http://localhost:3000
WORKER_HEARTBEAT_TTL_SECONDS=300
MAX_UPLOAD_MB=500
MAX_RUN_WALLCLOCK_MINUTES=1440
```

### Worker (.env.local)
```
DATABASE_URL=postgresql://...
R2_ENDPOINT=...
R2_BUCKET=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
ARAMIS_BINARY_PATH=/path/to/aramis
WORKER_POLL_INTERVAL_MS=5000
WORKER_CONCURRENCY=1
RUN_WORKDIR=/tmp/aramis-runs
MAX_RUN_WALLCLOCK_MINUTES=1440
MAX_RUN_RAM_MB=4096
```

### Web (.env.local)
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=ARAMIS
NEXT_PUBLIC_ENV=development
```

## Design System

### Colors
- **Primary:** `#1E40AF` (deep blue) — trust, professionalism
- **Success:** `#059669` (muted green)
- **Warning:** `#D97706` (warm amber)
- **Error:** `#DC2626` (restrained red)
- **Accent:** `#0891b2` (teal)

### Typography
- Font: Inter
- Sizes: 12px, 14px, 16px, 20px, 24px, 32px
- Scale: Multiples of 4px base grid

### Spacing
- Base: 4px grid
- Common: 8px, 12px, 16px, 24px, 32px, 48px, 64px

## License

Internal use only.
