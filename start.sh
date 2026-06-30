#!/bin/bash

set -euo pipefail

COMPOSE=(docker compose -f .devcontainer/docker-compose.yaml)

echo "Starting Roster infrastructure..."
"${COMPOSE[@]}" up -d

echo "Ensuring the Dev Container is ready..."
sleep 3

echo "Checking backend dependencies..."
if ! "${COMPOSE[@]}" exec -T app python -c "import fastapi, rq, ollama, pymongo" 2>/dev/null; then
    echo "Installing backend dependencies (first start only)..."
    "${COMPOSE[@]}" exec -T -w /workspaces/genai-code-main app \
      python -m pip install -r requirements.txt
fi

if ! command -v npm >/dev/null 2>&1; then
    echo "Node.js is required to start the frontend."
    echo "Install Node.js 22 or newer, then run ./start.sh again."
    exit 1
fi

if [ ! -d frontend/node_modules ]; then
    echo "Installing frontend dependencies (first start only)..."
    npm --prefix frontend ci
fi

echo "Ensuring Ollama models are available..."
ensure_model() {
    local model="$1"
    if "${COMPOSE[@]}" exec -T ollama ollama show "$model" >/dev/null 2>&1; then
        echo "Ollama model already available: $model"
    else
        echo "Downloading Ollama model (first start only): $model"
        "${COMPOSE[@]}" exec -T ollama ollama pull "$model"
    fi
}

ensure_model "${VISION_MODEL:-qwen2.5vl}"
ensure_model "${TEXT_MODEL:-mistral}"

echo "Starting Roster services..."

"${COMPOSE[@]}" exec -T -w /workspaces/genai-code-main app \
  python -m uvicorn app.server:app --host 0.0.0.0 --port 8000 --reload \
  --reload-dir /workspaces/genai-code-main/app | sed 's/^/[BACKEND] /' &
API_PID=$!

"${COMPOSE[@]}" exec -T -w /workspaces/genai-code-main app \
  rq worker --url redis://valkey:6379/0 | sed 's/^/[WORKER] /' &
WORKER_PID=$!

npm --prefix frontend run dev -- --host 0.0.0.0 --port 5173 --strictPort \
  | sed 's/^/[FRONTEND] /' &
FRONTEND_PID=$!

echo
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:8000"
echo "Press Ctrl+C to stop application processes."
echo

cleanup() {
    if [ "${CLEANED_UP:-0}" = "1" ]; then
        return
    fi
    CLEANED_UP=1
    trap - SIGINT SIGTERM
    echo "Stopping Roster services..."
    kill "$API_PID" "$WORKER_PID" "$FRONTEND_PID" 2>/dev/null || true
    "${COMPOSE[@]}" exec -T app pkill -f uvicorn 2>/dev/null || true
    "${COMPOSE[@]}" exec -T app pkill -f "rq worker" 2>/dev/null || true
    wait 2>/dev/null || true
}

trap cleanup SIGINT SIGTERM EXIT
wait
