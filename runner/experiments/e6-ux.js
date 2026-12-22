// E6. Заңды кіру: пайдаланушы тәжірибесі және өнімділік; TOTP сағат ауытқуына төзімділігі.
const { newVictim, closeBrowser, flows, randUser } = require('../lib/browser');
const { REAL, jar, request, csrfOf, passwordStep, testApi } = require('../lib/http');
const totp = require('../lib/totp');
const { mean } = require('../lib/stats');
const { SERIES, hardeningMode, save, reset, clearLimits, groupSummary } = require('./common');

const N = Number(process.env.N || 30);
const N_SKEW = Number(process.env.N_SKEW || 10);
const PW = 'Passw0rd!stand';
// Пайдаланушы әрекеттерінің саны (басу/енгізу): аты, құпиясөз, «Кіру», [код енгізу, «Растау»] / [«Кілтпен растау»] / [passkey батырмасы]
const ACTIONS = { password: 3, totp: 5, webauthn: 4, passkey: 1 };
const SKEWS = [-90, -60, -30, 0, 30, 60, 90];

async function serverMs(username, method, since) {
  const { events } = await testApi('GET', `/events?since=${since}`);
  const ev = events.filter((e) => e.username === username && e.event === 'login' && e.method === method && e.ok === 1).pop();
  const step1 = events.filter((e) => e.username === username && e.event === 'login_step1').pop();
  return (ev ? ev.duration_ms : 0) + (step1 ? step1.duration_ms : 0);
}

async function uxSeries(s, rows, per) {
  for (const method of ['password', 'totp', 'webauthn', 'passkey']) {
    const times = [];
    const srv = [];
    let ok = 0;
    const v = await newVictim();
    let username = randUser('e6');
    if (method === 'webauthn' || method === 'passkey') {
      await flows.register(v.page, REAL, username, PW);
      await flows.enrollKey(v.page, REAL);
      await flows.logout(v.page);
    }
    for (let t = 1; t <= N; t++) {
      await clearLimits();
      let secret = null;
      if (method === 'password' || method === 'totp') {
        username = randUser('e6');
        secret = (await testApi('POST', '/seed', { users: [{ username, password: PW, totp: method === 'totp' }] })).users[0].totpSecret;
      }
      const since = Date.now();
      const r = await flows.login(v.page, REAL, username, PW, method, { secret });
      if (r.ok) {
        ok++;
        times.push(r.ms);
        srv.push(await serverMs(username, method, since));
        await flows.logout(v.page);
      }
      rows.push({ part: 'ux', series: s, trial: t, method, ok: r.ok, ms: Math.round(r.ms), server_ms: srv[srv.length - 1] ?? '', actions: ACTIONS[method], detail: r.error || '' });
    }
    await v.close();
    per[method] = per[method] || { login_ms: [], server_ms: [], success_rate: [], user_actions: [] };
    per[method].login_ms.push(mean(times));
    per[method].server_ms.push(mean(srv));
    per[method].success_rate.push(ok / N);
    per[method].user_actions.push(ACTIONS[method]);
    console.log(`s${s} ux ${method}: ok ${ok}/${N}, ${Math.round(mean(times))} ms`);
  }
}

async function skewSeries(s, rows, per) {
  for (const off of SKEWS) {
    let acc = 0;
    for (let t = 1; t <= N_SKEW; t++) {
      await clearLimits();
      const username = `e6skew${s}_${off}_${t}`.replace('-', 'm');
      const { users } = await testApi('POST', '/seed', { users: [{ username, password: PW, totp: true }] });
      await totp.waitStepStart(3000);
      // Телефон сағаты off секундқа ауытқыған
      const code = totp.totpAt(users[0].totpSecret, totp.currentStep(Date.now() + off * 1000));
      const j = jar();
      await passwordStep(j, REAL, username, PW);
      const page = await request(j, 'GET', `${REAL}/login/2fa`);
      const r = await request(j, 'POST', `${REAL}/login/totp`, { form: { code, _csrf: csrfOf(page.text) } });
      const ok = r.status === 302 && r.location === '/home';
      acc += ok ? 1 : 0;
      rows.push({ part: 'skew', series: s, trial: t, method: `skew_${off}s`, ok, ms: '', server_ms: '', actions: '', detail: r.status });
    }
    const key = `totp_skew_${off > 0 ? '+' : ''}${off}s`;
    per[key] = per[key] || { accepted_rate: [] };
    per[key].accepted_rate.push(acc / N_SKEW);
    console.log(`s${s} skew ${off}s: accepted ${acc}/${N_SKEW}`);
  }
}

async function main() {
  const mode = await hardeningMode();
  const rows = [];
  const per = {};
  for (let s = 1; s <= SERIES; s++) {
    await reset();
    await uxSeries(s, rows, per);
    await skewSeries(s, rows, per);
  }
  await closeBrowser();
  await save(mode, 'e6-ux', rows, { n_per_series: N, n_skew: N_SKEW, groups: groupSummary(per) });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
