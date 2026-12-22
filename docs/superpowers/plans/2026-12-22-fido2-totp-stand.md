# FIDO2/WebAuthn + TOTP стенді: іске асыру жоспары

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the «Сапар Логистика» employee portal with password, TOTP, WebAuthn (2FA and passkey) and recovery codes. Run it in an isolated Docker stand together with an AitM phishing proxy and an automated experiment runner, which produces the metrics for the explanatory note.

**Architecture:**
- An Express 5 app (`app/`) on SQLite (`node:sqlite`). Nginx in front terminates TLS for `auth.sapar.test` (real site) and `auth-sapar.test` (phishing lookalike, forwarded to `phish/`).
- `runner/` (Playwright + Chromium with a CDP virtual authenticator) plays both victim and attacker and writes CSV/JSON to `results/`.
- `HARDENING=on|off` switches the defences, so `off` together with password-only gives the baseline.

**Tech Stack:** Node 22, Express 5.3, express-session 1.19, EJS 7, @simplewebauthn/server 14 and /browser 14, qrcode 1.5, node:test + supertest 7, Playwright 1.66, Nginx, Docker Compose v5, openssl.

**Spec:** `docs/superpowers/specs/2026-12-22-fido2-totp-design.md`

**Scope note:** This plan covers the code, the stand and the experiments only. The explanatory note (.docx) and the presentation (.pptx) need the measured results, so they get their own plans after Task 11.

## Global Constraints

- Docker network `stand` is `internal: true`. No experiment traffic leaves it. The demo override may publish Nginx on `127.0.0.1` only.
- No real personal data. Accounts are synthetic (`emp001`…). `.env` is gitignored and only `.env.example` is committed.
- All randomness in experiments comes from a seeded PRNG (`SEED`, default `42`).
- UI copy is in Kazakh. Code comments explaining security logic are in Kazakh. Identifiers are in English.
- Passwords are hashed with scrypt (N=16384, r=8, p=1, 16-byte salt, 64-byte key) using Node `crypto`.
- TOTP: RFC 6238, SHA-1, 6 digits, 30 s step, window ±1 step, 20-byte secret, base32.
- TOTP secrets at rest: AES-256-GCM, key = `TOTP_ENC_KEY` (32 bytes hex) from env.
- HARDENING=on means:
  - TOTP replay rejected (`last_totp_step`);
  - per-account 2FA lockout after 5 failures for 15 min;
  - per-IP login limit of 20 per 5 min.
- HARDENING=off disables exactly those three. Password hashing, CSRF and WebAuthn origin/RP ID checks always stay on.
- WebAuthn: rpID `auth.sapar.test`, origin `https://auth.sapar.test`, challenge single-use with a TTL of 5 min, userVerification `preferred`, residentKey `preferred`.
- Session cookie `sid`: `HttpOnly`, `Secure`, `SameSite=Lax`, regenerated on full login, `app.set('trust proxy', 1)`.
- 10 recovery codes in the format `xxxx-xxxx` (base32 lowercase), stored as SHA-256 and single-use.
- Every experiment: 3 series, N trials each (N given per experiment). Report mean and sample std.

## Review Focus

1. **Username variants** (`" Emp001 "` vs `emp001`): trimmed and lowercased, registered as one account. The duplicate is rejected with a Kazakh error. *Test in Task 3.*
2. **Same valid TOTP code submitted twice within its step** (double click) with HARDENING=on: the first succeeds and the second is rejected, without logging out the first session. *Test in Task 4.*
3. **Lost phone or key:** a recovery code completes the 2FA step once. Reusing it fails, and the remaining count drops by one. *Test in Task 4.*
4. **User deletes their last WebAuthn key while TOTP is off:** the account falls back to password-only (`twofa` becomes 0), with no stranded account and no error page. *Test in Task 6.*
5. **Session fixation:** the `sid` before login differs from the `sid` after the second factor completes. *Test in Task 3 (password-only) and Task 4 (TOTP).*

