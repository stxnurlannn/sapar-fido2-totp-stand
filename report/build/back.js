// Қорытынды, әдебиеттер тізімі, қосымшалар (А–Д)
const { d, FONT, BODY, p, h1, h2, bullets, numbered, table, listing, snippetFind, setAppendix, blank } = require('./lib');
const { load, m, pct, kz } = require('./results');

const appendixTitle = (letter, title) => {
  require('./lib').headings.push({ level: 1, text: `${letter} ҚОСЫМШАСЫ. ${title}`, search: `${letter} ҚОСЫМШАСЫ` });
  return [
  new d.Paragraph({
    heading: d.HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    alignment: d.AlignmentType.CENTER,
    spacing: { after: 0, line: 240 },
    children: [new d.TextRun({ text: `${letter} ҚОСЫМШАСЫ`, bold: true, font: FONT, size: BODY })],
  }),
  new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 280, line: 240 }, children: [new d.TextRun({ text: title, bold: true, font: FONT, size: BODY })] }),
  ];
};

function conclusion() {
  const e1 = (k) => m('on', 'e1-phishing', k, 'hijack_rate');
  const ux = (k) => m('on', 'e6-ux', k, 'login_ms');
  const e2on = load('on', 'e2-totp-bruteforce');
  return [
    h1('Қорытынды'),
    p('Жобада «Сапар Логистика» ЖШС шартты компаниясының қызметкерлер порталына FIDO2/WebAuthn және TOTP аутентификациясы енгізілді. Олардың тиімділігі оқшауланған зертханалық стендте эксперименттік түрде бағаланды. Қойылған міндеттер толық орындалды:'),
    ...numbered([
      'Қорғалатын активтер анықталды. Үш бұзушы түрі үшін STRIDE және MITRE ATT&CK (жеті техника) бойынша қауіп моделі құрылды. Стандарттарға (NIST SP 800-63B, ISO/IEC 27001:2022, NIST CSF 2.0, ҚР Бірыңғай талаптары) сәйкес 13 функционалдық және қауіпсіздік талабы тұжырымдалды.',
      'Сегіз соңғы ғылыми жұмыс пен өнеркәсіптік шешімдерге шолу жасалды. Шағын ұйымға арналған, кіру әдістерін бір AitM шабуылына қарсы сандық түрде салыстыратын ашық стендтің жоқтығы анықталды.',
      'Аутентификация күйлер машинасы ретінде жобаланды, ал жүйенің өз қауіпсіздігі (шифрлау, тұрақты уақытта салыстыру, сессияны жаңарту, CSRF, журналдау) қамтамасыз етілді.',
      'Құпиясөз (scrypt), TOTP (RFC 6238, өз іске асыруымыз), WebAuthn (екінші фактор және passkey) және қалпына келтіру кодтары бар портал іске асырылды. Оған 41 модульдік тест жазылды.',
      'AitM фишинг проксиі мен Playwright негізіндегі шабуыл генераторы бар оқшауланған стенд бір командамен қайта құрылатын етіп жасалды.',
      'Алты эксперимент екі режимде, әрқайсысы үш сериямен жүргізілді.',
    ]),
    p(`**Негізгі сандық нәтижелер.** AitM фишинг кезінде тек құпиясөз бен құпиясөз + TOTP әдістерінде сессияны ұрлау үлесі ${pct(e1('password'))} және ${pct(e1('totp'))} болды. Ал құпиясөз + WebAuthn және passkey әдістерінде бұл үлес ${pct(e1('webauthn'))} және ${pct(e1('passkey'))} болды. Бұғаттау TOTP іріктеуінің 50 % сәттілігіне жету уақытын ${kz(load('off', 'e2-totp-bruteforce').analytic.hours_to_50pct, 1)} сағаттан ≈ ${Math.round(e2on.analytic.hours_to_50pct).toLocaleString('ru-RU')} сағатқа дейін ұзартты. Replay қорғауы ұсталған TOTP кодының қайта қабылдануын ${pct(m('off', 'e3-totp-replay', 'replay', 'accepted_rate'))}-дан ${pct(m('on', 'e3-totp-replay', 'replay', 'accepted_rate'))}-ға дейін азайтты. MFA credential stuffing кезінде бұзылған аккаунттар үлесін ${pct(m('off', 'e4-stuffing', 'password_only', 'compromised_rate'))}-дан ${pct(m('off', 'e4-stuffing', 'mfa_totp', 'compromised_rate'))}-ға дейін төмендетті. Passkey арқылы кіру ${kz(ux('passkey').mean, 0)} мс-ты және 1 әрекетті алды, ал TOTP – ${kz(ux('totp').mean, 0)} мс-ты және ең көп, 5 әрекетті.`),
    p('**Тапсырыс берушіге ұсынымдар:**'),
    ...bullets([
      'қызметкерлерге негізгі әдіс ретінде passkey-ді (platform аутентификаторы: Windows Hello, Touch ID, Android) енгізу, ал әкімшілер мен қаржы қызметкерлеріне аппараттық кілтті міндетті ету;',
      'TOTP-ты тек өтпелі кезеңге және резерв ретінде қалдыру, ал кілті бар пайдаланушылар үшін оны біртіндеп өшіру (downgrade шабуылына қарсы);',
      'қалпына келтіру процесін күшейту: кодтарды қауіпсіз сақтау жөнінде нұсқау беру, кілттер тізімінің өзгеруі туралы хабарлама жіберу;',
      'қызметкерлерді фишинг белгілері және кілттің жалған доменде жұмыс істемеуінің мәні туралы оқыту.',
    ]),
    p('**Даму бағыттары:** порталды OpenID Connect арқылы басқа ішкі жүйелермен біріктіру (SSO); құрылғыға байланған сессияларды (DBSC) қолдау; нақты пайдаланушылармен (оқу аккаунттарында) UX зерттеуін жүргізу; FIDO Metadata Service арқылы аутентификатор түрлерін бақылау.'),
  ];
}

