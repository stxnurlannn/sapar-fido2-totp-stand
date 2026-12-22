#!/usr/bin/env bash
# Chromium сертификат қатесі бар беттерде WebAuthn-ды өшіреді, сондықтан стенд CA-сын
# NSS қоймасына сенімді ретінде қосамыз (ignoreHTTPSErrors ҚОЛДАНЫЛМАЙДЫ).
set -e
mkdir -p "$HOME/.pki/nssdb"
[ -f "$HOME/.pki/nssdb/cert9.db" ] || certutil -d "sql:$HOME/.pki/nssdb" -N --empty-password
certutil -d "sql:$HOME/.pki/nssdb" -A -t "C,," -n stand-ca -i /certs/ca.crt 2>/dev/null || true
exec "$@"
