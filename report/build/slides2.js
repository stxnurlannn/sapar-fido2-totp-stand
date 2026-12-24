'use strict';
// Презентация — ЛУКОЙЛ үлгісіндегі корпоративтік дизайн (қызыл акцент).
// Контент: FIDO2/WebAuthn + TOTP, «Сапар Логистика», оқшауланған стенд, E1–E6.
const path = require('path');
const PptxGenJS = require('pptxgenjs');

const ROOT = path.resolve(__dirname, '../..');
const IMG = (f) => path.join(ROOT, 'demo-out', f);

// ---- палитра ----
const BG    = 'B6C2D1';   // көгілдір-сұр фон
const CARD  = 'FFFFFF';
const INK   = '1C2430';   // қою мәтін
const MUTE  = '6E7A88';   // солғын мәтін
const RED   = 'E1251B';   // акцент
const REDDK = 'B0160E';
const PK_TR = 'F4D4D6';   // ашық (track)
const PK_MD = 'E9A7AB';   // орташа
const GREEN = '1F9D57';   // қорғалған
const GRNBG = 'DCEFE4';
const LINE  = 'E6EAEF';
const INKBG = '222C3A';   // қою карта
const HEAD = 'Arial', BODY = 'Arial';

const pres = new PptxGenJS();
pres.defineLayout({ name: 'W', width: 13.333, height: 7.5 });
pres.layout = 'W';
pres.author = 'Sapar Logistika';
pres.title = 'FIDO2/WebAuthn + TOTP';
const W = 13.333, H = 7.5;

// ---- көмекші функциялар ----
const shadow = () => ({ type: 'outer', color: '7E8A9A', blur: 9, offset: 3, angle: 90, opacity: 0.30 });

function card(s, x, y, w, h, opt = {}) {
  s.addShape('roundRect', {
    x, y, w, h, rectRadius: opt.r || 0.14,
    fill: { color: opt.fill || CARD },
    line: opt.line ? { color: opt.line, width: 1 } : { type: 'none' },
    shadow: opt.flat ? undefined : shadow(),
  });
}

