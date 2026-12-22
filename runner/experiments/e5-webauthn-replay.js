// E5. Ұсталған WebAuthn жауабын (assertion) қайта жіберу. ATT&CK: T1550 (Use Alternate Authentication Material)
// Шабуылдаушы құпиясөзді біледі және заңды кірудің /webauthn/auth/verify денесін толық ұстап алған.
const { newVictim, closeBrowser, flows, randUser } = require('../lib/browser');
const { REAL, jar, request, csrfOf, passwordStep } = require('../lib/http');
const { SERIES, hardeningMode, save, reset, clearLimits, groupSummary } = require('./common');

const N = Number(process.env.N || 10);
const PW = 'Passw0rd!stand';

async function main() {
  const mode = await hardeningMode();
  const rows = [];
  const per = { replay_new_challenge: { accepted_rate: [] }, replay_no_options: { accepted_rate: [] } };
  for (let s = 1; s <= SERIES; s++) {
    await reset();
    let accA = 0, accB = 0;
    for (let t = 1; t <= N; t++) {
      await clearLimits();
      const v = await newVictim();
      const username = randUser('e5');
      await flows.register(v.page, REAL, username, PW);
      await flows.enrollKey(v.page, REAL);
      await flows.logout(v.page);
      let captured = null;
      await v.page.route('**/webauthn/auth/verify', async (route) => {
        captured = route.request().postData();
        await route.continue();
      });
      const legit = await flows.login(v.page, REAL, username, PW, 'webauthn');
      await v.close();
      if (!legit.ok || !captured) throw new Error(`заңды кіру өтпеді: ${legit.error}`);
      const body = JSON.parse(captured);

      // A: жаңа challenge алып, ескі жауапты жіберу
      const a = jar();
      await passwordStep(a, REAL, username, PW);
      const csrfA = csrfOf((await request(a, 'GET', `${REAL}/login/2fa`)).text);
      await request(a, 'POST', `${REAL}/webauthn/auth/options`, { json: { mode: '2fa' }, headers: { 'x-csrf-token': csrfA } });
      const ra = await request(a, 'POST', `${REAL}/webauthn/auth/verify`, { json: body, headers: { 'x-csrf-token': csrfA } });
      // B: options сұрамай, бірден ескі жауапты жіберу
      const b = jar();
      await passwordStep(b, REAL, username, PW);
      const csrfB = csrfOf((await request(b, 'GET', `${REAL}/login/2fa`)).text);
      const rb = await request(b, 'POST', `${REAL}/webauthn/auth/verify`, { json: body, headers: { 'x-csrf-token': csrfB } });

      const okA = ra.status === 200 && ra.data && ra.data.ok === true;
      const okB = rb.status === 200 && rb.data && rb.data.ok === true;
      accA += okA ? 1 : 0;
      accB += okB ? 1 : 0;
      rows.push({ series: s, trial: t, replay_new_challenge_accepted: okA, error_a: (ra.data && ra.data.error) || ra.status, replay_no_options_accepted: okB, error_b: (rb.data && rb.data.error) || rb.status });
    }
    per.replay_new_challenge.accepted_rate.push(accA / N);
    per.replay_no_options.accepted_rate.push(accB / N);
    console.log(`s${s}: replay accepted A=${accA}/${N} B=${accB}/${N}`);
  }
  await closeBrowser();
  await save(mode, 'e5-webauthn-replay', rows, { n_per_series: N, groups: groupSummary(per) });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