---

## File Structure

```
.gitignore  .env.example  docker-compose.yml  docker-compose.demo.yml  README.md
app/  package.json  Dockerfile
  src/config.js        env → config object
  src/db.js            openDb(path) + schema
  src/server.js        createApp({config, db}) ; listen when run directly
  src/security/password.js  totp.js  cryptobox.js  recovery.js  ratelimit.js  challenges.js  audit.js
  src/middleware.js    csrf, requireLogin, requirePending2fa, origin check
  src/routes/auth.js  totp.js  webauthn.js  security.js  testapi.js
  src/views/*.ejs      layout, register, login, twofa, home, security, totp-setup, recovery
  public/style.css  public/webauthn.js
  test/*.test.js
proxy/nginx.conf
phish/  package.json  Dockerfile  src/phish.js  test/phish.test.js
runner/ package.json  Dockerfile  lib/browser.js  lib/stats.js  lib/http.js  lib/prng.js
        experiments/e1-phishing.js … e6-ux.js  smoke.js  summarize.js
scripts/gen-certs.sh  scripts/run-experiments.sh
docs/stand.md  docs/test-scenarios.md
results/   (generated, committed)
```

**DB schema (Task 1):**
- `users(id INTEGER PK, username TEXT UNIQUE, pw_hash TEXT, totp_enc TEXT NULL, totp_enabled INT 0, last_totp_step INT NULL, twofa_fail INT 0, locked_until INT NULL, created_at INT)`
- `credentials(id TEXT PK /*base64url*/, user_id INT, public_key BLOB, counter INT, transports TEXT, name TEXT, created_at INT)`
- `recovery_codes(id INTEGER PK, user_id INT, code_hash TEXT, used_at INT NULL)`
- `auth_events(id INTEGER PK, ts INT, user_id INT NULL, username TEXT, event TEXT, method TEXT, ok INT, ip TEXT, duration_ms REAL, detail TEXT)`

"2FA enabled" is derived: `totp_enabled=1 OR EXISTS credentials`.

---

### Task 1: Scaffold, config, database

**Files:** Create `.gitignore`, `.env.example`, `app/package.json`, `app/src/config.js`, `app/src/db.js`. Test: `app/test/db.test.js`

**Interfaces — Produces:**
- `loadConfig(env = process.env) → { port, hardening: boolean, rpID, origin, rpName, sessionSecret, totpEncKey: Buffer, dbPath, testApiToken|null }`
- `openDb(path) → DatabaseSync` (schema created idempotently, `PRAGMA foreign_keys=ON`)

- [ ] `git init`. Set up `.gitignore` (`node_modules`, `.env`, `*.db`, `certs/`). `app/package.json`: `"type":"commonjs"`, scripts `start: node src/server.js`, `test: node --test`.
- [ ] Test: `openDb(':memory:')` creates the 4 tables (query `sqlite_master`). A second call on the same file does not throw. `loadConfig({HARDENING:'off', TOTP_ENC_KEY:'00'.repeat(32), SESSION_SECRET:'x'})` returns `.hardening === false`, with `.totpEncKey.length === 32`. A missing `TOTP_ENC_KEY` throws.
- [ ] Run `cd app && npm test` → FAIL. Implement. Run → PASS.
- [ ] Commit `init: scaffold, config, sqlite schema`.

### Task 2: Security primitives

**Files:** Create `app/src/security/{password,totp,cryptobox,recovery,ratelimit,challenges}.js`. Test: `app/test/security.test.js`

