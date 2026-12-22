// Түтін тесті: нақты домендегі төрт кіру әдісі де жұмыс істей ме?
const { newVictim, closeBrowser, flows, randUser } = require('./lib/browser');
const { REAL } = require('./lib/http');

const PW = 'Passw0rd!stand';

async function main() {
  let failed = 0;
  for (const method of ['password', 'totp', 'webauthn', 'passkey']) {
    const v = await newVictim();
    const user = randUser('smoke');
    try {
      await flows.register(v.page, REAL, user, PW);
      let opts = {};
      if (method === 'totp') {
        const e = await flows.enrollTotp(v.page, REAL);
        opts = { secret: e.secret, lastStep: e.step };
      }
      if (method === 'webauthn' || method === 'passkey') await flows.enrollKey(v.page, REAL);
      await flows.logout(v.page);
      const r = await flows.login(v.page, REAL, user, PW, method, opts);
      console.log(`smoke ${method} ${r.ok ? 'ok' : 'FAIL'} ${Math.round(r.ms)}ms ${r.error || ''}`);
      if (!r.ok) failed++;
    } catch (e) {
      failed++;
      console.log(`smoke ${method} FAIL ${e.message.split('\n')[0]}`);
    } finally {
      await v.close();
    }
  }
  await closeBrowser();
  process.exit(failed ? 1 : 0);
}

main();
