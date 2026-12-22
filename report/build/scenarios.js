// docs/test-scenarios.md жасау: ТЖ-ның В қосымшасымен бірдей деректер (results/)
const fs = require('node:fs');
const path = require('node:path');
const { scenarioRows, SCEN_HEAD } = require('./back');
const { load } = require('./results');

const rows = scenarioRows();
const md = [
  '# Тестілеу сценарийлері және нәтижелері',
  '',
  'Кесте `results/on/*/summary.json` деректерінен `report/build/scenarios.js` арқылы жасалды (HARDENING=on, әр сценарий 3 сериямен; мән – орташа ± std).',
  'Базалық нұсқамен (HARDENING=off) салыстыру – `results/summary.md` және ТЖ-ның 4.3-бөлімінде.',
  '',
  `| ${SCEN_HEAD.join(' | ')} |`,
  `|${SCEN_HEAD.map(() => '---').join('|')}|`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
  '',
  '## Қайталау',
  '',
  '```bash',
  'bash scripts/run-experiments.sh',
  'node report/build/scenarios.js',
  '```',
  '',
  `Эксперимент параметрлері: E1 – ${load('on', 'e1-phishing').n_per_series} құрбан × 4 әдіс; E3 – ${load('on', 'e3-totp-replay').n_per_series}; E5 – ${load('on', 'e5-webauthn-replay').n_per_series}; E6 – ${load('on', 'e6-ux').n_per_series} кіру × 4 әдіс; SEED=42.`,
  '',
];
const out = path.resolve(__dirname, '../../docs/test-scenarios.md');
fs.writeFileSync(out, md.join('\n'));
console.log('жазылды:', out);