**Interfaces — Produces:**
- `hashPassword(pw) → Promise<string>` in the format `scrypt$<saltB64>$<keyB64>`. `verifyPassword(pw, stored) → Promise<boolean>` (uses `timingSafeEqual`).
- `generateSecret() → string` (base32, 32 chars). `base32Decode(s) → Buffer`. `totpAt(secretB32, step) → string` (6 digits). `currentStep(nowMs) → number`. `verifyTotp(secretB32, code, { nowMs, window=1, lastStep=null, preventReplay=true }) → { ok: boolean, step: number|null, reason?: 'format'|'mismatch'|'replay' }`. `otpauthUri(secret, username) → string` (issuer `Sapar Logistika`).
- `encrypt(plaintext, key) → string` in the format `iv.tag.ct` (base64url). `decrypt(str, key) → string` (throws on tamper).
- `generateRecoveryCodes(n=10) → string[]`. `hashCode(code) → string` (sha256 hex of the normalized code: lowercase, no spaces).
- `createLimiter({ max, windowMs, lockMs=0 }) → { hit(key, now), isLocked(key, now) → boolean, reset(key) }` (in-memory).
- `createChallengeStore({ ttlMs=300000 }) → { put(sessionKey, challenge, now), take(sessionKey, now) → string|null }`. `take` deletes the challenge, and an expired challenge returns null.

- [ ] Tests:
  - RFC 6238 SHA-1 vectors, secret ASCII `12345678901234567890`, last 6 digits: T=59 → `287082`, T=1111111109 → `081804`, T=1234567890 → `005924`, T=2000000000 → `279037`.
  - `verifyTotp` accepts a code from step−1 and step+1 and rejects step+2.
  - With `lastStep` equal to the matched step and `preventReplay:true`: `{ok:false, reason:'replay'}`. With `preventReplay:false`: `ok:true`.
  - `'12a456'` gives `reason:'format'`.
  - Password round-trip true, wrong password false.
  - Encrypt/decrypt round-trip. Flipping one ct char makes `decrypt` throw.
  - Recovery codes: 10 unique codes, matching `/^[a-z2-7]{4}-[a-z2-7]{4}$/`.
  - Limiter: max 5 → `isLocked` after the 5th hit, unlocked after `lockMs`.
  - Challenge: `take` twice → the second is null. `take` after TTL+1 → null.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: password, totp, cryptobox, recovery, limiter, challenge store`.

### Task 3: Express app, register/login/logout, CSRF, audit

**Files:** Create `app/src/server.js`, `app/src/middleware.js`, `app/src/security/audit.js`, `app/src/routes/auth.js`, `app/src/views/{layout,register,login,home}.ejs`, `app/public/style.css`. Test: `app/test/auth.test.js`

**Interfaces:**
- **Produces:**
  - `createApp({ config, db }) → express.Application`. Exposes `app.locals.limiters`, `app.locals.challenges`.
  - Session fields: `req.session.userId` (full login), `req.session.pending = { userId, pwOkAt }` (password passed, 2FA due).
  - `logEvent(db, { userId, username, event, method, ok, ip, durationMs, detail })`.
  - CSRF: the token lives in `req.session.csrf`, the forms carry the hidden field `_csrf`, JSON requests send the header `x-csrf-token`.
  - Routes: `GET/POST /register`, `GET/POST /login`, `POST /logout`, `GET /home` (requireLogin), `GET /` → redirect.
  - `POST /login`:
    - with 2FA → set `pending`, 302 `/login/2fa`;
    - without → regenerate session, 302 `/home`;
    - wrong password → 401 with the generic error «Логин немесе құпиясөз қате».
- **Consumes:** Task 1 and 2 interfaces.

- [ ] Tests (supertest agent, `HARDENING` on, `:memory:` db):
  - Register `" Emp001 "` / `Passw0rd!x` → 302. Registering `emp001` again → 409, body contains «бұрыннан бар».
  - Login with the wrong password → 401. Login correct → 302 `/home`, and `/home` shows `emp001`.
  - The `sid` cookie value differs before and after login.
  - POST without `_csrf` → 403.
  - `auth_events` has rows `login/password ok=0` and `ok=1`.
  - Password shorter than 10 chars → 400.
  - 21 logins from one IP in a window with HARDENING=on → 429. With HARDENING=off, all 21 return 401/302.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: auth routes, sessions, csrf, audit log`.

