#!/usr/bin/env bash
# Қорғауға арналған толық стендті іске қосу: нағыз сайт + жалған (фишинг) сайт.
# Екеуі де https://...:443 портында, тек осы компьютерде ашылады.
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/setup.sh                 # .env пен сертификаттарды дайындайды (бір рет)
export HOST_UID="$(id -u)" HOST_GID="$(id -g)"
docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build proxy app phish
echo
echo "=== Стенд іске қосылды ==="
echo "Браузерде ашыңыз:"
echo "  Нағыз сайт :  https://auth.sapar.test"
echo "  Жалған сайт:  https://auth-sapar.test   (фишинг көрсету үшін)"
echo
echo "Егер сайт ашылмаса, мына екі дайындық жасалғанын тексеріңіз (бір-ақ рет керек):"
echo "  1) /etc/hosts файлына жол қосу:  sudo bash scripts/demo-hosts.sh"
echo "  2) certs/ca.crt сертификатын браузерге сенімді CA ретінде импорттау."
