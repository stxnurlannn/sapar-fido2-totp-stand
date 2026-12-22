#!/usr/bin/env bash
# Бірінші іске қосу: .env (кездейсоқ құпиялармен) және сертификаттар.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f .env ]; then
  rnd() { node -e "console.log(require('crypto').randomBytes($1).toString('hex'))"; }
  sed -e "s/^SESSION_SECRET=.*/SESSION_SECRET=$(rnd 24)/" \
      -e "s/^TOTP_ENC_KEY=.*/TOTP_ENC_KEY=$(rnd 32)/" \
      -e "s/^TEST_API_TOKEN=.*/TEST_API_TOKEN=$(rnd 16)/" .env.example > .env
  echo ".env жасалды"
fi
[ -f certs/real.crt ] || bash scripts/gen-certs.sh
