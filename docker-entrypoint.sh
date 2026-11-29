#!/bin/sh
set -eu

CHECKPOINT="${MR_CODE_CHECKPOINT_PATH:-Aegis/Aegis-7B-Chat}"
HOST="${MR_CODE_SERVER_HOST:-0.0.0.0}"
PORT="${MR_CODE_SERVER_PORT:-8000}"

set -- python openai_api.py \
  --checkpoint-path "$CHECKPOINT" \
  --server-name "$HOST" \
  --server-port "$PORT"

if [ "${MR_CODE_CPU_ONLY:-1}" = "1" ]; then
  set -- "$@" --cpu-only
fi

if [ -n "${MR_CODE_API_AUTH:-}" ]; then
  set -- "$@" --api-auth "$MR_CODE_API_AUTH"
fi

exec "$@"
