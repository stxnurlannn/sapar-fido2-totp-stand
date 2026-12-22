#!/usr/bin/env bash
# auth.sapar.test пен auth-sapar.test домендерін осы компьютерге бағыттайды.
# sudo қажет: sudo bash scripts/demo-hosts.sh
set -euo pipefail
LINE="127.0.0.1 auth.sapar.test auth-sapar.test"
if grep -qF "auth.sapar.test" /etc/hosts; then
  echo "/etc/hosts-та бұрыннан бар — өзгеріс қажет емес."
else
  echo "$LINE" >> /etc/hosts
  echo "Қосылды: $LINE"
fi
