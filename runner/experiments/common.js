// Эксперименттерге ортақ: параметрлер, нәтиже қалтасы, серияларды жүргізу.
const path = require('node:path');
const { testApi } = require('../lib/http');
const { writeCsv, writeJson } = require('../lib/stats');

const SERIES = Number(process.env.SERIES || 3);
const RESULTS = process.env.RESULTS_DIR || '/results';

async function hardeningMode() {
  const c = await testApi('GET', '/config');
  return c.hardening ? 'on' : 'off';
}

function outDir(mode, name) {
  return path.join(RESULTS, mode, name);
}

async function save(mode, name, rows, summary) {
  const dir = outDir(mode, name);
  writeCsv(path.join(dir, 'raw.csv'), rows);
  writeJson(path.join(dir, 'summary.json'), { experiment: name, hardening: mode, seed: Number(process.env.SEED || 42), generatedAt: new Date().toISOString(), ...summary });
  console.log(`[${name}] hardening=${mode} → ${dir}`);
  console.log(JSON.stringify(summary, null, 2));
}

const reset = () => testApi('POST', '/reset', {});
// Заңды пайдаланушы сценарийлерінде (E3, E6) IP шектеуі өлшенетін шаманы бұрмаламауы үшін:
// бір IP-ден жүздеген заңды кіру шынайы емес; шектеудің әсері E4-те өлшенеді.
const clearLimits = () => testApi('POST', '/limits/clear', {});

// Бірнеше топ үшін әр серияның көрсеткіштерін жинап, орташа ± std есептеу
function groupSummary(perSeries) {
  const { summarize } = require('../lib/stats');
  const out = {};
  for (const [group, metrics] of Object.entries(perSeries)) {
    out[group] = {};
    for (const [metric, values] of Object.entries(metrics)) out[group][metric] = summarize(values);
  }
  return out;
}

module.exports = { SERIES, hardeningMode, save, reset, clearLimits, groupSummary };
