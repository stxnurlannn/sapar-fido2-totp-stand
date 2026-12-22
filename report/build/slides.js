// Презентация: node slides.js → report/Презентация.pptx (сандар results/ қалтасынан)
const fs = require('node:fs');
const path = require('node:path');
const pptxgen = require('pptxgenjs');
const { load, m, kz, pct } = require('./results');

const SKILL = process.env.PPTX_SKILL;
const OUT = path.resolve(__dirname, '..', 'Презентация.pptx');
const FIG = path.join(__dirname, 'fig');

const THEME = {
  name: 'Sapar Stand',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '1B2733', lt1: 'FFFFFF', dk2: '22405A', lt2: 'EEF3F6',
    accent1: '1F7A6C', accent2: 'C8463D', accent3: 'E0A030', accent4: '8A9BA8', accent5: '3E6E8E', accent6: '5B8C3A',
    hlink: '1F7A6C', folHlink: '3E6E8E',
  },
};
const HEX = THEME.colors;
const W = 13.333, H = 7.5;

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
// Суретті берілген жолаққа пропорциясын сақтап орналастыру
function fit(file, x, y, w, h) {
  const s = pngSize(file);
  const r = Math.min(w / s.w, h / s.h);
  const iw = s.w * r, ih = s.h * r;
  return { path: file, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih };
}

