#!/usr/bin/env bash
# Порталды хостта http://localhost:3000 мекенжайында көру үшін (стендсіз, тек UI мен WebAuthn-ды көрсету).
# Chrome WebAuthn-ға localhost-та TLS-сіз рұқсат береді. Құпиялар әр іске қосқанда жаңадан жасалады.
set -euo pipefail
cd "$(dirname "$0")/../app"
mkdir -p data
# Кілттер әр жолы жаңа болғандықтан, дерекқор да жаңадан басталады
rm -f data/local.db data/local.db-*
export RP_ID=localhost ORIGIN=http://localhost:3000 SECURE_COOKIES=false PORT=3000
export DB_PATH=data/local.db HARDENING="${HARDENING:-on}"
export SESSION_SECRET="$(openssl rand -hex 32)" TOTP_ENC_KEY="$(openssl rand -hex 32)"
exec node src/server.js
