#!/usr/bin/env bash
# ЖЫЛДАМ ҚОСУ — қорғауға арналған бір командалық іске қосу.
# Стендті көтереді, дайын болғанша күтеді, Chrome-ды өзі ашады.
#   Қосу    :  bash scripts/demo.sh
#   Тоқтату :  bash scripts/demo-down.sh
set -uo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"

say()  { printf '%s\n' "$*"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m⚠\033[0m %s\n' "$*"; }

say ""
say "▶ Сапар Логистика — демо стендті іске қосу"
say "─────────────────────────────────────────"

# 1) /etc/hosts тексеру (міндетті)
if grep -q "auth.sapar.test" /etc/hosts 2>/dev/null; then
  ok "hosts баптауы бар"
else
  warn "/etc/hosts жазуы ЖОҚ. Бір рет мынаны орындаңыз, сосын қайта қосыңыз:"
  say  "      sudo bash scripts/demo-hosts.sh"
  exit 1
fi

# 2) Сертификат Chrome-ға импортталған ба (ескерту ғана)
if command -v certutil >/dev/null 2>&1 && [ -d "$HOME/.pki/nssdb" ]; then
  if certutil -d sql:"$HOME/.pki/nssdb" -L 2>/dev/null | grep -qi "sapar"; then
    ok "сертификат Chrome-ға импортталған"
  else
    warn "сертификат импортталмаған сияқты. Chrome 'қауіпсіз емес' десе, бір рет орындаңыз:"
    say  "      certutil -d sql:\$HOME/.pki/nssdb -A -t \"C,,\" -n \"Sapar Stand CA\" -i \"$ROOT/certs/ca.crt\""
  fi
fi

# 3) Chrome табу
CHROME=""
for c in google-chrome google-chrome-stable chromium chromium-browser; do
  if command -v "$c" >/dev/null 2>&1; then CHROME="$c"; break; fi
done
[ -n "$CHROME" ] && ok "браузер: $CHROME" || warn "Chrome табылмады — сайтты қолмен ашыңыз"

# 4) стендті көтеру
say ""
say "⏳ Контейнерлер көтеріліп жатыр (Docker)..."
export HOST_UID="$(id -u)" HOST_GID="$(id -g)"
bash scripts/setup.sh >/dev/null 2>&1 || true
if ! docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build proxy app phish >/tmp/sapar-demo-up.log 2>&1; then
  warn "Docker қатесі. Толық журнал: /tmp/sapar-demo-up.log"
  tail -n 15 /tmp/sapar-demo-up.log
  exit 1
fi

# 5) сервер дайын болғанша күту
printf "⏳ Сервер дайын болуын күту"
READY=0
for i in $(seq 1 40); do
  code=$(curl -s -o /dev/null -w "%{http_code}" --cacert certs/ca.crt https://auth.sapar.test/login 2>/dev/null || true)
  if [ "$code" = "200" ]; then READY=1; break; fi
  printf "."; sleep 1
done
say ""
if [ "$READY" = "1" ]; then ok "сервер дайын (HTTP 200)"; else warn "сервер жауап бермеді — төмендегі URL-ды қолмен ашып көріңіз"; fi

# 6) Chrome-да ашу
if [ -n "$CHROME" ]; then
  nohup "$CHROME" "https://auth.sapar.test" >/dev/null 2>&1 &
  ok "Chrome ашылды: https://auth.sapar.test"
fi

say ""
say "═════════════════════════════════════════════"
say " ✅ ДАЙЫН"
say "   Нағыз сайт :  https://auth.sapar.test"
say "   Жалған сайт:  https://auth-sapar.test   (фишинг көрсету)"
say ""
say "   Көрсету реті:"
say "     1. Тіркелу → құпиясөз"
say "     2. Кілт қосу (телефон-QR) → passkey-мен кіру"
say "     3. TOTP қосу (Google Authenticator) → кодпен кіру"
say "     4. Жалған сайтта кілт ЖҰМЫС ІСТЕМЕЙДІ (басты дәлел)"
say ""
say "   Толық нұсқаулық:  docs/qorgau-nusqauly.md"
say "   Тоқтату       :  bash scripts/demo-down.sh"
say "═════════════════════════════════════════════"
