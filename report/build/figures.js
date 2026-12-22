// ТЖ суреттері: SVG → PNG (ImageMagick, 150 dpi). Диаграммалар нәтижелер JSON-ынан салынады.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { m } = require('./results');

const OUT = path.join(__dirname, 'fig');
const F = 'Liberation Serif';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function render(name, w, h, body) {
  fs.mkdirSync(OUT, { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><marker id="a" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0,0 L10,4 L0,8 z" fill="#222"/></marker></defs>
<rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
  const svgFile = path.join(OUT, `${name}.svg`);
  const png = path.join(OUT, `${name}.png`);
  fs.writeFileSync(svgFile, svg);
  execFileSync('magick', ['-density', '150', svgFile, '-background', 'white', '-flatten', png]);
  return png;
}

const box = (x, y, w, h, lines, fill = '#eef3f8', stroke = '#1f3b57', dash = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` +
  lines
    .map((t, i) => `<text x="${x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * 17 + 5}" font-family="${F}" font-size="${i === 0 ? 15 : 13}" text-anchor="middle" ${i === 0 ? 'font-weight="bold"' : ''}>${esc(t)}</text>`)
    .join('');
// Стрелка: сызық + қолмен салынған үшбұрыш ұшы (ImageMagick SVG marker-ді қолдамайды)
function head(x1, y1, x2, y2, color) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const L = 11, Wd = 5;
  const bx = x2 - L * Math.cos(a), by = y2 - L * Math.sin(a);
  const p1 = `${bx + Wd * Math.sin(a)},${by - Wd * Math.cos(a)}`;
  const p2 = `${bx - Wd * Math.sin(a)},${by + Wd * Math.cos(a)}`;
  return `<polygon points="${x2},${y2} ${p1} ${p2}" fill="${color}"/>`;
}
const arrow = (x1, y1, x2, y2, label = '', dx = 0, dy = -6, color = '#222', dash = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` +
  head(x1, y1, x2, y2, color) +
  (label ? `<text x="${(x1 + x2) / 2 + dx}" y="${(y1 + y2) / 2 + dy}" font-family="${F}" font-size="12" text-anchor="middle">${esc(label)}</text>` : '');
const text = (x, y, t, size = 13, anchor = 'start', extra = '') => `<text x="${x}" y="${y}" font-family="${F}" font-size="${size}" text-anchor="${anchor}" ${extra}>${esc(t)}</text>`;

function standDiagram() {
  return render(
    'stand',
    900,
    430,
    `<rect x="15" y="15" width="870" height="400" rx="10" fill="#fafafa" stroke="#888" stroke-dasharray="6 4"/>` +
      text(30, 40, 'stand желісі 10.10.0.0/24 (internal: true – сыртқы желіге шығу жоқ)', 14, 'start', 'font-weight="bold"') +
      box(40, 150, 200, 90, ['runner 10.10.0.30', 'Chromium + виртуалды', 'FIDO2 кілті, скрипттер'], '#fff4e5', '#a15c00') +
      box(350, 150, 200, 90, ['proxy 10.10.0.2', 'Nginx, TLS :443', 'стенд CA сертификаттары']) +
      box(660, 70, 200, 90, ['app 10.10.0.10:3000', 'портал, SQLite', 'HARDENING=on|off'], '#e8f5ec', '#1e6b3a') +
      box(660, 260, 200, 90, ['phish 10.10.0.20:4000', 'AitM проксиі', 'loot: creds + cookie'], '#fdecec', '#a12a2a') +
      arrow(240, 180, 350, 180, 'https://auth.sapar.test') +
      arrow(240, 215, 350, 215, 'https://auth-sapar.test', 0, 16) +
      arrow(550, 175, 660, 120, 'auth.sapar.test') +
      arrow(550, 215, 660, 290, 'auth-sapar.test', 0, 18) +
      `<line x1="660" y1="330" x2="470" y2="330" stroke="#a12a2a" stroke-width="2"/>` +
      arrow(470, 330, 470, 242, '', 0, 0, '#a12a2a') +
      text(565, 350, 'сұрауларды нақты сайтқа жеткізу', 12, 'middle') +
      `<line x1="300" y1="60" x2="300" y2="400" stroke="#555" stroke-width="1" stroke-dasharray="2 4"/>` +
      text(305, 395, 'сенім шекарасы (TLS)', 11) +
      `<line x1="605" y1="60" x2="605" y2="400" stroke="#555" stroke-width="1" stroke-dasharray="2 4"/>` +
      text(610, 395, 'ішкі HTTP, X-Forwarded-*', 11)
  );
}

function flowDiagram() {
  return render(
    'flow',
    900,
    470,
    box(20, 30, 170, 60, ['GET/POST /login', 'логин + құпиясөз']) +
      box(260, 30, 190, 60, ['scrypt тексеру', 'IP шектеу (20/5 мин)']) +
      box(520, 30, 170, 60, ['2FA қосулы ма?']) +
      box(730, 30, 150, 60, ['/home', 'толық кіру'], '#e8f5ec', '#1e6b3a') +
      box(470, 150, 270, 70, ['session.pending', 'sid жаңартылды, TTL 5 мин']) +
      box(20, 290, 250, 90, ['TOTP (RFC 6238)', '±1 қадам, replay қорғауы', 'AES-GCM шифрланған құпия']) +
      box(325, 290, 250, 90, ['WebAuthn (2FA)', 'challenge бір рет, TTL 5 мин', 'origin + RP ID + signCount']) +
      box(630, 290, 250, 90, ['Қалпына келтіру коды', 'SHA-256, бір рет', 'атомарлы UPDATE']) +
      box(20, 160, 200, 60, ['Passkey (құпиясөзсіз)', 'discoverable credential'], '#fff4e5', '#a15c00') +
      box(270, 410, 360, 50, ['5 қате → аккаунт 15 мин бұғатталады'], '#fdecec', '#a12a2a') +
      text(450, 275, 'сәтті болса → completeLogin(): жаңа sid → /home', 13, 'middle', 'font-style="italic"') +
      arrow(190, 60, 260, 60) +
      arrow(450, 60, 520, 60) +
      arrow(690, 60, 730, 60, 'жоқ') +
      arrow(605, 90, 605, 150, 'иә', 18, 0) +
      arrow(520, 220, 145, 290) +
      arrow(605, 220, 450, 290) +
      arrow(660, 220, 755, 290) +
      arrow(120, 160, 760, 92, 'completeLogin(): sid жаңартылады', 0, -8, '#a15c00', '5 4') +
      arrow(450, 380, 450, 410, '', 0, 0, '#a12a2a')
  );
}

function aitmDiagram() {
  return render(
    'aitm',
    900,
    420,
    box(20, 40, 180, 80, ['Құрбан браузері', 'origin: auth-sapar.test'], '#fff4e5', '#a15c00') +
      box(360, 40, 180, 80, ['phish (AitM)', 'creds + cookie жазады'], '#fdecec', '#a12a2a') +
      box(700, 40, 180, 80, ['Нақты портал', 'auth.sapar.test'], '#e8f5ec', '#1e6b3a') +
      arrow(200, 70, 360, 70, 'логин, құпиясөз, TOTP') +
      arrow(540, 70, 700, 70, 'дәл сол сұраулар') +
      arrow(700, 100, 540, 100, 'Set-Cookie: sid', 0, 16) +
      arrow(360, 100, 200, 100, 'cookie (Domain жойылған)', 0, 16) +
      text(450, 165, 'Құпиясөз / TOTP: шабуылдаушы sid-ті алып, нақты /home бетіне кіреді → СЕССИЯ ҰРЛАНДЫ', 14, 'middle', 'font-weight="bold" fill="#a12a2a"') +
      `<line x1="20" y1="190" x2="880" y2="190" stroke="#999"/>` +
      box(20, 220, 260, 110, ['WebAuthn қолтаңбасы', 'clientDataJSON.origin =', '"https://auth-sapar.test"', 'rpIdHash = H(rpId)']) +
      box(320, 220, 260, 110, ['Браузер', 'rpId ≠ ағымдағы домен → SecurityError', 'немесе бұл домен үшін кілт жоқ', '→ NotAllowedError']) +
      box(620, 220, 260, 110, ['Сервер', 'expectedOrigin = https://auth.sapar.test', 'expectedRPID = auth.sapar.test', '→ тексеру сәтсіз']) +
      arrow(280, 275, 320, 275) +
      arrow(580, 275, 620, 275) +
      text(450, 375, 'FIDO2 / passkey: қолтаңба доменге криптографиялық түрде байланған → ФИШИНГ СӘТСІЗ', 14, 'middle', 'font-weight="bold" fill="#1e6b3a"')
  );
}

// Бағаналы диаграмма: мәндер + std қателік сызықтары
function barChart(name, title, yLabel, cats, series, yMax, fmt) {
  const W = 900, H = 430, L = 90, R = 30, T = 50, B = 80;
  const pw = W - L - R, ph = H - T - B;
  const gw = pw / cats.length;
  const bw = Math.min(60, (gw * 0.75) / series.length);
  let body = text(W / 2, 28, title, 16, 'middle', 'font-weight="bold"');
  for (let i = 0; i <= 5; i++) {
    const v = (yMax * i) / 5;
    const y = T + ph - (ph * i) / 5;
    body += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="#ddd"/>` + text(L - 8, y + 4, fmt(v), 12, 'end');
  }
  body += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#222"/><line x1="${L}" y1="${T + ph}" x2="${W - R}" y2="${T + ph}" stroke="#222"/>`;
  body += `<text x="22" y="${T + ph / 2}" font-family="${F}" font-size="13" text-anchor="middle" transform="rotate(-90 22 ${T + ph / 2})">${esc(yLabel)}</text>`;
  cats.forEach((c, ci) => {
    const gx = L + gw * ci + gw / 2 - (bw * series.length) / 2;
    series.forEach((s, si) => {
      const v = s.values[ci];
      const x = gx + si * bw;
      const hgt = (ph * v.mean) / yMax;
      const y = T + ph - hgt;
      body += `<rect x="${x + 4}" y="${y}" width="${bw - 8}" height="${Math.max(hgt, 1)}" fill="${s.color}" stroke="#333"/>`;
      const e1 = T + ph - (ph * (v.mean + v.std)) / yMax, e2 = T + ph - (ph * Math.max(0, v.mean - v.std)) / yMax;
      if (v.std > 0) body += `<line x1="${x + bw / 2}" y1="${e1}" x2="${x + bw / 2}" y2="${e2}" stroke="#000"/><line x1="${x + bw / 2 - 6}" y1="${e1}" x2="${x + bw / 2 + 6}" y2="${e1}" stroke="#000"/>`;
      body += text(x + bw / 2, y - 6, fmt(v.mean), 12, 'middle');
    });
    body += text(L + gw * ci + gw / 2, T + ph + 22, c, 13, 'middle');
  });
  if (series.length > 1) {
    series.forEach((s, si) => {
      const x = L + 20 + si * 260;
      body += `<rect x="${x}" y="${H - 30}" width="14" height="14" fill="${s.color}" stroke="#333"/>` + text(x + 20, H - 18, s.name, 13);
    });
  }
  return render(name, W, H, body);
}

const METHODS = ['password', 'totp', 'webauthn', 'passkey'];
const LABEL = { password: 'Құпиясөз', totp: 'Құпиясөз + TOTP', webauthn: 'Құпиясөз + WebAuthn', passkey: 'Passkey' };

function phishingChart() {
  const pc = (v) => ({ mean: v.mean * 100, std: v.std * 100 });
  return barChart(
    'e1',
    'E1. AitM фишинг: сессияны ұрлау және құпиясөзді ұстау үлесі (HARDENING=on)',
    'Үлес, %',
    METHODS.map((k) => LABEL[k]),
    [
      { name: 'Сессия ұрланды', color: '#c0392b', values: METHODS.map((k) => pc(m('on', 'e1-phishing', k, 'hijack_rate'))) },
      { name: 'Құпиясөз ұсталды', color: '#7f8c8d', values: METHODS.map((k) => pc(m('on', 'e1-phishing', k, 'password_captured_rate'))) },
    ],
    100,
    (v) => `${Math.round(v)}`
  );
}

function uxChart() {
  const vals = METHODS.map((k) => m('on', 'e6-ux', k, 'login_ms'));
  const max = Math.ceil(Math.max(...vals.map((v) => v.mean + v.std)) / 100) * 100 + 100;
  return barChart('e6', 'E6. Заңды кіру уақыты (автоматтандырылған браузер, HARDENING=on)', 'Уақыт, мс', METHODS.map((k) => LABEL[k]), [{ name: 'Кіру уақыты', color: '#2e86c1', values: vals }], max, (v) => `${Math.round(v)}`);
}

function skewChart() {
  const offs = [-90, -60, -30, 0, 30, 60, 90];
  const vals = offs.map((o) => {
    const v = m('on', 'e6-ux', `totp_skew_${o > 0 ? '+' : ''}${o}s`, 'accepted_rate');
    return { mean: v.mean * 100, std: v.std * 100 };
  });
  return barChart('skew', 'E6. Телефон сағатының ауытқуы кезінде TOTP кодының қабылдануы', 'Қабылданды, %', offs.map((o) => `${o > 0 ? '+' : ''}${o} с`), [{ name: 'Қабылданды', color: '#27ae60', values: vals }], 100, (v) => `${Math.round(v)}`);
}

function all() {
  return { stand: standDiagram(), flow: flowDiagram(), aitm: aitmDiagram(), e1: phishingChart(), e6: uxChart(), skew: skewChart() };
}

module.exports = { all, standDiagram, flowDiagram, aitmDiagram };

if (require.main === module) {
  console.log(standDiagram(), flowDiagram(), aitmDiagram());
}
