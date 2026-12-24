# Веб-қосымшаға FIDO2/WebAuthn және TOTP аутентификациясын енгізу

«Компьютерлік жүйелер мен желілердің қауіпсіздік жүйелерін әзірлеу» пәні бойынша емтихандық жоба (4-кестедегі №10 тақырып).

Шартты тапсырыс беруші – ойдан шығарылған «Сапар Логистика» ЖШС көлік-логистикалық компаниясы. Оның қызметкерлер порталына көпфакторлы аутентификация енгізіледі және оның фишингке төзімділігі оқшауланған стендте өлшенеді.

## Не бар

- **Портал (`app/`):**
  - тіркелу, құпиясөзбен кіру (scrypt);
  - TOTP (RFC 6238, өз іске асыруымыз, QR-код);
  - FIDO2/WebAuthn: екінші фактор ретінде де, құпиясөзсіз passkey ретінде де;
  - қалпына келтіру кодтары, кіру журналы.
- **Қорғау шаралары:**
  - TOTP replay қорғауы;
  - 5 қате әрекеттен кейін аккаунтты 15 минутқа бұғаттау;
  - IP бойынша кіру шектеуі (5 минутта 20 әрекет);
  - бір реттік WebAuthn challenge (TTL 5 минут);
  - origin және RP ID тексеру, signCount тексеру;
  - CSRF, `HttpOnly`/`Secure`/`SameSite` cookie, сессия ID-ін жаңарту;
  - TOTP құпиясы AES-256-GCM-мен шифрланады.

  `HARDENING=off` айнымалысы алғашқы үш шараны өшіреді. Бұл салыстыруға арналған базалық нұсқа.
- **Стенд (`docker-compose.yml`):** оқшауланған желі, Nginx TLS, AitM фишинг проксиі (`phish/`), эксперимент жүргізуші (`runner/`). Толығырақ: [docs/stand.md](docs/stand.md).
- **Эксперименттер (`runner/experiments/`):** E1–E6. Нәтижелер `results/` қалтасында, тест сценарийлерінің кестесі: [docs/test-scenarios.md](docs/test-scenarios.md).

## Талаптар

- Docker 24+ және Docker Compose v2+
- Node.js 22.13+ (тек unit-тесттер мен `scripts/setup.sh` үшін)
- OpenSSL

## Іске қосу

```bash
bash scripts/setup.sh                 # .env және стенд сертификаттары
docker compose up -d --build          # портал + proxy + phish
docker compose --profile runner run --rm runner   # түтін тесті: 4 кіру әдісі
```

Unit-тесттер:

```bash
cd app && npm ci && npm test
cd ../phish && npm test
```

Барлық эксперимент екі режимде (off/on) жүреді. Ол 30–60 минут алуы мүмкін:

```bash
bash scripts/run-experiments.sh
```

Тек таңдалған эксперименттерді іске қосу:

```bash
bash scripts/run-experiments.sh e1-phishing e3-totp-replay
```

## 🚀 Жылдам қосу (қорғауға)

Бір команда — стендті көтереді, дайын болғанша күтеді, нағыз сайтты **Chrome-да** өзі ашады (hosts пен сертификатты да тексереді):

```bash
bash scripts/demo.sh
```

Немесе жұмыс үстеліндегі **«🚀 Сапар демо — ҚОСУ»** таңбасын қос шертіңіз. Тоқтату: `bash scripts/demo-down.sh` (не «⏹ ТОҚТАТУ» таңбасы).

Ашылған соң: тіркелу → кілт/passkey (телефон-QR) → TOTP (Google Authenticator) → жалған сайтта (`https://auth-sapar.test`) кілттің жұмыс істемеуін көрсету. Толық реті: [docs/qorgau-nusqauly.md](docs/qorgau-nusqauly.md).

> Назар: телефон-QR кілт пен Google Authenticator **Chrome-да** істейді (Firefox не Claude браузерінде емес) — сертификат Chrome-ға импортталған.

## Порталды жылдам көру (стендсіз)

```bash
bash scripts/dev-local.sh
```