async function main() {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = 'FIDO2/WebAuthn және TOTP аутентификациясы';
  pres.author = 'Магистрант';
  const C = pres.SchemeColor;

  pres.defineSlideMaster({
    title: 'Dark',
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.0, w: 11.7, h: 1.9, fontSize: 40, align: 'left', bold: true, color: C.background1, valign: 'bottom', fontFace: THEME.headFontFace }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 4.1, w: 11.7, h: 1.6, fontSize: 18, color: 'CFDCE5', valign: 'top' }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'Content',
    background: { color: C.background1 },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.9, fontSize: 32, bold: true, color: C.text2, valign: 'middle', fontFace: THEME.headFontFace, margin: 0 }, text: '' } },
      { text: { text: 'FIDO2/WebAuthn және TOTP · «Сапар Логистика» оқу стенді', options: { x: 0.6, y: 7.0, w: 9, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
    ],
    slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.accent4, align: 'right' },
  });

  const e1 = (k) => m('on', 'e1-phishing', k, 'hijack_rate');
  const ux = (k, met) => m('on', 'e6-ux', k, met);
  const e2on = load('on', 'e2-totp-bruteforce');
  const e2off = load('off', 'e2-totp-bruteforce');
  const METHODS = ['password', 'totp', 'webauthn', 'passkey'];
  const LABEL = { password: 'Тек құпиясөз', totp: 'Құпиясөз + TOTP', webauthn: 'Құпиясөз + WebAuthn', passkey: 'Passkey' };
  const chartText = { catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt', titleFontFace: '+mn-lt', catAxisLabelColor: '1B2733', valAxisLabelColor: '1B2733', catAxisLabelFontSize: 13, valAxisLabelFontSize: 11, dataLabelFontSize: 13, dataLabelColor: '1B2733' };

  const card = (slide, x, y, w, h, opts = {}) =>
    slide.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.12, fill: { color: opts.fill || C.background2 }, line: { color: opts.fill || C.background2 }, objectName: opts.name || 'card' });
  const badge = (slide, x, y, label, color) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: 0.55, h: 0.55, fill: { color }, line: { color }, objectName: 'badge' });
    slide.addText(label, { x, y, w: 0.55, h: 0.55, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  };
  const notes = (s, t) => s.addNotes(t);

  // 1 Титул
  pres.addSection({ title: 'Кіріспе' });
  let s = pres.addSlide({ masterName: 'Dark', sectionTitle: 'Кіріспе' });
  s.addText('Веб-қосымшаға FIDO2/WebAuthn және TOTP аутентификациясын енгізу', { placeholder: 'title' });
  s.addText('«Компьютерлік жүйелер мен желілердің қауіпсіздік жүйелерін әзірлеу» пәні бойынша емтихандық жоба\nШ. Есенов атындағы Каспий технологиялар және инжиниринг университеті · Ақтау, 2026', { placeholder: 'body' });
  s.addText('Магистрант: ____________        Жетекші: ____________', { x: 0.8, y: 6.4, w: 11.7, h: 0.4, fontSize: 14, color: 'CFDCE5', margin: 0, isTextBox: true });
  notes(s, 'Сәлеметсіздер ме. Жобаның тақырыбы – веб-қосымшаға FIDO2/WebAuthn және TOTP аутентификациясын енгізу. Негізгі сұрақ: қай кіру әдісі нақты уақыттағы фишингке төтеп береді және бұл пайдаланушыға қаншалық ыңғайлы.');

  // 2 Мәселе
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Кіріспе' });
  s.addText('Мәселе: бір реттік код фишингтен құтқармайды', { placeholder: 'title' });
  s.addText([
    { text: '«Сапар Логистика» ЖШС порталына қызметкерлер тек құпиясөзбен кіреді.', options: { bullet: true, breakLine: true } },
    { text: 'AitM прокси (Evilginx тәрізді) құпиясөзді де, TOTP кодын да нақты уақытта сайтқа жеткізеді және сессия cookie-ін ұрлайды.', options: { bullet: true, breakLine: true } },
    { text: 'FIDO2/WebAuthn қолтаңбасы домен атауына (origin, RP ID) байланған – оны басқа доменде қолдану мүмкін емес.', options: { bullet: true } },
  ], { x: 0.6, y: 1.6, w: 6.4, h: 4.6, fontSize: 18, color: C.text1, bullet: true, paraSpaceAfter: 14, valign: 'top', isTextBox: true });
  const stats = [[pct(e1('totp')).replace(/ ± .*/, ' %'), 'TOTP қосулы кезде фишингпен ұрланған сессиялар', C.accent2], [pct(e1('webauthn')).replace(/ ± .*/, ' %'), 'WebAuthn / passkey кезінде ұрланған сессиялар', C.accent1]];
  stats.forEach(([v, l, col], i) => {
    const y = 1.6 + i * 2.4;
    card(s, 7.6, y, 5.1, 2.1, { name: 'stat-card' });
    s.addText(v, { x: 7.9, y: y + 0.15, w: 4.5, h: 1.1, fontSize: 54, bold: true, color: col, margin: 0, fontFace: THEME.headFontFace, isTextBox: true });
    s.addText(l, { x: 7.9, y: y + 1.25, w: 4.6, h: 0.7, fontSize: 15, color: C.text1, margin: 0, isTextBox: true });
  });
  notes(s, 'Компания шартты. Қазіргі фишинг жинақтары кері прокси ретінде жұмыс істейді, сондықтан SMS пен TOTP коды да ұсталады. Оң жақтағы сандар – біздің E1 экспериментінің нәтижесі.');

  // 3 Мақсат
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Кіріспе' });
  s.addText('Мақсаты мен міндеттері', { placeholder: 'title' });
  s.addText('Мақсат: порталға FIDO2/WebAuthn және TOTP енгізіп, фишингке және өзге шабуылдарға төзімділігін оқшауланған стендте сандық бағалау', { x: 0.6, y: 1.45, w: 12.1, h: 0.9, fontSize: 18, italic: true, color: C.accent1, margin: 0, isTextBox: true });
  const tasks = ['Қауіп моделі: STRIDE + MITRE ATT&CK, стандарттарға сай талаптар', 'Аутентификация архитектурасы және жүйенің өз қауіпсіздігі', 'Портал: scrypt, TOTP (RFC 6238), WebAuthn, passkey, қалпына келтіру кодтары', 'Оқшауланған Docker стенді: AitM прокси, Playwright шабуыл генераторы', '6 эксперимент × 2 режим × 3 серия, базалық нұсқамен салыстыру', 'Тапсырыс берушіге ұсынымдар'];
  tasks.forEach((t, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 2.6 + row * 1.35;
    card(s, x, y, 5.95, 1.15, { name: 'task-card' });
    badge(s, x + 0.25, y + 0.3, String(i + 1), C.accent1);
    s.addText(t, { x: x + 1.0, y: y + 0.1, w: 4.8, h: 0.95, fontSize: 15, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });
  });
  notes(s, 'Алты міндет түсіндірме жазбаның төрт тарауына сәйкес келеді.');

  // 4 Қауіп моделі
  pres.addSection({ title: 'Жобалау' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Жобалау' });
  s.addText('Қауіп моделі және шабуыл сценарийлері', { placeholder: 'title' });
  const hdr = (t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk2 } } });
  s.addTable([
    [hdr('Сценарий'), hdr('ATT&CK'), hdr('Бұзушы'), hdr('Қарсы шара')],
    ['E1 AitM фишинг, сессия ұрлау', 'T1566.002, T1557, T1539', 'Сыртқы', 'WebAuthn origin/RP ID байланысы'],
    ['E2 TOTP кодын іріктеу', 'T1110.001', 'Құпиясөзді білетін', '5 қате → 15 мин бұғаттау'],
    ['E3 TOTP кодын қайта қолдану', 'T1111', 'Кодты көрген', 'last_totp_step тексеруі'],
    ['E4 Credential stuffing', 'T1110.004', 'Ағып кеткен база', 'MFA, IP шектеуі'],
    ['E5 WebAuthn жауабын қайталау', 'T1550', 'Трафикті ұстаған', 'Бір реттік challenge, signCount'],
  ], { x: 0.6, y: 1.5, w: 12.1, colW: [3.6, 2.6, 2.3, 3.6], fontSize: 15, color: HEX.dk1, fontFace: 'Calibri', border: { type: 'solid', pt: 0.75, color: 'C9D3DA' }, fill: { color: HEX.lt1 }, rowH: 0.62, valign: 'middle', margin: 0.08 });
  s.addText('STRIDE: 8 қауіп талданды · 13 талап: NIST SP 800-63B-4, ISO/IEC 27001:2022 A.5.17/A.8.5, NIST CSF 2.0 PR.AA, ҚР ҮҚ № 832', { x: 0.6, y: 5.6, w: 12.1, h: 0.8, fontSize: 15, color: C.text2, margin: 0, isTextBox: true });
  notes(s, 'Шабуылдар тек өз стендіміздің ішінде және тек өз порталымызға қарсы жүргізілді. Әр шабуыл ATT&CK техникасымен байланыстырылды.');

  // 5 Архитектура
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Жобалау' });
  s.addText('Оқшауланған зертханалық стенд', { placeholder: 'title' });
  s.addImage({ ...fit(path.join(FIG, 'stand.png'), 0.6, 1.4, 8.2, 5.4), altText: 'Стенд архитектурасы' });
  s.addText([
    { text: 'app – Node.js 22, Express 5, SQLite', options: { bullet: true, breakLine: true } },
    { text: 'proxy – Nginx TLS, екі домен', options: { bullet: true, breakLine: true } },
    { text: 'phish – AitM кері прокси', options: { bullet: true, breakLine: true } },
    { text: 'runner – Playwright + виртуалды FIDO2 кілті', options: { bullet: true, breakLine: true } },
    { text: 'internal желі 10.10.0.0/24: интернетке шығу жоқ', options: { bullet: true } },
  ], { x: 9.1, y: 1.6, w: 3.7, h: 4.8, fontSize: 15, color: C.text1, bullet: true, paraSpaceAfter: 10, valign: 'top', isTextBox: true });
  notes(s, 'Барлық стенд бір docker compose командасымен көтеріледі. Оқшаулау тексерілді: app контейнерінен example.com-ға қосылу мүмкін емес.');

  // 6 Неге WebAuthn фишингке төзімді
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Жобалау' });
  s.addText('Неге WebAuthn фишингке төтеп береді', { placeholder: 'title' });
  s.addImage({ ...fit(path.join(FIG, 'aitm.png'), 0.6, 1.35, 12.1, 4.3), altText: 'AitM шабуылы кезінде TOTP пен WebAuthn' });
  s.addText('Браузер clientDataJSON ішіне нақты бет доменін жазады, ал сервер expectedOrigin мен expectedRPID-ді тексереді. Жалған auth-sapar.test доменінде кілт қол қоймайды.', { x: 0.6, y: 5.8, w: 12.1, h: 0.9, fontSize: 16, color: C.text1, margin: 0, isTextBox: true });
  notes(s, 'Бұл – жобаның негізгі идеясы. TOTP коды доменге байланбаған, сондықтан прокси оны жай ғана жеткізеді.');

  // 7 Іске асыру
  pres.addSection({ title: 'Іске асыру' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Іске асыру' });
  s.addText('Іске асыру: портал және қауіпсіздік шаралары', { placeholder: 'title' });
  const impl = [
    ['Құпиясөз', 'scrypt (N=2¹⁴), тұрақты уақытта салыстыру, жоқ пайдаланушыға жалған хэш'],
    ['TOTP', 'RFC 6238 өз іске асыруы, ±30 с терезе, replay қорғауы, AES-256-GCM шифрлау'],
    ['WebAuthn', '@simplewebauthn 14: 2FA және passkey, бір реттік challenge, signCount'],
    ['Сессия', 'Екі рет жаңарту (fixation), HttpOnly/Secure/SameSite, CSRF, CSP'],
    ['Қалпына келтіру', '10 бір реттік код, тек SHA-256 хэші сақталады'],
    ['Тесттер', '41 модульдік тест + фишинг проксиінің 3 тесті, барлығы өтеді'],
  ];
  impl.forEach(([t, d], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.1, y = 1.5 + row * 2.6;
    card(s, x, y, 3.85, 2.35, { name: 'impl-card' });
    s.addText(t, { x: x + 0.3, y: y + 0.2, w: 3.3, h: 0.5, fontSize: 20, bold: true, color: C.accent1, margin: 0, fontFace: THEME.headFontFace, isTextBox: true });
    s.addText(d, { x: x + 0.3, y: y + 0.8, w: 3.3, h: 1.4, fontSize: 15, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });
  notes(s, 'HARDENING айнымалысы тек үш шараны өшіреді – replay қорғауы, бұғаттау және IP шектеуі. Бұл базалық нұсқа ретінде қолданылады.');

  // 8 Эксперимент жоспары
  pres.addSection({ title: 'Нәтижелер' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Нәтижелер' });
  s.addText('Эксперимент әдістемесі', { placeholder: 'title' });
  const plan = [['6', 'эксперимент (E1–E6)'], ['2', 'режим: HARDENING off / on'], ['3', 'серия, орташа ± std'], ['42', 'тұрақты seed']];
  plan.forEach(([v, l], i) => {
    const x = 0.6 + i * 3.075;
    card(s, x, 1.5, 2.85, 2.0, { name: 'plan-card' });
    s.addText(v, { x: x + 0.25, y: 1.6, w: 2.4, h: 1.05, fontSize: 48, bold: true, color: C.accent1, margin: 0, fontFace: THEME.headFontFace, isTextBox: true });
    s.addText(l, { x: x + 0.25, y: 2.65, w: 2.4, h: 0.7, fontSize: 15, color: C.text1, margin: 0, isTextBox: true });
  });
  s.addText([
    { text: 'Метрикалар: ', options: { bold: true } },
    { text: 'шабуыл сәттілігі (ASR = 1 − қорғау тиімділігі), заңды пайдаланушыдан бас тарту (FRR), кіру уақыты, серверде өңдеу уақыты, пайдаланушы әрекеттерінің саны.', options: { breakLine: true } },
    { text: 'Әр серия алдында дерекқор мен шектегіштер тазаланады; шикі нәтижелер results/<режим>/<эксперимент>/raw.csv файлдарында.' },
  ], { x: 0.6, y: 3.9, w: 12.1, h: 2.6, fontSize: 17, color: C.text1, paraSpaceAfter: 12, valign: 'top', margin: 0, isTextBox: true });
  notes(s, 'Барлық эксперимент бір скриптпен қайталанады: bash scripts/run-experiments.sh.');

  // 9 E1 нәтиже – нативті диаграмма
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Нәтижелер' });
  s.addText('E1: AitM фишинг – тек FIDO2 тоқтатады', { placeholder: 'title' });
  s.addChart(pres.ChartType.bar, [
    { name: 'Сессия ұрланды, %', labels: METHODS.map((k) => LABEL[k]), values: METHODS.map((k) => Math.round(e1(k).mean * 1000) / 10) },
    { name: 'Құпиясөз ұсталды, %', labels: METHODS.map((k) => LABEL[k]), values: METHODS.map((k) => Math.round(m('on', 'e1-phishing', k, 'password_captured_rate').mean * 1000) / 10) },
  ], { x: 0.6, y: 1.4, w: 8.3, h: 5.4, barDir: 'col', barGrouping: 'clustered', chartColors: [HEX.accent2, HEX.accent4], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0', valAxisMaxVal: 110, valAxisMinVal: 0, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: true, legendPos: 'b', legendFontSize: 13, legendFontFace: '+mn-lt', ...chartText });
  card(s, 9.2, 1.6, 3.5, 4.9, { name: 'insight-card' });
  s.addText([
    { text: `${load('on', 'e1-phishing').n_per_series} құрбан × 4 әдіс × 3 серия`, options: { bold: true, breakLine: true } },
    { text: ' ', options: { breakLine: true } },
    { text: 'TOTP коды прокси арқылы 30 с ішінде жеткізілді.', options: { breakLine: true } },
    { text: ' ', options: { breakLine: true } },
    { text: 'WebAuthn кезінде құпиясөз ұсталды, бірақ кілт жалған доменде қол қоймады.', options: { breakLine: true } },
    { text: ' ', options: { breakLine: true } },
    { text: 'Нәтиже HARDENING режиміне тәуелсіз – қорғау хаттаманың өзінде.' },
  ], { x: 9.45, y: 1.8, w: 3.05, h: 4.5, fontSize: 15, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  notes(s, 'Бұл – басты нәтиже. Тек құпиясөз бен TOTP-та шабуылдаушы барлық сынақта сессияны алды. WebAuthn пен passkey-де – бірде-бір рет.');

  // 10 E2–E5
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Нәтижелер' });
  s.addText('E2–E5: іріктеу, қайталау, credential stuffing', { placeholder: 'title' });
  const yrs = Math.round(e2on.analytic.hours_to_50pct / 24 / 365 * 10) / 10;
  const blocks = [
    ['E2 TOTP іріктеу', `${kz(e2off.analytic.hours_to_50pct, 1)} сағ → ${yrs >= 1 ? `≈ ${kz(yrs, 1)} жыл` : `${Math.round(e2on.analytic.hours_to_50pct).toLocaleString('ru-RU')} сағ`}`, '50 % сәттілікке дейінгі уақыт: бұғаттаусыз → бұғаттаумен'],
    ['E3 TOTP replay', `${pct(m('off', 'e3-totp-replay', 'replay', 'accepted_rate')).replace(/ ± .*/, ' %')} → ${pct(m('on', 'e3-totp-replay', 'replay', 'accepted_rate')).replace(/ ± .*/, ' %')}`, 'Ұсталған код қайта қабылданды: off → on'],
    ['E4 Credential stuffing', `${pct(m('off', 'e4-stuffing', 'password_only', 'compromised_rate')).replace(/ ± .*/, ' %')} vs ${pct(m('off', 'e4-stuffing', 'mfa_totp', 'compromised_rate')).replace(/ ± .*/, ' %')}`, 'Бұзылған аккаунттар: тек құпиясөз vs TOTP қосулы'],
    ['E5 WebAuthn replay', pct(m('on', 'e5-webauthn-replay', 'replay_new_challenge', 'accepted_rate')).replace(/ ± .*/, ' %'), 'Ұсталған жауап қабылданды (екі режимде де)'],
  ];
  blocks.forEach(([t, v, l], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 1.5 + row * 2.65;
    card(s, x, y, 5.95, 2.4, { name: 'result-card' });
    s.addText(t, { x: x + 0.3, y: y + 0.2, w: 5.4, h: 0.45, fontSize: 17, bold: true, color: C.text2, margin: 0, isTextBox: true });
    s.addText(v, { x: x + 0.3, y: y + 0.7, w: 5.4, h: 0.9, fontSize: 36, bold: true, color: C.accent1, margin: 0, fontFace: THEME.headFontFace, isTextBox: true });
    s.addText(l, { x: x + 0.3, y: y + 1.65, w: 5.4, h: 0.6, fontSize: 14, color: C.text1, margin: 0, isTextBox: true });
  });
  notes(s, 'Бұғаттау – қарапайым, бірақ өте тиімді шара. Replay қорғауы бір жолдық тексеру. MFA credential stuffing-ті толық тоқтатады.');

  // 11 E6 UX
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Нәтижелер' });
  s.addText('E6: пайдаланушы тәжірибесі – passkey ең жылдам', { placeholder: 'title' });
  s.addChart(pres.ChartType.bar, [{ name: 'Кіру уақыты, мс', labels: METHODS.map((k) => LABEL[k]), values: METHODS.map((k) => Math.round(ux(k, 'login_ms').mean)) }], {
    x: 0.6, y: 1.4, w: 7.6, h: 5.4, barDir: 'bar', catAxisOrientation: 'maxMin', chartColors: [HEX.accent5], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0" мс"', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false, showTitle: true, title: 'Кіру уақыты (браузерде, орташа)', titleFontSize: 14, titleColor: '1B2733', ...chartText,
  });
  s.addTable([
    [hdr('Әдіс'), hdr('Әрекет'), hdr('Сервер, мс')],
    ...METHODS.map((k) => [LABEL[k], String(ux(k, 'user_actions').mean), kz(ux(k, 'server_ms').mean, 1)]),
  ], { x: 8.6, y: 1.6, w: 4.1, colW: [2.2, 0.9, 1.0], fontSize: 14, color: HEX.dk1, fontFace: 'Calibri', border: { type: 'solid', pt: 0.75, color: 'C9D3DA' }, rowH: 0.5, valign: 'middle', margin: 0.06 });
  s.addText(`TOTP сағат ауытқуы: ±30 с – қабылданады, ±60 с – жоқ. Барлық заңды кіру сәтті (FRR = ${pct(m('on', 'e6-ux', 'password', 'success_rate')) === '100,0 ± 0,0 %' ? '0 %' : '—'}).`, { x: 8.6, y: 4.5, w: 4.1, h: 1.6, fontSize: 15, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  notes(s, 'Уақытқа адамның теру жылдамдығы кірмейді; нақты пайдаланушы үшін айырмашылық әрекет санына пропорционал үлкейеді. Passkey-де құпиясөз жоқ, сондықтан scrypt есептелмейді.');

  // 12 Қорытынды
  pres.addSection({ title: 'Қорытынды' });
  s = pres.addSlide({ masterName: 'Dark', sectionTitle: 'Қорытынды' });
  s.addText('Қорытынды және ұсынымдар', { placeholder: 'title' });
  s.addText([
    { text: 'Тек FIDO2/WebAuthn және passkey AitM фишингін толық тоқтатты; TOTP тоқтатпады', options: { bullet: true, breakLine: true } },
    { text: 'Бұғаттау, replay қорғауы және MFA қалған шабуылдарды іс жүзінде мүмкін емес етті', options: { bullet: true, breakLine: true } },
    { text: 'Ұсыным: passkey – негізгі әдіс, TOTP – тек резерв; әкімшілерге аппараттық кілт', options: { bullet: true, breakLine: true } },
    { text: 'Шектеулер: downgrade шабуылы, cookie ұрлау, қалпына келтіру кодтары', options: { bullet: true } },
  ], { placeholder: 'body', fontSize: 18, paraSpaceAfter: 8 });
  notes(s, 'Қорытындылай келе: фишингке төзімділік қосымша шаралармен емес, хаттаманың өзімен қамтамасыз етіледі. Назарларыңызға рахмет, сұрақтарға дайынмын.');

  await pres.writeFile({ fileName: OUT });
  if (SKILL) {
    const { applyTheme } = require(path.join(SKILL, 'scripts', 'apply_theme.js'));
    await applyTheme(OUT, THEME);
  }
  console.log('жазылды:', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
