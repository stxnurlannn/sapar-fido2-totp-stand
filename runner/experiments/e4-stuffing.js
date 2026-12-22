// E4. Credential stuffing: синтетикалық «ағып кеткен» логин/құпиясөз тізімімен жаппай кіру.
// ATT&CK: T1110.004 (Credential Stuffing). 20 аккаунт – тек құпиясөз, 30 аккаунт – құпиясөз + TOTP.
const { REAL, jar, passwordStep, testApi } = require('../lib/http');
const { mulberry32, SEED } = require('../lib/prng');
const { SERIES, hardeningMode, save, reset, groupSummary } = require('./common');

const N_PW = 20;
const N_MFA = 30;
const ALNUM = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function leakList(rand) {
  const pw = () => Array.from({ length: 12 }, () => ALNUM[Math.floor(rand() * ALNUM.length)]).join('');
  const users = [];
  for (let i = 0; i < N_PW + N_MFA; i++) users.push({ username: `leak${String(i).padStart(3, '0')}`, password: pw(), totp: i >= N_PW });
  // Шабуылдаушы тізімді кездейсоқ ретпен тексереді
  for (let i = users.length - 1; i > 0; i--) {
    const k = Math.floor(rand() * (i + 1));
    [users[i], users[k]] = [users[k], users[i]];
  }
  return users;
}

async function main() {
  const mode = await hardeningMode();
  const rand = mulberry32(SEED);
  const rows = [];
  const per = {
    password_only: { compromised_rate: [] },
    mfa_totp: { compromised_rate: [], stopped_at_2fa_rate: [] },
    all: { rate_limited_rate: [] },
  };
  for (let s = 1; s <= SERIES; s++) {
    await reset();
    const list = leakList(rand);
    await testApi('POST', '/seed', { users: list });
    let pwComp = 0, mfaComp = 0, mfaStopped = 0, limited = 0;
    for (const u of list) {
      const r = await passwordStep(jar(), REAL, u.username, u.password);
      const outcome = r.status === 429 ? 'rate_limited' : r.location === '/home' ? 'compromised' : r.location === '/login/2fa' ? 'stopped_at_2fa' : `status_${r.status}`;
      if (outcome === 'rate_limited') limited++;
      if (u.totp) {
        if (outcome === 'compromised') mfaComp++;
        if (outcome === 'stopped_at_2fa') mfaStopped++;
      } else if (outcome === 'compromised') pwComp++;
      rows.push({ series: s, username: u.username, account_type: u.totp ? 'mfa_totp' : 'password_only', outcome });
    }
    per.password_only.compromised_rate.push(pwComp / N_PW);
    per.mfa_totp.compromised_rate.push(mfaComp / N_MFA);
    per.mfa_totp.stopped_at_2fa_rate.push(mfaStopped / N_MFA);
    per.all.rate_limited_rate.push(limited / list.length);
    console.log(`s${s}: pw compromised ${pwComp}/${N_PW}, mfa compromised ${mfaComp}/${N_MFA}, rate-limited ${limited}`);
  }
  await save(mode, 'e4-stuffing', rows, { accounts: { password_only: N_PW, mfa_totp: N_MFA }, groups: groupSummary(per) });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