function wordmark(s, x, y, dark = false) {
  s.addShape('roundRect', { x, y, w: 0.34, h: 0.34, rectRadius: 0.05, fill: { color: RED }, line: { type: 'none' } });
  s.addText('С', { x: x, y: y - 0.01, w: 0.34, h: 0.36, fontFace: HEAD, fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
  s.addText([
    { text: 'САПАР ', options: { bold: true, color: dark ? 'FFFFFF' : INK } },
    { text: 'ЛОГИСТИКА', options: { bold: true, color: RED } },
  ], { x: x + 0.42, y: y - 0.02, w: 3.2, h: 0.38, fontFace: HEAD, fontSize: 13, charSpacing: 1, valign: 'middle', isTextBox: true, margin: 0 });
}

function header(s, title, num) {
  s.addText(title, { x: 0.55, y: 0.42, w: 9.4, h: 0.9, fontFace: HEAD, fontSize: 23, bold: true, color: INK, valign: 'middle', isTextBox: true, margin: 0, lineSpacingMultiple: 0.95 });
  wordmark(s, 10.3, 0.52);
  s.addText(String(num).padStart(2, '0'), { x: 12.5, y: 6.95, w: 0.6, h: 0.35, fontFace: BODY, fontSize: 11, color: MUTE, align: 'right', isTextBox: true, margin: 0 });
}

// кіші көлденең индикатор (track + fill)
function miniBar(s, x, y, w, pct, color = RED) {
  s.addShape('roundRect', { x, y, w, h: 0.12, rectRadius: 0.06, fill: { color: PK_TR }, line: { type: 'none' } });
  if (pct > 0) s.addShape('roundRect', { x, y, w: Math.max(0.12, w * pct), h: 0.12, rectRadius: 0.06, fill: { color }, line: { type: 'none' } });
}

// үлкен сан + белгі карта
function statCard(s, x, y, w, h, big, label, opt = {}) {
  card(s, x, y, w, h, { fill: opt.fill || CARD });
  const col = opt.color || RED;
  s.addText(big, { x: x + 0.22, y: y + 0.12, w: w - 0.4, h: 0.6, fontFace: HEAD, fontSize: opt.bigSize || 30, bold: true, color: col, valign: 'middle', isTextBox: true, margin: 0 });
  s.addText(label, { x: x + 0.22, y: y + (opt.bigSize ? 0.68 : 0.72), w: w - 0.4, h: h - 0.82, fontFace: BODY, fontSize: opt.labSize || 10.5, color: opt.labColor || MUTE, valign: 'top', isTextBox: true, margin: 0, lineSpacingMultiple: 1.0 });
  if (opt.bar !== undefined) miniBar(s, x + 0.22, y + h - 0.3, w - 0.44, opt.bar, col);
}

function bullets(s, x, y, w, items, opt = {}) {
  s.addText(items.map((t, i) => ({
    text: t.t || t,
    options: { bullet: { code: '2022', indent: 14 }, color: t.c || INK, bold: !!t.b, breakLine: true, paraSpaceAfter: opt.gap || 8, fontSize: opt.fs || 13 },
  })), { x, y, w, h: opt.h || 4, fontFace: BODY, valign: 'top', isTextBox: true, margin: 0, lineSpacingMultiple: 1.02 });
}

function tag(s, x, y, text, filled) {
  const w = 0.42 + text.length * 0.095;
  s.addShape('roundRect', { x, y, w, h: 0.44, rectRadius: 0.22, fill: { color: filled ? RED : CARD }, line: filled ? { type: 'none' } : { color: RED, width: 1 } });
  s.addText(text, { x, y, w, h: 0.44, fontFace: HEAD, fontSize: 11.5, bold: true, color: filled ? 'FFFFFF' : RED, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
  return w;
}

const slides = [];
const add = () => { const s = pres.addSlide(); s.background = { color: BG }; slides.push(s); return s; };

// =========================================================
// 1 — ТИТУЛ
// =========================================================
(() => {
  const s = add();
  card(s, 0.55, 0.55, 7.15, 6.4);
  wordmark(s, 1.0, 1.05);
  s.addText('Емтихандық жоба · Қауіпсіздік жүйелерін әзірлеу', { x: 1.0, y: 1.75, w: 6.2, h: 0.35, fontFace: BODY, fontSize: 11.5, color: RED, bold: true, isTextBox: true, margin: 0 });
  s.addText('Фишингке төзімді аутентификация:\nFIDO2/WebAuthn және TOTP', { x: 1.0, y: 2.15, w: 6.3, h: 1.4, fontFace: HEAD, fontSize: 29, bold: true, color: INK, isTextBox: true, margin: 0, lineSpacingMultiple: 1.0 });
  s.addText('«Сапар Логистика» ЖШС қызметкерлер порталы', { x: 1.0, y: 3.62, w: 6.2, h: 0.4, fontFace: BODY, fontSize: 13, color: MUTE, isTextBox: true, margin: 0 });
  // авторлар
  s.addText([
    { text: 'Орындаған: ', options: { color: MUTE } }, { text: '[Аты-жөні], МНИС-26', options: { color: INK, bold: true, breakLine: true } },
    { text: 'Жетекші: ', options: { color: MUTE } }, { text: '[Жетекші PhD]', options: { color: INK, bold: true } },
  ], { x: 1.0, y: 4.75, w: 6.2, h: 0.9, fontFace: BODY, fontSize: 13, isTextBox: true, margin: 0, lineSpacingMultiple: 1.2 });
  // тегтер
  let tx = 1.0; tx += tag(s, tx, 5.95, 'Нәтижелер', true) + 0.25; tag(s, tx, 5.95, 'Мақсат', false);
  s.addText('Ақтау · 2026', { x: 1.0, y: 6.52, w: 6.0, h: 0.3, fontFace: BODY, fontSize: 11, color: MUTE, isTextBox: true, margin: 0 });
  // hero сурет
  card(s, 8.05, 0.55, 4.73, 6.4, { r: 0.16 });
  s.addImage({ path: IMG('03-passkey-arqyly-kirdi.png'), x: 8.27, y: 0.77, w: 4.29, h: 5.96, sizing: { type: 'cover', w: 4.29, h: 5.96 } });
  s.addNotes('Сәлеметсіздер. Жобамның тақырыбы — фишингке төзімді аутентификация. Шартты «Сапар Логистика» компаниясының қызметкерлер порталына FIDO2/WebAuthn (қауіпсіздік кілті, passkey) және TOTP қостым да, екеуінің фишингке төзімділігін өз стендімде сандық өлшедім.');
})();

// =========================================================
// 2 — МӘСЕЛЕ
// =========================================================
(() => {
  const s = add();
  header(s, 'Мәселе: бір фактор — жеткіліксіз', 2);
  card(s, 0.55, 1.5, 6.2, 5.2);
  bullets(s, 0.85, 1.8, 5.65, [
    { t: '«Сапар Логистика» — шартты көлік-логистика компаниясы, Ақтау', b: true },
    'Қызметкерлер порталға порттан, қоймадан, іссапардан қосылады',
    'Тек құпиясөз: фишинг немесе іріктеу — ішкі жүйе ашық',
    { t: 'Парольді іріктеу, spraying, фишинг — T1110, T1078 (MITRE ATT&CK)', c: REDDK },
    'TOTP қосса да — нақты уақыттағы фишинг (AitM) кодты да ұрлайды',
  ], { fs: 13.5, gap: 12, h: 4.6 });
  // оң жақ: мотивациялық статистика
  statCard(s, 7.05, 1.5, 5.78, 1.62, '−99,2%', 'MFA аккаунттың бұзылу қаупін осыншаға азайтады (Microsoft, 2023)', { bigSize: 34 });
  statCard(s, 7.05, 3.25, 5.78, 1.62, '> 1 200', 'құпиясөз бен TOTP-ны нақты уақытта ұрлайтын фишинг сайты табылған (CCS 2021)', { bigSize: 34 });
  card(s, 7.05, 5.0, 5.78, 1.7, { fill: INKBG });
  s.addText('Сұрақ', { x: 7.3, y: 5.2, w: 5.3, h: 0.35, fontFace: HEAD, fontSize: 12, bold: true, color: RED, isTextBox: true, margin: 0 });
  s.addText('Қай екінші фактор фишингке шынымен төзімді: телефон коды (TOTP) ма, әлде қауіпсіздік кілті (FIDO2) ме?', { x: 7.3, y: 5.55, w: 5.3, h: 1.0, fontFace: BODY, fontSize: 13.5, color: 'FFFFFF', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  s.addNotes('Негізгі мәселе: бір фактор жеткіліксіз. Фишинг пен іріктеу — ең жиі шабуыл. MFA қауіпті 99%-ға азайтады, бірақ барлық MFA бірдей емес: нақты уақыттағы фишинг TOTP кодын да ұрлайды. Сондықтан сұрақ — қай фактор шынымен төзімді.');
})();

// =========================================================
// 3 — МАҚСАТ ПЕН МІНДЕТТЕР
// =========================================================
(() => {
  const s = add();
  header(s, 'Мақсат пен міндеттер', 3);
  card(s, 0.55, 1.5, 12.28, 1.75, { fill: INKBG });
  s.addText('Мақсат', { x: 0.85, y: 1.72, w: 3, h: 0.35, fontFace: HEAD, fontSize: 12, bold: true, color: RED, isTextBox: true, margin: 0 });
  s.addText('FIDO2/WebAuthn және TOTP негізінде қорғалған портал әзірлеп, екі фактордың фишингке төзімділігі мен қолданушыға әсерін оқшауланған стендте сандық бағалау', { x: 0.85, y: 2.08, w: 11.6, h: 1.0, fontFace: BODY, fontSize: 15.5, color: 'FFFFFF', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  const tasks = [
    ['01', 'Қауіп моделі', 'STRIDE + MITRE ATT&CK, қорғалатын активтер'],
    ['02', 'Архитектура', 'Көп қабатты қорғаныс, origin/RP байланысы'],
    ['03', 'Іске асыру', 'Портал + оқшауланған Docker стенд'],
    ['04', 'Бағалау', '6 эксперимент × 2 режим × 3 серия'],
  ];
  const cw = 2.97, gap = 0.14; let x = 0.55;
  tasks.forEach(([n, t, d]) => {
    card(s, x, 3.6, cw, 3.1);
    s.addText(n, { x: x + 0.25, y: 3.8, w: 1.5, h: 0.75, fontFace: HEAD, fontSize: 38, bold: true, color: RED, isTextBox: true, margin: 0 });
    s.addShape('line', { x: x + 0.27, y: 4.7, w: 0.9, h: 0, line: { color: PK_MD, width: 2 } });
    s.addText(t, { x: x + 0.25, y: 4.85, w: cw - 0.5, h: 0.5, fontFace: HEAD, fontSize: 16, bold: true, color: INK, isTextBox: true, margin: 0 });
    s.addText(d, { x: x + 0.25, y: 5.4, w: cw - 0.5, h: 1.1, fontFace: BODY, fontSize: 12, color: MUTE, isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
    x += cw + gap;
  });
  s.addNotes('Мақсат — екі фактордың фишингке төзімділігін өз стендте сандық өлшеу. Төрт міндет: қауіп моделі, архитектура, іске асыру, бағалау.');
})();

// =========================================================
// 4 — ҚАУІП МОДЕЛІ
// =========================================================
(() => {
  const s = add();
  header(s, 'Қауіп моделі: кім шабуыл жасайды?', 4);
  card(s, 0.55, 1.5, 4.5, 5.2);
  s.addText('STRIDE бойынша басты қауіп', { x: 0.85, y: 1.8, w: 3.9, h: 0.4, fontFace: BODY, fontSize: 12, color: MUTE, isTextBox: true, margin: 0 });
  s.addText('Spoofing', { x: 0.85, y: 2.2, w: 3.9, h: 0.6, fontFace: HEAD, fontSize: 30, bold: true, color: RED, isTextBox: true, margin: 0 });
  s.addText('бөтен адам атынан порталға кіру — аутентификация тура осыдан қорғауы керек', { x: 0.85, y: 2.95, w: 3.9, h: 1.0, fontFace: BODY, fontSize: 13, color: INK, isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  s.addShape('line', { x: 0.85, y: 4.1, w: 3.85, h: 0, line: { color: LINE, width: 1 } });
  s.addText('STRIDE · MITRE ATT&CK\nT1110 · T1078 · T1557 (AitM)', { x: 0.85, y: 4.3, w: 3.9, h: 0.9, fontFace: BODY, fontSize: 12.5, color: MUTE, isTextBox: true, margin: 0, lineSpacingMultiple: 1.1 });
  const atk = [
    ['Н1', 'Сыртқы шабуылдаушы', 'логиндерді біледі, құпиясөз іріктейді / spraying'],
    ['Н2', 'Ұрланған құрылғы', 'құпиясөз сақталған ноутбук қолына түскен'],
    ['Н3', 'Фишер (AitM)', 'жалған сайт құпиясөз + TOTP-ны нақты уақытта ұрлайды'],
    ['Н4', 'Инсайдер / мердігер', 'уақытша не артық рұқсатпен кіру'],
  ];
  let y = 1.5;
  atk.forEach(([n, t, d]) => {
    card(s, 5.25, y, 7.58, 1.2);
    s.addShape('roundRect', { x: 5.5, y: y + 0.28, w: 0.64, h: 0.64, rectRadius: 0.1, fill: { color: n === 'Н3' ? RED : INKBG }, line: { type: 'none' } });
    s.addText(n, { x: 5.5, y: y + 0.28, w: 0.64, h: 0.64, fontFace: HEAD, fontSize: 17, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(t, { x: 6.35, y: y + 0.2, w: 6.2, h: 0.45, fontFace: HEAD, fontSize: 15.5, bold: true, color: INK, isTextBox: true, margin: 0 });
    s.addText(d, { x: 6.35, y: y + 0.63, w: 6.2, h: 0.45, fontFace: BODY, fontSize: 12.5, color: MUTE, isTextBox: true, margin: 0 });
    y += 1.33;
  });
  s.addNotes('STRIDE бойынша басты қауіп — Spoofing, бөтен атынан кіру. Төрт шабуылдаушыны модельдедім. Ең қауіптісі — Н3, нақты уақыттағы фишер: ол TOTP кодын да ұрлайды. Дәл осыған кілт қалай қарсы тұратынын өлшеймін.');
})();

// =========================================================
// 5 — АРХИТЕКТУРА
// =========================================================
(() => {
  const s = add();
  header(s, 'Архитектура: көп қабатты қорғаныс', 5);
  const layers = [
    ['1', 'Құпиясөз', 'scrypt хеш, тұз; ашық сақталмайды', RED],
    ['2', 'Екінші фактор', 'TOTP (RFC 6238) немесе FIDO2/WebAuthn кілт', RED],
    ['3', 'Origin / RP байланысы', 'кілт домен атауын тексереді — жалған сайтта жұмыс істемейді', GREEN],
  ];
  const cw = 4.03, gap = 0.1; let x = 0.55;
  layers.forEach(([n, t, d, col]) => {
    card(s, x, 1.5, cw, 2.7);
    s.addShape('roundRect', { x: x + 0.3, y: 1.8, w: 0.7, h: 0.7, rectRadius: 0.12, fill: { color: col }, line: { type: 'none' } });
    s.addText(n, { x: x + 0.3, y: 1.8, w: 0.7, h: 0.7, fontFace: HEAD, fontSize: 22, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(t, { x: x + 0.3, y: 2.65, w: cw - 0.6, h: 0.5, fontFace: HEAD, fontSize: 16.5, bold: true, color: INK, isTextBox: true, margin: 0 });
    s.addText(d, { x: x + 0.3, y: 3.2, w: cw - 0.6, h: 0.85, fontFace: BODY, fontSize: 12.5, color: MUTE, isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
    x += cw + gap;
  });
  // төменгі қабат — қосымша қорғаныс
  card(s, 0.55, 4.45, 12.28, 2.25, { fill: INKBG });
  s.addText('Жүйенің өз қауіпсіздігі', { x: 0.85, y: 4.65, w: 6, h: 0.4, fontFace: HEAD, fontSize: 13, bold: true, color: RED, isTextBox: true, margin: 0 });
  const sec = [
    'AES-256-GCM: TOTP құпиясы шифрланған',
    'Сессия бекіту (fixation) қорғанысы',
    'CSRF токені әр формада',
    'IP бойынша жылдамдық шектеуі',
    'signCount — кілт көшірмесін анықтау',
    'Аудит журналы (JSONL): әр кіру оқиғасы',
  ];
  let cx = 0.85, cy = 5.15;
  sec.forEach((t, i) => {
    s.addShape('roundRect', { x: cx, y: cy + 0.03, w: 0.14, h: 0.14, rectRadius: 0.07, fill: { color: RED }, line: { type: 'none' } });
    s.addText(t, { x: cx + 0.25, y: cy - 0.08, w: 3.75, h: 0.5, fontFace: BODY, fontSize: 12.5, color: 'FFFFFF', valign: 'middle', isTextBox: true, margin: 0 });
    if (i % 2 === 1) { cx += 4.1; cy = 5.15; } else { cy += 0.72; }
  });
  s.addNotes('Қорғаныс үш қабат: құпиясөз (scrypt), екінші фактор (TOTP не кілт), ең бастысы — үшінші қабат: кілт origin/RP атауын тексереді. Оған қоса жүйенің өз қауіпсіздігі: шифрлау, CSRF, сессия, жылдамдық шектеуі, signCount, аудит.');
})();

// =========================================================
// 6 — МЕНІҢ ҮЛЕСІМ
// =========================================================
(() => {
  const s = add();
  header(s, 'Менің үлесім', 6);
  const ctr = [
    ['Origin байланысы', 'WebAuthn кілті тек нақты auth.sapar.test үшін жұмыс істейді'],
    ['signCount', 'кілт клонын (көшірмесін) анықтап, бас тартады'],
    ['TOTP replay қорғанысы', 'қолданылған код қайта өтпейді (last_totp_step)'],
    ['Жылдамдық + lockout', 'IP бойынша шектеу, 2ФА құлыптауы'],
  ];
  const cw = 3.02, gap = 0.12; let x = 0.55;
  ctr.forEach(([t, d], i) => {
    card(s, x, 1.5, cw, 2.5);
    s.addShape('roundRect', { x: x + 0.25, y: 1.75, w: 0.5, h: 0.5, rectRadius: 0.1, fill: { color: GRNBG }, line: { type: 'none' } });
    s.addText('✓', { x: x + 0.25, y: 1.73, w: 0.5, h: 0.5, fontFace: HEAD, fontSize: 18, bold: true, color: GREEN, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(t, { x: x + 0.25, y: 2.4, w: cw - 0.5, h: 0.7, fontFace: HEAD, fontSize: 14.5, bold: true, color: INK, isTextBox: true, margin: 0, lineSpacingMultiple: 0.95 });
    s.addText(d, { x: x + 0.25, y: 3.1, w: cw - 0.5, h: 0.8, fontFace: BODY, fontSize: 11.5, color: MUTE, isTextBox: true, margin: 0, lineSpacingMultiple: 1.0 });
    x += cw + gap;
  });
  // табылған олқылық
  card(s, 0.55, 4.25, 12.28, 2.45, { fill: INKBG });
  s.addShape('roundRect', { x: 0.85, y: 4.55, w: 2.1, h: 0.5, rectRadius: 0.25, fill: { color: RED }, line: { type: 'none' } });
  s.addText('ТАБЫЛҒАН ОЛҚЫЛЫҚ', { x: 0.85, y: 4.55, w: 2.1, h: 0.5, fontFace: HEAD, fontSize: 10, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
  s.addText('Күшейтілмеген (HARDENING=off) режимде replay-қорғаныс, 2ФА құлыптауы және IP шектеуі өшеді — сонда TOTP коды қайта өтеді, іріктеу тоқтамайды.', { x: 0.85, y: 5.2, w: 11.6, h: 0.9, fontFace: BODY, fontSize: 14, color: 'FFFFFF', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  s.addText('Күшейтілген режим осы олқылықты жабады — айырмашылықты E2–E4 эксперименттерінде сандық көрсетемін.', { x: 0.85, y: 6.1, w: 11.6, h: 0.5, fontFace: BODY, fontSize: 12.5, italic: true, color: PK_MD, isTextBox: true, margin: 0 });
  s.addNotes('Менің үлесім — төрт қосымша бақылау: origin байланысы, signCount, TOTP replay қорғанысы, жылдамдық пен lockout. Бұған қоса олқылық таптым: күшейтілмеген режимде қорғаныстар өшіп, TOTP осалдана түседі. Күшейтілген режим оны жабады.');
})();

// =========================================================
// 7 — ОҚШАУЛАНҒАН СТЕНД
// =========================================================
(() => {
  const s = add();
  header(s, 'Оқшауланған зертханалық стенд', 7);
  const comp = [
    ['Портал', 'Node.js 22 · Express 5', 'app'],
    ['Прокси (TLS)', 'Nginx · жергілікті CA', 'proxy'],
    ['Фишинг (AitM)', 'кері прокси, нақты уақытта', 'phish'],
    ['Runner', 'Playwright · виртуал FIDO2', 'runner'],
  ];
  const cw = 3.02, gap = 0.12; let x = 0.55;
  comp.forEach(([t, d]) => {
    card(s, x, 1.5, cw, 1.95);
    s.addText(t, { x: x + 0.25, y: 1.72, w: cw - 0.5, h: 0.5, fontFace: HEAD, fontSize: 15.5, bold: true, color: INK, isTextBox: true, margin: 0 });
    s.addShape('line', { x: x + 0.27, y: 2.25, w: 0.8, h: 0, line: { color: RED, width: 2 } });
    s.addText(d, { x: x + 0.25, y: 2.4, w: cw - 0.5, h: 0.9, fontFace: BODY, fontSize: 12.5, color: MUTE, isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
    x += cw + gap;
  });
  // оқшаулау белгілері
  const feats = [
    ['10.10.0.0/24', 'ішкі Docker желісі, сыртқы маршрут жоқ'],
    ['Оқу аккаунттары', 'ойдан шығарылған, нақты дербес дерек жоқ'],
    ['Бір команда', 'docker compose up — толық қайта құрылады'],
  ];
  x = 0.55;
  feats.forEach(([b, d]) => {
    statCard(s, x, 3.7, 4.03, 1.55, b, d, { bigSize: 24 });
    x += 4.03 + 0.1;
  });
  // шабуыл тек стенд ішінде
  card(s, 0.55, 5.45, 12.28, 1.25, { fill: GRNBG, flat: true, line: GREEN });
  s.addText('⛨', { x: 0.85, y: 5.6, w: 0.8, h: 0.9, fontFace: HEAD, fontSize: 30, color: GREEN, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
  s.addText([
    { text: 'Этика: ', options: { bold: true, color: GREEN } },
    { text: 'барлық шабуыл тек өз стендім ішінде, өз порталыма қарсы жүргізілді. Университет не сыртқы желіге тиіспейді, нақты зиянды бағдарлама жоқ.', options: { color: INK } },
  ], { x: 1.75, y: 5.6, w: 10.9, h: 0.95, fontFace: BODY, fontSize: 13.5, valign: 'middle', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  s.addNotes('Стенд толық оқшауланған: ішкі Docker желісі, сыртқа маршрут жоқ, аккаунттар ойдан шығарылған, бір командамен қайта құрылады. Барлық шабуыл тек өз порталыма, стенд ішінде — этикалық талап осында.');
})();

// =========================================================
// 8 — ЭКСПЕРИМЕНТ ЖОСПАРЫ
// =========================================================
(() => {
  const s = add();
  header(s, 'Эксперимент жоспары', 8);
  // сол жақ — режимдер
  card(s, 0.55, 1.5, 3.7, 5.2);
  s.addText('Екі режим', { x: 0.85, y: 1.75, w: 3.1, h: 0.4, fontFace: HEAD, fontSize: 13, bold: true, color: RED, isTextBox: true, margin: 0 });
  [['off', 'Базалық', 'қорғаныстар өшік'], ['on', 'Күшейтілген', 'ұсынылған жүйе']].forEach(([k, t, d], i) => {
    const y = 2.25 + i * 1.3;
    s.addShape('roundRect', { x: 0.85, y, w: 3.1, h: 1.1, rectRadius: 0.1, fill: { color: i ? GRNBG : PK_TR }, line: { type: 'none' } });
    s.addText(t, { x: 1.05, y: y + 0.12, w: 2.7, h: 0.45, fontFace: HEAD, fontSize: 15, bold: true, color: i ? GREEN : REDDK, isTextBox: true, margin: 0 });
    s.addText('HARDENING=' + k + ' · ' + d, { x: 1.05, y: y + 0.6, w: 2.7, h: 0.4, fontFace: BODY, fontSize: 11, color: MUTE, isTextBox: true, margin: 0 });
  });
  statCard(s, 0.85, 5.0, 3.1, 1.45, '6 × 2 × 3', '6 эксперимент × 2 режим × 3 серия (орташа ± σ)', { bigSize: 24 });
  // оң жақ — эксперименттер тізімі
  const exps = [
    ['E1', 'Фишинг — аккаунт басып алу (AitM)'],
    ['E2', 'TOTP кодын өрескел іріктеу (brute force)'],
    ['E3', 'TOTP кодын қайта қолдану (replay)'],
    ['E4', 'Құпиясөз тасқыны (credential stuffing)'],
    ['E5', 'WebAuthn қолтаңбасын қайта қолдану'],
    ['E6', 'UX / өнімділік: кіру уақыты, әрекет саны'],
  ];
  let y = 1.5;
  exps.forEach(([n, t]) => {
    card(s, 4.4, y, 8.43, 0.78);
    s.addText(n, { x: 4.65, y: y, w: 0.8, h: 0.78, fontFace: HEAD, fontSize: 18, bold: true, color: RED, valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(t, { x: 5.5, y: y, w: 7.1, h: 0.78, fontFace: BODY, fontSize: 14, color: INK, valign: 'middle', isTextBox: true, margin: 0 });
    y += 0.885;
  });
  s.addText('Метрикалар: шабуыл сәттілігі (ASR) · заңды қолданушыға кедергі (FRR) · кіру уақыты · серверде өңдеу · әрекет саны', { x: 4.4, y: 6.82, w: 8.43, h: 0.4, fontFace: BODY, fontSize: 10.5, italic: true, color: MUTE, isTextBox: true, margin: 0 });
  s.addNotes('Әр эксперименттің екі режимі бар: базалық (қорғаныс өшік) және күшейтілген. Әрқайсысы 3 серия, орташа мен ауытқу есептеледі. Алты эксперимент: фишинг, brute force, replay, stuffing, WebAuthn replay және UX.');
})();

// =========================================================
// 9 — ШАБУЫЛ НӘТИЖЕЛЕРІ
// =========================================================
(() => {
  const s = add();
  header(s, 'Шабуыл нәтижелері: кілт ұстайды', 9);
  // E1 диаграмма — аккаунт басып алу %
  card(s, 0.55, 1.5, 6.6, 4.05);
  s.addText('E1 · Фишингпен аккаунт басып алу (hijack)', { x: 0.85, y: 1.7, w: 6.0, h: 0.4, fontFace: HEAD, fontSize: 13.5, bold: true, color: INK, isTextBox: true, margin: 0 });
  const e1data = [{ name: 'Басып алу', labels: ['Құпиясөз', 'TOTP', 'WebAuthn', 'Passkey'], values: [100, 100, 0, 0] }];
  s.addChart('bar', e1data, {
    x: 0.75, y: 2.2, w: 6.2, h: 3.15, barDir: 'col',
    chartColors: [RED], showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: INK, dataLabelFontFace: BODY, dataLabelFontSize: 12, dataLabelFontBold: true,
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisHidden: true, valGridLine: { style: 'none' },
    catAxisLabelColor: INK, catAxisLabelFontFace: BODY, catAxisLabelFontSize: 11.5, catGridLine: { style: 'none' },
    showLegend: false, showTitle: false, barGapWidthPct: 55,
  });
  // оң жақ — екі кіші нәтиже
  statCard(s, 7.3, 1.5, 5.53, 1.9, '0 %', 'WebAuthn / passkey — фишингпен басып алу (екі режимде де). Кілт origin-ды тексереді.', { color: GREEN, bigSize: 42, bar: 0.0 });
  statCard(s, 7.3, 3.6, 5.53, 1.95, '100 %', 'Құпиясөз / TOTP — нақты уақыттағы фишингте басып алынды. Код та ұрланады.', { color: RED, bigSize: 42, bar: 1.0 });
  // төменгі жол — E2/E3/E4
  const row = [
    ['E3 · Replay', '100% → 0%', 'қолданылған TOTP коды күшейтілген режимде қайта өтпейді'],
    ['E2 · Brute force', '0,8 сағ → 1,3 жыл', '50% табуға кететін уақыт: базалық → күшейтілген (6-әрекетте құлып)'],
    ['E4 · Stuffing', '100% → 0%', 'тек құпиясөз аккаунттары бұзылды; 2ФА-лы аккаунт — 0%'],
  ];
  let x = 0.55;
  row.forEach(([t, big, d]) => {
    card(s, x, 5.7, 4.03, 1.0, { fill: INKBG });
    s.addText(t, { x: x + 0.22, y: 5.8, w: 2.0, h: 0.35, fontFace: HEAD, fontSize: 11, bold: true, color: RED, isTextBox: true, margin: 0 });
    s.addText(big, { x: x + 2.0, y: 5.78, w: 1.85, h: 0.4, fontFace: HEAD, fontSize: 14, bold: true, color: 'FFFFFF', align: 'right', isTextBox: true, margin: 0 });
    s.addText(d, { x: x + 0.22, y: 6.18, w: 3.6, h: 0.5, fontFace: BODY, fontSize: 9.5, color: 'C8D0DA', isTextBox: true, margin: 0, lineSpacingMultiple: 0.95 });
    x += 4.03 + 0.1;
  });
  s.addNotes('Ең басты нәтиже. E1: құпиясөз бен TOTP фишингте 100% басып алынды, ал WebAuthn мен passkey — 0%, екі режимде де, себебі кілт домен атауын тексереді. E3 replay: 100%-дан 0%-ға. E2: іріктеу 0,8 сағаттан 1,3 жылға дейін қиындайды. E4: тек құпиясөз аккаунттары бұзылды.');
})();

// =========================================================
// 10 — UX / ӨНІМДІЛІК
// =========================================================
(() => {
  const s = add();
  header(s, 'UX пен өнімділік: кілт — ең жылдам', 10);
  card(s, 0.55, 1.5, 7.3, 5.2);
  s.addText('E6 · Кіру уақыты, мс (төмен — жақсы)', { x: 0.85, y: 1.7, w: 6.5, h: 0.4, fontFace: HEAD, fontSize: 13.5, bold: true, color: INK, isTextBox: true, margin: 0 });
  const e6 = [{ name: 'Кіру уақыты, мс', labels: ['Passkey', 'Құпиясөз', 'WebAuthn', 'TOTP'], values: [118, 140, 247, 249] }];
  s.addChart('bar', e6, {
    x: 0.7, y: 2.15, w: 7.0, h: 4.35, barDir: 'bar',
    chartColors: [RED], showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: INK, dataLabelFontFace: BODY, dataLabelFontSize: 12, dataLabelFontBold: true,
    valAxisHidden: true, valGridLine: { style: 'none' }, valAxisMinVal: 0, valAxisMaxVal: 290,
    catAxisLabelColor: INK, catAxisLabelFontFace: BODY, catAxisLabelFontSize: 12.5, catGridLine: { style: 'none' }, catAxisOrientation: 'maxMin',
    showLegend: false, showTitle: false, barGapWidthPct: 60,
  });
  // оң жақ — түсініктер
  statCard(s, 8.1, 1.5, 4.73, 1.65, '1 әрекет', 'Passkey: бір қадам, құпиясөзсіз. TOTP — 5 әрекет.', { color: GREEN, bigSize: 30 });
  statCard(s, 8.1, 3.3, 4.73, 1.65, '≈ 33 мс', 'Серверде өңдеу уақыты — қосылу сәтінде бір рет қана', { color: RED, bigSize: 30 });
  card(s, 8.1, 5.1, 4.73, 1.6, { fill: INKBG });
  s.addText('TOTP уақыт ауытқуы', { x: 8.35, y: 5.28, w: 4.2, h: 0.35, fontFace: HEAD, fontSize: 12, bold: true, color: RED, isTextBox: true, margin: 0 });
  s.addText('±30 с — қабылданады · ±60 с — қабылданбайды (replay терезесі тар)', { x: 8.35, y: 5.65, w: 4.3, h: 0.9, fontFace: BODY, fontSize: 12.5, color: 'FFFFFF', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  s.addNotes('Қорғаныс қолайсыздық тудырмайды. Passkey — ең жылдам (118 мс) әрі бір-ақ әрекет, құпиясөзсіз. Серверде өңдеу 33 мс, тек қосылу сәтінде. TOTP уақыт ауытқуы ±30 секундпен шектелген.');
})();

// =========================================================
// 11 — ШЕКТЕУЛЕР МЕН ДАМУ
// =========================================================
(() => {
  const s = add();
  header(s, 'Шектеулер мен даму бағыттары', 11);
  card(s, 0.55, 1.5, 6.1, 5.2);
  s.addText('Шектеулер', { x: 0.85, y: 1.75, w: 5, h: 0.4, fontFace: HEAD, fontSize: 14, bold: true, color: RED, isTextBox: true, margin: 0 });
  bullets(s, 0.85, 2.25, 5.5, [
    { t: 'TOTP фишингке толық төзімді емес — кодты нақты уақытта ұрлауға болады', b: true },
    'Ұрланған құрылғы + фишинг қаупі сақталады (passkey бұл жерде де көмектеседі)',
    'Өлшемдер бір хостта — уақыт мәндері салыстырмалы түрде ғана',
    'Портал — оқу жүйесі, өнеркәсіптік ауқым емес',
  ], { fs: 13.5, gap: 13, h: 4.2 });
  card(s, 6.75, 1.5, 6.08, 5.2, { fill: INKBG });
  s.addText('Келесі қадамдар', { x: 7.05, y: 1.75, w: 5, h: 0.4, fontFace: HEAD, fontSize: 14, bold: true, color: RED, isTextBox: true, margin: 0 });
  const next = ['WebAuthn-only режим (парольсіз, толық фишингке төзімді)', 'Құрылғы күйін тексеру (device posture)', 'Аудит → Wazuh / SIEM интеграциясы', 'Жоғары қолжетімділік (HA) + PostgreSQL', 'Қалпына келтіру ағынын кеңейту'];
  s.addText(next.map((t, i) => ({ text: t, options: { bullet: { code: '2022', indent: 14 }, color: 'FFFFFF', breakLine: true, paraSpaceAfter: 13, fontSize: 13.5 } })), { x: 7.05, y: 2.25, w: 5.5, h: 4.2, fontFace: BODY, valign: 'top', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
  s.addNotes('Шектеулер: TOTP толық төзімді емес, ұрланған құрылғы қаупі қалады, өлшемдер бір хостта. Даму бағыты — парольсіз WebAuthn-only режим, device posture, SIEM, HA.');
})();

// =========================================================
// 12 — ҚОРЫТЫНДЫ
// =========================================================
(() => {
  const s = add();
  s.background = { color: INKBG };
  wordmark(s, 0.6, 0.55, true);
  s.addText('Қорытынды', { x: 0.6, y: 1.3, w: 8, h: 0.8, fontFace: HEAD, fontSize: 30, bold: true, color: 'FFFFFF', isTextBox: true, margin: 0 });
  const res = [
    ['0 %', 'WebAuthn / passkey фишингпен басып алынды', GREEN],
    ['100 %', 'құпиясөз / TOTP фишингте басып алынды', RED],
    ['100→0 %', 'TOTP replay күшейтілген режимде жабылды', RED],
    ['118 мс', 'passkey — ең жылдам, бір әрекет', GREEN],
  ];
  let x = 0.6;
  res.forEach(([big, lab, col]) => {
    s.addShape('roundRect', { x, y: 2.45, w: 2.95, h: 2.0, rectRadius: 0.14, fill: { color: '2E3A4B' }, line: { type: 'none' } });
    s.addText(big, { x: x + 0.22, y: 2.65, w: 2.5, h: 0.7, fontFace: HEAD, fontSize: 30, bold: true, color: col, isTextBox: true, margin: 0 });
    s.addText(lab, { x: x + 0.22, y: 3.45, w: 2.55, h: 0.9, fontFace: BODY, fontSize: 12, color: 'D5DBE4', isTextBox: true, margin: 0, lineSpacingMultiple: 1.05 });
    x += 2.95 + 0.14;
  });
  s.addText('Күшейтілген ағындағы олқылық (TOTP-сыз кіру / replay) табылып, жабылды. Қорытынды: фишингке төзімділік қолданушының ұқыптылығына емес, кілттің домен тексеруіне негізделуі керек.', { x: 0.6, y: 4.75, w: 10.5, h: 1.0, fontFace: BODY, fontSize: 14.5, color: 'E6EAF0', isTextBox: true, margin: 0, lineSpacingMultiple: 1.1 });
  s.addShape('line', { x: 0.6, y: 5.95, w: 12.1, h: 0, line: { color: '3A465A', width: 1 } });
  s.addText('Назарларыңызға рахмет!', { x: 0.6, y: 6.15, w: 8, h: 0.6, fontFace: HEAD, fontSize: 22, bold: true, color: 'FFFFFF', isTextBox: true, margin: 0 });
  s.addText('[Аты-жөні] · МНИС-26 · Есенов университеті · Ақтау, 2026', { x: 0.6, y: 6.8, w: 10, h: 0.4, fontFace: BODY, fontSize: 12, color: 'AEB8C6', isTextBox: true, margin: 0 });
  s.addNotes('Қорытынды сандар: WebAuthn/passkey 0%, құпиясөз/TOTP 100%, replay 100→0%, passkey 118 мс. Олқылық табылып жабылды. Басты тұжырым: фишингке төзімділік кілттің домен тексеруіне негізделуі керек. Назарларыңызға рахмет.');
})();

pres.writeFile({ fileName: path.join(ROOT, 'report', 'Презентация.pptx') }).then((f) => {
  console.log('жазылды:', f, '·', slides.length, 'слайд');
}).catch((e) => { console.error('ҚАТЕ:', e); process.exit(1); });
