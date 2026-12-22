// E3. Ұсталған TOTP кодын қайта қолдану (бір қадам ішінде). ATT&CK: T1111 (MFA Interception)
const { REAL, jar, request, csrfOf, passwordStep, testApi } = require('../lib/http');
const totp = require('../lib/totp');
const { SERIES, hardeningMode, save, reset, clearLimits, groupSummary } = require('./common');

const N = Number(process.env.N || 30);
const PW = 'Passw0rd!stand';

async function submitCode(j, code) {
  const page = await request(j, 'GET', `${REAL}/login/2fa`);
  return request(j, 'POST', `${REAL}/login/totp`, { form: { code, _csrf: csrfOf(page.text) } });
}

async function main() {
  const mode = await hardeningMode();
  const rows = [];
  const per = { replay: { accepted_rate: [] } };
  for (let s = 1; s <= SERIES; s++) {
    await reset();
    let accepted = 0;
    for (let t = 1; t <= N; t++) {
      await clearLimits();
      const username = `e3s${s}t${t}`;
      const { users } = await testApi('POST', '/seed', { users: [{ username, password: PW, totp: true }] });
      await totp.waitStepStart(5000);
      const code = totp.totpAt(users[0].totpSecret, totp.currentStep());
      // Заңды пайдаланушы кіреді (код «ұсталды» деп есептейміз)
      const victim = jar();
      await passwordStep(victim, REAL, username, PW);
      const first = await submitCode(victim, code);
      if (first.location !== '/home') throw new Error(`заңды кіру өтпеді: ${first.status}`);
      // Шабуылдаушы құпиясөз бен сол кодты қайта жібереді
      const attacker = jar();
      await passwordStep(attacker, REAL, username, PW);
      const second = await submitCode(attacker, code);
      const ok = second.status === 302 && second.location === '/home';
      accepted += ok ? 1 : 0;
      rows.push({ series: s, trial: t, replay_accepted: ok, status: second.status });
    }
    per.replay.accepted_rate.push(accepted / N);
    console.log(`s${s}: replay accepted ${accepted}/${N}`);
  }
  await save(mode, 'e3-totp-replay', rows, { n_per_series: N, groups: groupSummary(per) });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
