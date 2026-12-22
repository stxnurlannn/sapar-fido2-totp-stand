// Барлық эксперименттердің summary.json файлдарынан results/summary.md кестелерін жасау.
const fs = require('node:fs');
const path = require('node:path');

const RESULTS = process.env.RESULTS_DIR || '/results';
const TITLES = {
  'e1-phishing': 'E1. AitM фишинг (T1566.002, T1557, T1539)',
  'e2-totp-bruteforce': 'E2. TOTP кодын онлайн іріктеу (T1110.001)',
  'e3-totp-replay': 'E3. TOTP кодын қайта қолдану (T1111)',
  'e4-stuffing': 'E4. Credential stuffing (T1110.004)',
  'e5-webauthn-replay': 'E5. WebAuthn жауабын қайта жіберу (T1550)',
  'e6-ux': 'E6. Пайдаланушы тәжірибесі, өнімділік, сағат ауытқуы',
};

const fmt = (m) => {
  const d = Math.abs(m.mean) >= 100 ? 1 : 3;
  return `${m.mean.toFixed(d)} ± ${m.std.toFixed(d)}`;
};

function main() {
  const out = ['# Эксперимент нәтижелері', '', `Жасалған уақыты: ${new Date().toISOString()}. Әр мән – серия бойынша орташа ± стандартты ауытқу (n−1).`, ''];
  for (const exp of Object.keys(TITLES)) {
    const modes = ['off', 'on'].filter((m) => fs.existsSync(path.join(RESULTS, m, exp, 'summary.json')));
    if (!modes.length) continue;
    out.push(`## ${TITLES[exp]}`, '', '| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |', '|---|---|---|---|---|');
    const analytics = [];
    for (const mode of modes) {
      const s = JSON.parse(fs.readFileSync(path.join(RESULTS, mode, exp, 'summary.json'), 'utf8'));
      for (const [group, metrics] of Object.entries(s.groups)) {
        for (const [metric, m] of Object.entries(metrics)) out.push(`| ${mode} | ${group} | ${metric} | ${fmt(m)} | ${m.series} |`);
      }
      if (s.analytic) analytics.push([mode, s.analytic]);
      if (s.n_per_series) out.push(`| ${mode} | — | әр сериядағы сынақ саны | ${s.n_per_series} | — |`);
    }
    out.push('');
    for (const [mode, a] of analytics) {
      out.push(`Аналитикалық бағалау (HARDENING=${mode}): бір әрекеттің сәттілік ықтималдығы ${a.p_single}; 50% ықтималдыққа ${a.attempts_for_50pct} әрекет керек; тиімді жылдамдық ${a.effective_attempts_per_hour} әрекет/сағ; 50%-ға жету уақыты ≈ ${a.hours_to_50pct} сағ; 24 сағаттағы сәттілік ықтималдығы ${a.p_success_after_24h.toExponential(3)}.`, '');
    }
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.md'), out.join('\n') + '\n');
  console.log(out.join('\n'));
}

main();
