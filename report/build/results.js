// results/ қалтасындағы эксперимент нәтижелерін оқу және мәтінге форматтау.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.env.REPORT_RESULTS || path.resolve(__dirname, '../../results');

function load(mode, exp) {
  const f = path.join(ROOT, mode, exp, 'summary.json');
  if (!fs.existsSync(f)) throw new Error(`Нәтиже жоқ: ${f} – алдымен scripts/run-experiments.sh іске қосыңыз`);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

function rawCsv(mode, exp) {
  const text = fs.readFileSync(path.join(ROOT, mode, exp, 'raw.csv'), 'utf8').trim().split('\n');
  const cols = text[0].split(',');
  return text.slice(1).map((line) => {
    const cells = [];
    let cur = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    return Object.fromEntries(cols.map((c, i) => [c, cells[i]]));
  });
}

const m = (mode, exp, group, metric) => {
  const s = load(mode, exp);
  const v = s.groups[group] && s.groups[group][metric];
  if (!v) throw new Error(`Көрсеткіш жоқ: ${mode}/${exp}/${group}/${metric}`);
  return v;
};

// Ондық бөлгіш – үтір (қазақ тіліндегі мәтін)
const kz = (x, digits) => x.toFixed(digits).replace('.', ',');
const pct = (v) => `${kz(v.mean * 100, 1)} ± ${kz(v.std * 100, 1)} %`;
const pctShort = (v) => `${kz(v.mean * 100, v.mean * 100 % 1 === 0 ? 0 : 1)} %`;
const num = (v, digits = 1) => `${kz(v.mean, digits)} ± ${kz(v.std, digits)}`;

module.exports = { load, rawCsv, m, kz, pct, pctShort, num };
