#!/usr/bin/env bash
# Демо стендті тоқтату.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose -f docker-compose.yml -f docker-compose.demo.yml down
echo "Стенд тоқтатылды."
