#!/bin/bash

set -euo pipefail

export MONGO_URL="${MONGO_URL:-mongodb://admin:admin@localhost:27017/?authSource=admin}"
export REDIS_URL="${REDIS_URL:-redis://localhost:6379/0}"
export OLLAMA_HOST="${OLLAMA_HOST:-http://localhost:11434}"
export UPLOAD_ROOT="${UPLOAD_ROOT:-$PWD/uploads}"
export CORS_ORIGINS="${CORS_ORIGINS:-http://localhost:5173}"

mkdir -p "$UPLOAD_ROOT"
uvicorn app.server:app --host 0.0.0.0 --port 8000 --reload