### Task 4: TOTP enrollment, 2FA step, recovery codes

**Files:** Create `app/src/routes/totp.js`, `app/src/views/{twofa,totp-setup,recovery}.ejs`. Modify `app/src/server.js`. Test: `app/test/totp.test.js`

**Interfaces:**
- **Produces routes:**
  - `GET /security/totp/setup`: generates a secret into `req.session.totpSetup` and renders the QR (`qrcode.toDataURL(otpauthUri)`) plus the secret as text, in an element with `data-testid="totp-secret"`.
  - `POST /security/totp/confirm {code}`: stores the encrypted secret and sets `totp_enabled=1`. If the user has no recovery codes yet, it generates 10 and renders them once on `recovery.ejs` (`data-testid="recovery-codes"`).
  - `POST /security/totp/disable {password}`.
  - `GET /login/2fa`: lists the available methods (TOTP form, «Кілтпен растау» button, «Қалпына келтіру коды» form).
  - `POST /login/totp {code}`: on success, regenerate session → `/home`, record `last_totp_step`, reset `twofa_fail`.
  - `POST /login/recovery {code}`.
- **Lockout** (HARDENING=on): on the 5th failure set `locked_until = now + 15 min`. While locked: 423 with «Аккаунт уақытша бұғатталды».
- **Audit methods:** `totp`, `recovery`.

- [ ] Tests:
  - Enroll (read the secret from the rendered HTML, compute the code with `totpAt`) → `totp_enabled=1`, 10 recovery codes shown.
  - Login → 302 `/login/2fa`. `/home` → 302 `/login` while pending.
  - Correct code → `/home`, and the `sid` changed.
  - The same code again in a fresh login with HARDENING=on → 401 `replay`. With HARDENING=off → 302 `/home`.
  - Double submit with HARDENING=on: two agents both pass the password step, A submits code X → 302, B submits X → 401, and A's `/home` is still 200.
  - 5 wrong codes → the 6th (even if correct) → 423.
  - A recovery code works once, the second use fails, and the remaining count is 9.
  - The stored `totp_enc` does not contain the plaintext secret.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: totp enrollment, 2fa step, lockout, recovery codes`.

### Task 5: WebAuthn (2FA key and passkey)

**Files:** Create `app/src/routes/webauthn.js`, `app/public/webauthn.js`. Modify the views (security, twofa, login). Test: `app/test/webauthn.test.js`

**Interfaces — Produces JSON routes** (all POST, CSRF header):
- `/webauthn/register/options` (requireLogin) → `generateRegistrationOptions({ rpName, rpID, userName, userID: utf8 bytes of 'u'+id, excludeCredentials, authenticatorSelection:{ residentKey:'preferred', userVerification:'preferred' } })`. The challenge goes into the store under `reg:<sessionID>`.
- `/webauthn/register/verify {response, name}` → `verifyRegistrationResponse({ response, expectedChallenge, expectedOrigin: config.origin, expectedRPID: config.rpID, requireUserVerification:false })`. Stores `credential.{id, publicKey, counter, transports}`. Returns `{ok:true}` or 400 `{ok:false, error}`.
- `/webauthn/auth/options {mode:'2fa'|'passkey'}`:
  - `2fa` requires `pending` and uses `allowCredentials` of that user;
  - `passkey` has empty `allowCredentials`.
  - Store key `auth:<sessionID>`.
- `/webauthn/auth/verify {response}`:
  - Finds the credential by `response.id`. For `2fa` it must belong to the pending user.
  - `verifyAuthenticationResponse({ response, expectedChallenge, expectedOrigin, expectedRPID, credential:{ id, publicKey, counter } })`.
  - Rejects if `newCounter !== 0 && newCounter <= stored counter` (cloned-key reason `counter`), then updates the counter.
  - Regenerates the session → `{ok:true, redirect:'/home'}`.
  - Audit method `webauthn` or `passkey`, with `detail` holding the error message on failure.
- **Client** `public/webauthn.js`: uses `SimpleWebAuthnBrowser.startRegistration({optionsJSON})` / `startAuthentication({optionsJSON})`. The UMD bundle is served from `node_modules/@simplewebauthn/browser/dist/bundle/index.umd.min.js` at `/vendor/swa.js`. Shows Kazakh errors in an element with `data-testid="webauthn-error"`.

- [ ] Tests (the full ceremony is covered in Task 9 e2e; here only the server rules):
  - `auth/verify` without a prior `options` call → 400 «challenge».
  - `options` then `verify` with a bogus response → 400. A second `verify` → 400 «challenge» (single-use).
  - `register/options` while logged out → 302/401.
  - Options JSON has `rp.id === 'auth.sapar.test'`.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: webauthn registration, 2fa and passkey login`.