`http://localhost:3000` ашыңыз. Chrome WebAuthn-ға localhost-та TLS-сіз рұқсат береді, сондықтан Windows Hello, телефон немесе YubiKey арқылы кілт қосуға болады. Құпиялар мен дерекқор әр іске қосқанда жаңадан жасалады. Фишинг демонстрациясы үшін төмендегі стенд режимі қажет.

## Нақты кілтпен демонстрация (хост браузері)

1. `/etc/hosts` файлына мына жолды қосыңыз: `127.0.0.1 auth.sapar.test auth-sapar.test`
2. `certs/ca.crt` сертификатын браузерге сенімді CA ретінде импорттаңыз (Chrome: Settings → Privacy and security → Security → Manage certificates → Authorities → Import).
3. Демо режимін іске қосыңыз:

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build
   ```

   Бұл кезде proxy тек `127.0.0.1:443` портына шығады.
4. `https://auth.sapar.test` ашыңыз да, тіркеліңіз. «Қауіпсіздік» бетінде кілт қосыңыз (телефон, Windows Hello, YubiKey) немесе TOTP қосыңыз.
5. Фишингті көрсету үшін `https://auth-sapar.test` ашыңыз:
   - құпиясөз және TOTP арқылы кіру сәтті өтеді, ал шабуылдаушы `http://10.10.0.20:4000/__loot` арқылы cookie-ді алады (стенд ішінен);
   - кілт жалған доменде жұмыс істемейді.

## Қорғау нұсқаулығы

Комиссияға көрсетуге арналған қадамдық нұсқаулық (не айту, нені басу, не үшін): [docs/qorgau-nusqauly.md](docs/qorgau-nusqauly.md). Толық стендті іске қосу: `bash scripts/demo-up.sh`.

## Автоматты демонстрация (скриншоттар)

Стенд іске қосылып тұрғанда (`docker compose up -d --build`) мына команда виртуалды FIDO2 кілтімен бүкіл сценарийді ойнатып, әр қадамның скриншотын `demo-out/` қалтасына салады:

```bash
mkdir -p demo-out
HOST_UID=$(id -u) HOST_GID=$(id -g) docker compose --profile runner run --rm \
  -v "$PWD/demo-out:/out" -v "$PWD/runner/demo.js:/runner/demo.js:ro" runner node demo.js
```

Көрсетілетіні: кілт қосу → passkey арқылы кіру → жалған доменде сол кілттің жұмыс істемеуі → TOTP аккаунтының фишинг арқылы ұрлануы → шабуылдаушының ұрланған cookie-мен нақты сайтқа кіруі.

## Түсіндірме жазба мен презентация

ТЖ (`report/ТЖ.docx`) мен презентация (`report/Презентация.pptx`) `results/` деректерінен скриптпен құрастырылады, сондықтан ондағы сандар репозиторийдегі нәтижелермен сәйкес келеді. LibreOffice (`soffice`), `pdftotext` және ImageMagick қажет.

```bash
cd report/build && npm ci
node build.js        # ТЖ.docx + ТЖ.pdf (мазмұндағы беттер PDF бойынша есептеледі)
node slides.js       # Презентация.pptx
node scenarios.js    # docs/test-scenarios.md
```

## Этика және оқшаулау

Барлық шабуыл тек өз стендіміздің ішінде, тек өз порталымызға қарсы жүргізіледі. `stand` желісі `internal: true`, яғни сыртқы желіге шығу жоқ. Нақты дербес деректер қолданылмайды. Тест API (`/__test/*`) тек `TEST_API_TOKEN` берілгенде қосылады және тек стендке арналған.

## Құрылымы

```
app/        портал (src/security/* – криптографиялық логика, src/routes/* – маршруттар)
phish/      AitM фишинг проксиі (тек стенд)
runner/     Playwright эксперименттері, statistics, summarize
proxy/      nginx.conf
scripts/    setup.sh, gen-certs.sh, run-experiments.sh
results/    эксперимент нәтижелері (raw.csv, summary.json, summary.md)
docs/       стенд, тест сценарийлері, дизайн және жоспар
```
