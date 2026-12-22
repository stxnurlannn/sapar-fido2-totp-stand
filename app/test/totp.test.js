const test = require('node:test');
const assert = require('node:assert');
const { makeApp, getCsrf, csrfFrom, sidOf, register, login, logout, request } = require('./helpers');
const totp = require('../src/security/totp');

async function enrollTotp(agent) {
  const page = await agent.get('/security/totp/setup');
  assert.strictEqual(page.status, 200);
  const secret = /data-testid="totp-secret">([A-Z2-7]+)</.exec(page.text)[1];
  assert.match(page.text, /<img[^>]+src="data:image\/png;base64,/);
  const code = totp.totpAt(secret, totp.currentStep());
  const res = await agent.post('/security/totp/confirm').type('form').send({ code, _csrf: csrfFrom(page.text) });
  assert.strictEqual(res.status, 200);
  const codes = [...res.text.matchAll(/<li>([a-z2-7]{4}-[a-z2-7]{4})<\/li>/g)].map((m) => m[1]);
  return { secret, codes, usedStep: totp.currentStep() };
}

async function submitTotp(agent, code) {
  const _csrf = await getCsrf(agent, '/login/2fa');
  return agent.post('/login/totp').type('form').send({ code, _csrf });
}

// Келесі TOTP қадамының басталуын күтеміз (replay тексерулері бір қадамға тәуелді болмауы үшін)
function freshCodeFor(secret, usedStep) {
  return totp.totpAt(secret, Math.max(totp.currentStep(), usedStep + 1));
}

function wrongCode(secret) {
  const s = totp.currentStep();
  const valid = new Set([-1, 0, 1].map((d) => totp.totpAt(secret, s + d)));
  for (let i = 0; ; i++) {
    const c = String(i).padStart(6, '0');
    if (!valid.has(c)) return c;
  }
}

async function userWithTotp(env) {
  const ctx = makeApp(env);
  const a = request.agent(ctx.app);
  await register(a, 'emp001');
  const enrolled = await enrollTotp(a);
  await logout(a);
  return { ...ctx, a, ...enrolled };
}

test('TOTP қосу: құпия шифрланып сақталады, 10 қалпына келтіру коды', async () => {
  const { db, secret, codes } = await userWithTotp();
  const u = db.prepare('SELECT * FROM users WHERE username=?').get('emp001');
  assert.strictEqual(u.totp_enabled, 1);
  assert.ok(!u.totp_enc.includes(secret));
  assert.strictEqual(codes.length, 10);
  assert.strictEqual(db.prepare('SELECT COUNT(*) n FROM recovery_codes WHERE user_id=?').get(u.id).n, 10);
});

test('2FA қадамы: құпиясөзден кейін /login/2fa, дұрыс код → /home, sid ауысады', async () => {
  const { a, secret, usedStep } = await userWithTotp();
  const r1 = await login(a, 'emp001');
  assert.strictEqual(r1.headers.location, '/login/2fa');
  const sidPending = sidOf(r1);
  const blocked = await a.get('/home');
  assert.strictEqual(blocked.headers.location, '/login');
  const r2 = await submitTotp(a, freshCodeFor(secret, usedStep));
  assert.strictEqual(r2.status, 302);
  assert.strictEqual(r2.headers.location, '/home');
  assert.notStrictEqual(sidOf(r2), sidPending);
  assert.strictEqual((await a.get('/home')).status, 200);
});

test('Replay: HARDENING=on → бір кодты қайта қолдану 401', async () => {
  const { a, secret, usedStep } = await userWithTotp({ HARDENING: 'on' });
  const code = freshCodeFor(secret, usedStep);
  await login(a, 'emp001');
  assert.strictEqual((await submitTotp(a, code)).status, 302);
  await logout(a);
  await login(a, 'emp001');
  const r = await submitTotp(a, code);
  assert.strictEqual(r.status, 401);
  assert.match(r.text, /қолданылған/);
});

test('Replay: HARDENING=off → бір кодты қайта қолдану қабылданады (базалық нұсқа)', async () => {
  const { a, secret, usedStep } = await userWithTotp({ HARDENING: 'off' });
  const code = freshCodeFor(secret, usedStep);
  await login(a, 'emp001');
  assert.strictEqual((await submitTotp(a, code)).status, 302);
  await logout(a);
  await login(a, 'emp001');
  assert.strictEqual((await submitTotp(a, code)).status, 302);
});

test('Екі рет жіберу: екінші сессия 401, біріншісі жұмыс істей береді', async () => {
  const { app, a, secret, usedStep } = await userWithTotp({ HARDENING: 'on' });
  const b = request.agent(app);
  await login(a, 'emp001');
  await login(b, 'emp001');
  const code = freshCodeFor(secret, usedStep);
  assert.strictEqual((await submitTotp(a, code)).status, 302);
  assert.strictEqual((await submitTotp(b, code)).status, 401);
  assert.strictEqual((await a.get('/home')).status, 200);
});

test('Lockout: 5 қате кодтан кейін дұрыс код та 423', async () => {
  const { a, secret, usedStep } = await userWithTotp({ HARDENING: 'on' });
  await login(a, 'emp001');
  for (let i = 0; i < 5; i++) assert.strictEqual((await submitTotp(a, wrongCode(secret))).status, 401);
  const r = await submitTotp(a, freshCodeFor(secret, usedStep));
  assert.strictEqual(r.status, 423);
  assert.match(r.text, /уақытша бұғатталды/);
});

test('Lockout: HARDENING=off → 5 қатеден кейін де дұрыс код өтеді', async () => {
  const { a, secret, usedStep } = await userWithTotp({ HARDENING: 'off' });
  await login(a, 'emp001');
  for (let i = 0; i < 5; i++) await submitTotp(a, wrongCode(secret));
  assert.strictEqual((await submitTotp(a, freshCodeFor(secret, usedStep))).status, 302);
});

test('Қалпына келтіру коды бір рет жұмыс істейді, қалғаны 9', async () => {
  const { a, db, codes } = await userWithTotp();
  await login(a, 'emp001');
  let _csrf = await getCsrf(a, '/login/2fa');
  const r1 = await a.post('/login/recovery').type('form').send({ code: codes[0].toUpperCase(), _csrf });
  assert.strictEqual(r1.headers.location, '/home');
  await logout(a);
  await login(a, 'emp001');
  _csrf = await getCsrf(a, '/login/2fa');
  const r2 = await a.post('/login/recovery').type('form').send({ code: codes[0], _csrf });
  assert.strictEqual(r2.status, 401);
  const u = db.prepare('SELECT id FROM users WHERE username=?').get('emp001');
  assert.strictEqual(db.prepare('SELECT COUNT(*) n FROM recovery_codes WHERE user_id=? AND used_at IS NULL').get(u.id).n, 9);
});

test('TOTP өшіру құпиясөзбен', async () => {
  const { a, db, secret, usedStep } = await userWithTotp();
  await login(a, 'emp001');
  await submitTotp(a, freshCodeFor(secret, usedStep));
  const _csrf = await getCsrf(a, '/home');
  const bad = await a.post('/security/totp/disable').type('form').send({ password: 'nope-nope-1', _csrf });
  assert.strictEqual(bad.status, 401);
  const ok = await a.post('/security/totp/disable').type('form').send({ password: 'Passw0rd!x', _csrf });
  assert.strictEqual(ok.status, 302);
  assert.strictEqual(db.prepare('SELECT totp_enabled FROM users').get().totp_enabled, 0);
});