const REFS = [
  'Ulqinaku E., Assal H., Abdou A., Chiasson S., Čapkun S. Is Real-time Phishing Eliminated with FIDO? Social Engineering Downgrade Attacks against FIDO Protocols // Proceedings of the 30th USENIX Security Symposium. – 2021. – P. 3811–3828.',
  'Kondracki B., Azad B.A., Starov O., Nikiforakis N. Catching Transparent Phish: Analyzing and Detecting MITM Phishing Toolkits // Proceedings of the 2021 ACM SIGSAC Conference on Computer and Communications Security (CCS \'21). – 2021. – P. 36–50. – DOI: 10.1145/3460120.3484765.',
  'Barbosa M., Boldyreva A., Chen S., Warinschi B. Provable Security Analysis of FIDO2 // Advances in Cryptology – CRYPTO 2021. Lecture Notes in Computer Science. – Vol. 12827. – Springer, 2021. – DOI: 10.1007/978-3-030-84252-9_5.',
  'Lassak L., Hildebrandt A., Golla M., Ur B. "It\'s Stored, Hopefully, on an Encrypted Server": Mitigating Users\' Misconceptions About FIDO2 Biometric WebAuthn // Proceedings of the 30th USENIX Security Symposium. – 2021. – P. 91–108.',
  'Bindel N., Cremers C., Zhao M. FIDO2, CTAP 2.1, and WebAuthn 2: Provable Security and Post-Quantum Instantiation // 2023 IEEE Symposium on Security and Privacy (SP). – 2023. – P. 1471–1490. – DOI: 10.1109/SP46215.2023.10179454.',
  'Würsching L., Putz F., Haesler S., Hollick M. FIDO2 the Rescue? Platform vs. Roaming Authentication on Smartphones // Proceedings of the 2023 CHI Conference on Human Factors in Computing Systems. – 2023. – DOI: 10.1145/3544548.3580993.',
  'Gilsenan C., Shakir F., Alomar N., Egelman S. Security and Privacy Failures in Popular 2FA Apps // Proceedings of the 32nd USENIX Security Symposium. – 2023. – P. 2079–2096.',
  'Daffalla A., Bhattacharya A., Wilder J., Chatterjee R., Dell N., Bellini R., Ristenpart T. A Framework for Abusability Analysis: The Case of Passkeys in Interpersonal Threat Models // Proceedings of the 34th USENIX Security Symposium. – 2025. – P. 7819–7838.',
  'Web Authentication: An API for accessing Public Key Credentials – Level 2. W3C Recommendation. – W3C, 2021. – URL: https://www.w3.org/TR/webauthn-2/',
  'Client to Authenticator Protocol (CTAP). Version 2.1. – FIDO Alliance, 2021.',
  'RFC 6238. TOTP: Time-Based One-Time Password Algorithm / D. M\'Raihi, S. Machani, M. Pei, J. Rydell. – IETF, 2011.',
  'RFC 4226. HOTP: An HMAC-Based One-Time Password Algorithm / D. M\'Raihi et al. – IETF, 2005.',
  'NIST SP 800-63B-4. Digital Identity Guidelines: Authentication and Authenticator Management. – Gaithersburg: NIST, 2025.',
  'ISO/IEC 27001:2022. Information security, cybersecurity and privacy protection – Information security management systems – Requirements. – Geneva: ISO, 2022.',
  'The NIST Cybersecurity Framework (CSF) 2.0. – Gaithersburg: NIST, 2024. – DOI: 10.6028/NIST.CSWP.29.',
  'Ақпараттық-коммуникациялық технологиялар және ақпараттық қауіпсіздікті қамтамасыз ету саласындағы бірыңғай талаптар: ҚР Үкіметінің 2016 жылғы 20 желтоқсандағы № 832 қаулысы.',
  'Қазақстан Республикасының 2013 жылғы 21 мамырдағы № 94-V «Дербес деректер және оларды қорғау туралы» Заңы.',
  'MITRE ATT&CK [Электрондық ресурс]. – URL: https://attack.mitre.org',
  'OWASP Cheat Sheet Series: Authentication, Multifactor Authentication [Электрондық ресурс]. – URL: https://cheatsheetseries.owasp.org',
  'Инструкция по подготовке и оформлению выпускных работ/проектов и курсовых работ/проектов: И УЕ 203-2022. Издание третье. – Актау: Университет Есенова, 2025. – 26 с.',
  'Card S.K., Moran T.P., Newell A. The Keystroke-Level Model for User Performance Time with Interactive Systems // Communications of the ACM. – 1980. – Vol. 23, No. 7. – P. 396–410.',
];

