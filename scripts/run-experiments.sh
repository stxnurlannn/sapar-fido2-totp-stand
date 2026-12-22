#!/usr/bin/env bash
# Барлық эксперименттерді екі режимде (HARDENING=off – базалық, on – қорғау қосулы) жүргізу.
# Нәтижелер: results/<on|off>/<эксперимент>/{raw.csv,summary.json} және results/summary.md
# Қолдану: [MODES="off on"] bash scripts/run-experiments.sh [e1-phishing e3-totp-replay ...]
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/setup.sh
export HOST_UID="$(id -u)" HOST_GID="$(id -g)"
mkdir -p results
EXPS=("$@")
[ ${#EXPS[@]} -eq 0 ] && EXPS=(e1-phishing e2-totp-bruteforce e3-totp-replay e4-stuffing e5-webauthn-replay e6-ux)

docker compose --profile runner build runner
for MODE in ${MODES:-off on}; do
  echo "=== HARDENING=$MODE ==="
  HARDENING=$MODE docker compose up -d --build --force-recreate app proxy phish
  # app дайын болғанша күтеміз
  for _ in $(seq 1 30); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' sapar-stand-app-1)" = healthy ] && break
    sleep 1
  done
  for E in "${EXPS[@]}"; do
    echo "--- $E ($MODE) ---"
    docker compose --profile runner run --rm -e N -e N_SKEW runner node "experiments/$E.js"
  done
done
docker compose --profile runner run --rm runner node summarize.js > /dev/null
echo "Дайын: results/summary.md"
