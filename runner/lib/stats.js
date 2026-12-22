// Статистика және нәтижелерді жазу (CSV/JSON).
const fs = require('node:fs');
const path = require('node:path');

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

// Таңдамалы стандартты ауытқу (n-1)
function std(xs) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

const round = (x, d = 3) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : x);

// seriesValues: әр серияның бір сандық көрсеткіші (мысалы, сәттілік үлесі) → орташа ± std серия бойынша
function summarize(seriesValues) {
  return { series: seriesValues.length, perSeries: seriesValues.map((v) => round(v)), mean: round(mean(seriesValues)), std: round(std(seriesValues)) };
}

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!rows.length) return fs.writeFileSync(file, '');
  const cols = Object.keys(rows[0]);
  fs.writeFileSync(file, [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n');
}

function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}

module.exports = { mean, std, round, summarize, writeCsv, writeJson };