function references() {
  return [h1('Пайдаланылған әдебиеттер тізімі'), ...REFS.map((r, i) => p(`${i + 1} ${r}`, { align: d.AlignmentType.JUSTIFIED }))];
}

function scenarioRows() {
  const r = (mode, exp, g, k) => pct(m(mode, exp, g, k));
  return [
    ['1', 'AitM фишинг, тек құпиясөз', 'T1557, T1539', 'Сессия ұрланады (базалық нұсқа)', `ASR ${r('on', 'e1-phishing', 'password', 'hijack_rate')}`],
    ['2', 'AitM фишинг, құпиясөз + TOTP', 'T1557, T1539', 'Сессия ұрланады (TOTP фишингке төзімсіз)', `ASR ${r('on', 'e1-phishing', 'totp', 'hijack_rate')}`],
    ['3', 'AitM фишинг, құпиясөз + WebAuthn', 'T1557, T1539', 'Кілт жалған доменде жұмыс істемейді', `ASR ${r('on', 'e1-phishing', 'webauthn', 'hijack_rate')}`],
    ['4', 'AitM фишинг, passkey', 'T1557, T1539', 'Кілт жалған доменде жұмыс істемейді', `ASR ${r('on', 'e1-phishing', 'passkey', 'hijack_rate')}`],
    ['5', 'TOTP іріктеу', 'T1110.001', '5 қатеден кейін бұғаттау', `бұғаттау ${r('on', 'e2-totp-bruteforce', 'bruteforce', 'locked')}; ${kz(m('on', 'e2-totp-bruteforce', 'bruteforce', 'attempts').mean, 0)} әрекет`],
    ['6', 'TOTP кодын қайта қолдану', 'T1111', 'Қабылданбайды', `қабылданды ${r('on', 'e3-totp-replay', 'replay', 'accepted_rate')}`],
    ['7', 'Credential stuffing, тек құпиясөз', 'T1110.004', 'IP шектеуі сұраулардың бір бөлігін тоқтатады', `бұзылды ${r('on', 'e4-stuffing', 'password_only', 'compromised_rate')}`],
    ['8', 'Credential stuffing, TOTP қосулы', 'T1110.004', '2FA бетінде тоқтайды', `бұзылды ${r('on', 'e4-stuffing', 'mfa_totp', 'compromised_rate')}`],
    ['9', 'WebAuthn жауабын қайта жіберу', 'T1550', 'Challenge сәйкес келмейді', `қабылданды ${r('on', 'e5-webauthn-replay', 'replay_new_challenge', 'accepted_rate')}`],
    ['10', 'Заңды кіру, 4 әдіс', '—', 'Барлығы сәтті өтеді', `${r('on', 'e6-ux', 'password', 'success_rate')} … ${r('on', 'e6-ux', 'passkey', 'success_rate')}`],
    ['11', 'TOTP, сағат ауытқуы ±30 с', '—', 'Қабылданады', `${r('on', 'e6-ux', 'totp_skew_-30s', 'accepted_rate')} / ${r('on', 'e6-ux', 'totp_skew_+30s', 'accepted_rate')}`],
    ['12', 'TOTP, сағат ауытқуы ±60 с', '—', 'Қабылданбайды', `${r('on', 'e6-ux', 'totp_skew_-60s', 'accepted_rate')} / ${r('on', 'e6-ux', 'totp_skew_+60s', 'accepted_rate')}`],
  ];
}
const SCEN_HEAD = ['№', 'Сценарий', 'ATT&CK', 'Күтілетін әрекет', 'Нәтиже'];

