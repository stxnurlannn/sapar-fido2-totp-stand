#!/usr/bin/env bash
# Стендке арналған жергілікті CA және TLS сертификаттарын жасау (openssl).
# auth.sapar.test – нақты портал; auth-sapar.test – шабуылдаушының ұқсас домені.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=certs
mkdir -p "$OUT"
if [ ! -f "$OUT/ca.key" ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 825 -sha256 \
    -keyout "$OUT/ca.key" -out "$OUT/ca.crt" -subj "/CN=Sapar Stand Local CA" \
    -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" 2>/dev/null
fi
issue() {
  local name=$1 host=$2
  openssl req -newkey rsa:2048 -nodes -keyout "$OUT/$name.key" -out "$OUT/$name.csr" -subj "/CN=$host" 2>/dev/null
  printf 'subjectAltName=DNS:%s\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n' "$host" > "$OUT/$name.ext"
  openssl x509 -req -in "$OUT/$name.csr" -CA "$OUT/ca.crt" -CAkey "$OUT/ca.key" -CAcreateserial \
    -out "$OUT/$name.crt" -days 397 -sha256 -extfile "$OUT/$name.ext" 2>/dev/null
}
issue real auth.sapar.test
issue phish auth-sapar.test
chmod 644 "$OUT"/*.crt "$OUT"/*.key
echo "Сертификаттар дайын: $OUT/"
