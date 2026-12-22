# Зертханалық стенд сипаттамасы (В қосымшасы)

Стенд Docker Compose арқылы бір командамен көтеріледі. Барлық түйін `stand` желісінде орналасқан (`internal: true`, 10.10.0.0/24), сондықтан сыртқы желіге шығу мүмкін емес. Оқшаулау тексерілді: `app` контейнерінен `https://example.com` мекенжайына сұрау жіберілгенде нәтиже `ISOLATED` болды.

## В.1-кесте – Стенд құрамы

| Түйін | Рөлі | ОЖ / бейне | IP-адрес | Ресурстар |
|---|---|---|---|---|
| `app` | Қорғалатын түйін: «Сапар Логистика» порталы (Node.js 22, Express 5, SQLite) | `node:22-alpine` | 10.10.0.10:3000 | 1 vCPU, 512 МБ |
| `proxy` | TLS шлюзі, `auth.sapar.test` және `auth-sapar.test` домендері | `nginx:1.27-alpine` | 10.10.0.2:443 | 0,5 vCPU, 128 МБ |
| `phish` | Шабуыл генераторы: AitM фишинг проксиі (`auth-sapar.test`) | `node:22-alpine` | 10.10.0.20:4000 | 0,5 vCPU, 256 МБ |
| `runner` | Шабуыл және жүктеме генераторы: Playwright + Chromium, CDP виртуалды FIDO2 аутентификаторы | `mcr.microsoft.com/playwright:v1.66.1-noble` | 10.10.0.30 | 2 vCPU, 2 ГБ |

## Желілік схема

```mermaid
flowchart LR
  subgraph stand["stand желісі 10.10.0.0/24 (internal: true, интернетке шығу жоқ)"]
    runner["runner 10.10.0.30<br/>құрбан браузері + шабуылдаушы скрипттері"]
    proxy["proxy 10.10.0.2<br/>Nginx TLS :443"]
    app["app 10.10.0.10:3000<br/>портал + SQLite"]
    phish["phish 10.10.0.20:4000<br/>AitM проксиі"]
    runner -- "https://auth.sapar.test" --> proxy
    runner -- "https://auth-sapar.test" --> proxy
    proxy -- "auth.sapar.test" --> app
    proxy -- "auth-sapar.test" --> phish
    phish -- "https://auth.sapar.test (сұрауларды жеткізу)" --> proxy
  end
```

Сенім шекаралары:
1. Браузер ↔ `proxy` (TLS, стенд CA-сы).
2. `proxy` ↔ `app` (ішкі HTTP; `app` тек `X-Forwarded-*` тақырыптарына сенеді, `trust proxy = 1`).
3. Шабуылдаушы аймағы (`phish`, `runner`-дегі шабуыл скрипттері). Ол порталға тек `proxy` арқылы, кез келген сыртқы клиент сияқты жетеді.

## Бағдарламалық қамтамасыз ету нұсқалары

- Node.js 22, Express 5.3, express-session 1.19, EJS 3.1, qrcode 1.5
- @simplewebauthn/server 14.2 және @simplewebauthn/browser 14.2
- Nginx 1.27, Playwright 1.66 (Chromium), Docker Compose v5, OpenSSL

## Іске қосу

```bash
bash scripts/setup.sh          # .env (кездейсоқ құпиялар) + стенд CA және сертификаттар
docker compose up -d --build   # app, proxy, phish
bash scripts/run-experiments.sh   # E1–E6, екі режимде; results/summary.md
```

## Деректер және этика

- Тек синтетикалық оқу аккаунттары қолданылады (`e1…`, `leak000…` т.б.), олар скрипттермен генерацияланады.
- Құпиялар (`SESSION_SECRET`, `TOTP_ENC_KEY`, `TEST_API_TOKEN`) тек `.env` файлында сақталады, ал ол репозиторийге түспейді.
- Фишинг проксиі тек `stand` желісінің ішінде жұмыс істейді. Ол тек өз порталымызға бағытталған.