function appendices() {
  const out = [];
  setAppendix('А');
  out.push(...appendixTitle('А', 'Негізгі код листингтері'));
  out.push(p('Толық бастапқы код жоба репозиторийінде орналасқан. Мұнда криптографиялық логиканың негізгі модульдері келтірілген.'));
  out.push(...listing('Құпиясөзді хэштеу (app/src/security/password.js)', snippetFind('app/src/security/password.js', 'const PARAMS', 18)));
  out.push(...listing('HOTP/TOTP кодын есептеу (app/src/security/totp.js)', snippetFind('app/src/security/totp.js', '// HOTP: HMAC-SHA1', 10)));
  out.push(...listing('TOTP құпиясын шифрлау (app/src/security/cryptobox.js)', snippetFind('app/src/security/cryptobox.js', 'function encrypt', 7)));

  setAppendix('Б');
  out.push(...appendixTitle('Б', 'Зертханалық стенд сипаттамасы'));
  out.push(p('Стенд құрамы 8-кестеде, желілік схемасы 1-суретте берілген. Бұл қосымшада стендті қайта құру үшін қажет мәліметтер келтірілген.'));
  out.push(...table('Бағдарламалық қамтамасыз ету нұсқалары', ['Компонент', 'Нұсқа'], [
    ['Node.js', '22 (node:22-alpine)'], ['Express / express-session / EJS', '5.3 / 1.19 / 3.1'], ['@simplewebauthn/server, /browser', '14.2'], ['qrcode', '1.5'], ['Nginx', '1.27-alpine'], ['Playwright (Chromium)', '1.66.1'], ['Docker / Docker Compose', '29 / v5'], ['OpenSSL', 'жүйелік'],
  ], [5, 4]));
  out.push(...table('IP-адрестеу жоспары', ['Желі / түйін', 'Адрес', 'Ескертпе'], [
    ['stand (internal)', '10.10.0.0/24', 'сыртқа шығу жоқ'], ['proxy', '10.10.0.2', 'бүркеншік аттар: auth.sapar.test, auth-sapar.test'], ['app', '10.10.0.10', 'тек ішкі порт 3000'], ['phish', '10.10.0.20', '/__loot тек 10.10.0.0/24-тен'], ['runner', '10.10.0.30', 'profile: runner'], ['edge (тек демо)', 'Docker әдепкі', 'proxy → 127.0.0.1:443'],
  ], [3, 3, 5]));
  out.push(p('Стендті іске қосу:', { keepNext: true }));
  out.push(...listing('Стендті іске қосу командалары', ['git clone <репозиторий> && cd <репозиторий>', 'bash scripts/setup.sh', 'docker compose up -d --build', 'docker compose --profile runner run --rm runner      # түтін тесті', 'bash scripts/run-experiments.sh                       # E1–E6, off/on'].join('\n')));

  setAppendix('В');
  out.push(...appendixTitle('В', 'Тестілеу сценарийлері және нәтижелері'));
  out.push(...table('Тестілеу сценарийлері және нәтижелері (HARDENING=on, 3 серия)', SCEN_HEAD, scenarioRows(), [1, 5, 3, 4, 4]));
  out.push(p('Әр сценарий 3 сериямен қайталанды. Шикі нәтижелер репозиторийдің `results/` қалтасында сақталған, жиынтығы `results/summary.md` файлында.'));

  setAppendix('Г');
  out.push(...appendixTitle('Г', 'Этикалық міндеттеме'));
  out.push(p('Мен, _________________________ (Т.А.Ә., тобы), «Компьютерлік жүйелер мен желілердің қауіпсіздік жүйелерін әзірлеу» пәні бойынша емтихандық жобаны орындау кезінде мына міндеттемелерді аламын:'));
  out.push(...bullets([
    'шабуыл техникалары мен тестілеу құралдарын тек өзіме тиесілі оқшауланған зертханалық стенд ішінде қолданамын;',
    'университеттің, үшінші тұлғалардың және интернеттегі жүйелерді сканерлемеймін, оларға шабуыл жасамаймын және олардың осалдықтарын тексермеймін;',
    'жұмыс істейтін зиянды бағдарламаларды жасамаймын, жетілдірмеймін және таратпаймын;',
    'нақты ұйымдардың деректерін, журналдарын және нақты адамдардың дербес деректерін пайдаланбаймын;',
    'жоба барысында кездейсоқ анықталған нақты жүйелердің осалдықтары туралы тек жетекшіге хабарлаймын және оларды жарияламаймын.',
  ]));
  out.push(p('Осы міндеттемелерді бұзу Академиялық адалдық саясатына сәйкес шараларға және Қазақстан Республикасының заңнамасына сәйкес жауапкершілікке әкелетіні маған түсіндірілді.'));
  out.push(blank(), p('Қолы: ______________          Күні: «____» __________ 20__ ж.', { noIndent: true }));

  setAppendix('Д');
  out.push(...appendixTitle('Д', 'Жасанды интеллектіні пайдалану декларациясы'));
  out.push(p('Мен, _________________________ (Т.А.Ә., тобы), «Веб-қосымшаға FIDO2/WebAuthn және TOTP аутентификациясын енгізу» тақырыбындағы емтихандық жобаны орындау кезінде жасанды интеллект құралдарын төменде көрсетілген көлемде пайдаланғанымды растаймын.'));
  out.push(p('Ескертпе: кестенің алғашқы жолдары жобаның нақты жасалу барысы бойынша алдын ала толтырылды. Магистрант оларды тексеріп, «Өз үлесі» жолын өзі толтыруы тиіс.', { run: { italics: true } }));
  out.push(...table('ЖИ пайдалану туралы мәліметтер', ['Өріс', 'Мазмұны'], [
    ['ЖИ құралы және нұсқасы', 'Claude Opus 5.5 (Anthropic), Claude Code ортасы арқылы'],
    ['Пайдалану мақсаты', 'Дизайн мен жоспарды талқылау; порталдың, стендтің және эксперимент скрипттерінің кодын жазу; түсіндірме жазба мен презентацияның жобасын дайындау; әдебиет көздерін іздеу'],
    ['Жоба кезеңі', 'Жобалау, іске асыру, тестілеу, рәсімдеу'],
    ['Промпттардың мысалдары', '«Жоба тақырыбы: Веб-қосымшаға FIDO2/WebAuthn және TOTP аутентификациясын енгізу. Жоба жасау керек»; «Компанияның атын басқаға өзгерт»'],
    ['Нәтижені, оның ішінде код пен конфигурациялардың қауіпсіздігін тексеру тәсілі', '41 модульдік тест (RFC 6238 тест векторлары, replay, бұғаттау, CSRF, session fixation), фишинг проксиінің 3 тесті, 4 әдістің түтін тесті, тәуелсіз код ревьюі; әдебиет көздері баспагер беттерінен тексерілді'],
    ['Қайта өңдеу кезінде не өзгертілді', '______________________________'],
    ['Өз үлесі', '______________________________'],
  ], [4, 7]));
  out.push(blank(), p('Қолы: ______________          Күні: «____» __________ 20__ ж.', { noIndent: true }));
  return out;
}

module.exports = { conclusion, references, appendices, REFS, scenarioRows, SCEN_HEAD };
