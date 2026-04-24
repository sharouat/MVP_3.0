#!/bin/bash

# Load environment variables from .env.local
if [ -f .env.local ]; then
  export $(cat .env.local | xargs)
fi

# Export for child processes
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/aramis"
export NODE_ENV="development"
export SESSION_SECRET="my-secret-key-min-32-characters-long-xyz"
export APP_BASE_URL="http://localhost:3000"
export WORKER_HEARTBEAT_TTL_SECONDS="300"
export MAX_UPLOAD_MB="500"
export MAX_RUN_WALLCLOCK_MINUTES="1440"
export LOG_LEVEL="info"
export API_BASE_URL="http://localhost:3001"
export ARAMIS_BINARY_PATH=""
export WORKER_POLL_INTERVAL_MS="5000"
export WORKER_CONCURRENCY="1"
export RUN_WORKDIR="/tmp/aramis-runs"
export MAX_RUN_RAM_MB="4096"
export NEXT_PUBLIC_API_BASE_URL="http://localhost:3001"

# Launch pnpm dev
pnpm dev
