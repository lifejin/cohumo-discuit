#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f config.yaml ]; then
  cp config.local.example.yaml config.yaml
  echo "Created config.yaml from config.local.example.yaml"
else
  echo "config.yaml already exists; leaving it unchanged"
fi

mkdir -p images logs

cat <<'MSG'

Local files are ready.

Next steps:
  1. Start MariaDB and Redis:
     docker compose -f docker-compose.dev.yml up -d

  2. Install frontend dependencies:
     cd ui && npm ci && cd ..

  3. Build and migrate the backend:
     go build
     ./discuit migrate run

  4. Run the backend:
     ./discuit serve

  5. In another terminal, run the frontend:
     cd ui && npm run dev

Open http://localhost:5173 for the Vite app.
MSG