### Task 6: Security page and test API

**Files:** Create `app/src/routes/security.js`, `app/src/routes/testapi.js`, `app/src/views/security.ejs`. Test: `app/test/security-page.test.js`

**Interfaces — Produces:**
- **`GET /security`** shows:
  - TOTP status;
  - the key list (name, created, `POST /security/keys/:id/delete`, `POST /security/keys/:id/rename`);
  - the remaining recovery-code count, plus `POST /security/recovery/regenerate`;
  - the last 20 `auth_events` of the user.
- **`/__test/*`** is mounted only when `config.testApiToken` is set. It requires the header `x-test-token`.
  - `POST /__test/seed {users:[{username,password,totp:boolean}]}` → returns `[{username, totpSecret|null}]`;
  - `POST /__test/reset` clears all tables;
  - `GET /__test/events?since=ts`.

- [ ] Tests:
  - Delete the only key while TOTP is off → `/login` then goes straight to `/home` (no 2FA). Deleting another user's key → 404.
  - The events table shows the user's own rows only.
  - `/__test/seed` → 404 when the token is unset, 403 with a wrong token.
  - Seed with `totp:true` returns a secret that verifies with `totpAt`.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: security page, test api`.

### Task 7: Docker stand (certs, Nginx, compose)

**Files:** Create `scripts/gen-certs.sh`, `proxy/nginx.conf`, `app/Dockerfile`, `docker-compose.yml`, `docker-compose.demo.yml`, `.env.example`.

**Interfaces — Produces:**
- `certs/ca.crt`, `certs/real.{crt,key}` (SAN `auth.sapar.test`), `certs/phish.{crt,key}` (SAN `auth-sapar.test`).
- Compose services on network `stand` (internal, subnet `10.10.0.0/24`):
  - `app` (10.10.0.10:3000, env `HARDENING`, healthcheck);
  - `proxy` (10.10.0.2, aliases `auth.sapar.test`, `auth-sapar.test`, ports 443);
  - `phish` (10.10.0.20:4000);
  - `runner` (10.10.0.30, profile `runner`).
- Nginx: `auth.sapar.test` → `app:3000`; `auth-sapar.test` → `phish:4000`. Both set `X-Forwarded-For` and `X-Forwarded-Proto https`.
- Demo override: adds network `edge` to `proxy` and publishes `127.0.0.1:443:443`.

- [ ] Run `bash scripts/gen-certs.sh` → `openssl verify -CAfile certs/ca.crt certs/real.crt` prints `OK`.
- [ ] Run `docker compose up -d --build app proxy`, then `docker compose run --rm --entrypoint sh runner -c 'curl -s --cacert /certs/ca.crt https://auth.sapar.test/login'` → HTML containing «Кіру». (A temporary curl container on `stand` is fine if the runner does not exist yet.)
- [ ] Isolation check: `docker compose exec app node -e "fetch('https://example.com').then(()=>console.log('LEAK')).catch(()=>console.log('ISOLATED'))"` → `ISOLATED`.
- [ ] Commit `feat: docker stand with tls and isolated network`.

### Task 8: AitM phishing proxy

**Files:** Create `phish/package.json`, `phish/Dockerfile`, `phish/src/phish.js`. Test: `phish/test/phish.test.js`

**Interfaces — Produces:**
- `createPhish({ upstream: 'https://auth.sapar.test', realHost: 'auth.sapar.test', phishHost: 'auth-sapar.test', ca }) → http.Server`. It:
  - forwards every request upstream, rewriting `Host`, `Origin` and `Referer` to the real host;
  - rewrites `Location` headers and `text/html` / `application/json` / `text/javascript` bodies from `auth.sapar.test` to `auth-sapar.test`;
  - strips `Domain=` from `Set-Cookie`.
- **Loot:** it logs to an in-memory list plus `/data/loot.jsonl`:
  - urlencoded POST bodies to `/login`, `/login/totp`, `/login/recovery` (`type:'creds'`);
  - every upstream `Set-Cookie: sid=` (`type:'cookie'`).
- **`GET /__loot`** (only from the stand subnet) → the JSON list. **`POST /__loot/clear`** empties it.
- **Pure helpers:** `rewriteBody(str, realHost, phishHost) → string`, `rewriteSetCookie(header) → string`, exported for tests.

- [ ] Tests:
  - `rewriteBody('https://auth.sapar.test/x "auth.sapar.test"')` replaces both occurrences.
  - `rewriteSetCookie('sid=abc; Path=/; Domain=auth.sapar.test; HttpOnly; Secure')` drops `Domain`.
  - With a local HTTP upstream stub: POST `/login` through the phish is captured as creds and the upstream `Set-Cookie` is captured as a cookie.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: aitm phishing proxy for stand`.

### Task 9: Runner base and e2e smoke

**Files:** Create `runner/{package.json,Dockerfile}`, `runner/lib/{browser,stats,http,prng}.js`, `runner/smoke.js`.

**Interfaces — Produces:**
- `runner/Dockerfile`: `FROM mcr.microsoft.com/playwright:v1.66.1-noble`. Installs `libnss3-tools`. The entrypoint adds `/certs/ca.crt` to `sql:$HOME/.pki/nssdb` with `certutil -A -t "C,," -n stand-ca`, because Chromium disables WebAuthn on certificate errors, so `ignoreHTTPSErrors` must NOT be used.
- `newVictim() → { browser, context, page, cdp, authenticatorId, close() }`: Chromium plus a CDP virtual authenticator `{protocol:'ctap2', transport:'internal', hasResidentKey:true, hasUserVerification:true, isUserVerified:true, automaticPresenceSimulation:true}`.
- `flows.register(page, base, user, pw)`, `flows.enrollTotp(page, base) → secret`, `flows.enrollKey(page, base, name)`, `flows.login(page, base, user, pw, method:'password'|'totp'|'webauthn'|'passkey', {secret}) → { ok, ms }`.
- `mean(xs)`, `std(xs)` (sample, n−1), `summarize(seriesArrays) → { n, series, mean, std, perSeries:[...] }`, `writeCsv(path, rows)`, `writeJson(path, obj)`.
- `mulberry32(seed) → () => float`.
- `http.js`: `jar()`, `request(jar, method, url, {form, json, headers})` using undici with the CA, cookie jar, and CSRF scraped from HTML (`name="_csrf" value="..."`).

- [ ] Run `docker compose --profile runner run --rm runner node smoke.js`. For each of the 4 methods: register a fresh user, enroll, log out, log in via `https://auth.sapar.test` → it prints `smoke <method> ok` four times and exits 0.
- [ ] Commit `feat: runner with virtual authenticator, e2e smoke`.

### Task 10: Experiments E1–E6 and summary

**Files:** Create `runner/experiments/e1-phishing.js` … `e6-ux.js`, `runner/summarize.js`, `scripts/run-experiments.sh`.

Every experiment script:
- writes `results/<hardening>/<eN>/raw.csv` (one row per trial: `series, trial, method, outcome, ms, detail`);
- writes `summary.json` (through `summarize`);
- calls `POST /__test/reset` between series;
- reads `SEED`, `N`, `SERIES=3`.

| Script | Per trial | N | Outcome field |
|---|---|---|---|
| e1-phishing | Victim registers and enrolls a method on the real site, then logs in via `https://auth-sapar.test`. The attacker takes the latest `type:'cookie'` loot and GETs `https://auth.sapar.test/home` with it. For webauthn/passkey, also record the browser error text and the server audit `detail`. | 10 per method × 4 methods | `session_hijacked` true/false |
| e2-totp-bruteforce | Seeded TOTP user. The password step via HTTP, then random 6-digit codes (PRNG) until success, a 423 response, or 1000 attempts. | 3 | attempts, locked, success, attempts/s. Plus the analytic probability `p = 1-(1-3/10^6)^k` for k = attempts |
| e3-totp-replay | Log in with a valid code, log out, log in again with the same code within the step (wait for a fresh step start first). | 30 | `replay_accepted` |
| e4-stuffing | Seed 50 users with passwords from a PRNG-generated synthetic "leak" list: 20 password-only and 30 with TOTP. The attacker knows only the leaked login/password pairs, not the TOTP secrets, and tries each pair over HTTP. | 1 pass (50 accounts) | `compromised` = reached `/home` |
| e5-webauthn-replay | Capture the `/webauthn/auth/verify` request body via `page.route`, let the login finish, then replay the body in a new HTTP session after fetching new options. | 30 | `replay_accepted` |
| e6-ux | Legit login per method: wall time from `goto('/login')` to `/home` loaded, fixed user-action count per method (password 3, totp 5, webauthn 4, passkey 1). Server `duration_ms` comes from `/__test/events`. Clock skew: codes for offsets −90, −60, −30, 0, +30, +60, +90 s. | 30 per method; skew 10 per offset | `ms`, `server_ms`, `accepted` |

- **`scripts/run-experiments.sh`:**
  - runs `gen-certs` if `certs/` is missing;
  - runs e1–e6 for `HARDENING` in `on off` (restarting `app` with that env each time);
  - runs `node summarize.js` → `results/summary.md` (one Markdown table per experiment: method/setting, mean ± std, n).
- **Baseline comparisons** that `summary.md` must show:
  - E1: password vs +TOTP vs +WebAuthn vs passkey;
  - E2 and E3: off vs on;
  - E4: password-only vs MFA accounts.

- [ ] For each script, run it alone with `N=2 SERIES=1` → produces non-empty `raw.csv`. Commit each script as it passes (`feat: experiment eN`).
- [ ] Run `bash scripts/run-experiments.sh` (background, it can take a while) → `results/summary.md` exists with 6 tables.
- [ ] Sanity check: E1 password and TOTP hijack rate > 0; webauthn and passkey hijack rate == 0. E3 on == 0%, off == 100%. If not, debug before committing (systematic-debugging).
- [ ] Commit `results: experiment runs (seed 42)`.

### Task 11: README and stand/test docs

**Files:** Create `README.md`, `docs/stand.md`, `docs/test-scenarios.md`.

- `README.md` (Kazakh):
  - what the project is;
  - requirements;
  - `bash scripts/gen-certs.sh && docker compose up -d --build`;
  - running tests (`cd app && npm test`);
  - running experiments;
  - the demo with a real authenticator (hosts entries `127.0.0.1 auth.sapar.test auth-sapar.test`, trusting `certs/ca.crt`, `docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d`);
  - the ethics/isolation note.
- `docs/stand.md`: В.1-style table (node, role, image, IP, resources), network diagram as Mermaid, isolation notes.
- `docs/test-scenarios.md`: Г.1-style table filled from `results/summary.md` (scenario, ATT&CK, expected, result).
- [ ] Verify: every number in `docs/test-scenarios.md` appears in `results/summary.md`.
- [ ] Commit `docs: readme, stand and test scenario docs`.
