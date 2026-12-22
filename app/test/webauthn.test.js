const test = require('node:test');
const assert = require('node:assert');
const { makeApp, getCsrf, register, request } = require('./helpers');

const bogus = { id: 'AAAA', rawId: 'AAAA', type: 'public-key', response: { clientDataJSON: 'AAAA', authenticatorData: 'AAAA', signature: 'AAAA' }, clientExtensionResults: {} };

test('auth/verify алдында options болмаса → 400 challenge', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  const csrf = await getCsrf(a);
  const r = await a.post('/webauthn/auth/verify').set('x-csrf-token', csrf).send({ response: bogus });
  assert.strictEqual(r.status, 400);
  assert.match(r.body.error, /challenge/);
});

test('passkey options → жалған жауап 400 → challenge бір рет қана', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  const csrf = await getCsrf(a);
  const o = await a.post('/webauthn/auth/options').set('x-csrf-token', csrf).send({ mode: 'passkey' });
  assert.strictEqual(o.status, 200);
  assert.strictEqual(o.body.rpId, 'auth.sapar.test');
  assert.deepStrictEqual(o.body.allowCredentials, []);
  const v1 = await a.post('/webauthn/auth/verify').set('x-csrf-token', csrf).send({ response: bogus });
  assert.strictEqual(v1.status, 400);
  const v2 = await a.post('/webauthn/auth/verify').set('x-csrf-token', csrf).send({ response: bogus });
  assert.strictEqual(v2.status, 400);
  assert.match(v2.body.error, /challenge/);
});

test('register/options кірмеген пайдаланушыға → 401', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  const csrf = await getCsrf(a);
  const r = await a.post('/webauthn/register/options').set('x-csrf-token', csrf).send({});
  assert.strictEqual(r.status, 401);
});

test('register/options: rp.id және пайдаланушы аты', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  await register(a, 'emp001');
  const csrf = await getCsrf(a, '/home');
  const r = await a.post('/webauthn/register/options').set('x-csrf-token', csrf).send({});
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.rp.id, 'auth.sapar.test');
  assert.strictEqual(r.body.user.name, 'emp001');
  assert.strictEqual(r.body.authenticatorSelection.residentKey, 'preferred');
});

test('2fa режимі pending-сіз → 401', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  const csrf = await getCsrf(a);
  const r = await a.post('/webauthn/auth/options').set('x-csrf-token', csrf).send({ mode: '2fa' });
  assert.strictEqual(r.status, 401);
});

test('/vendor/swa.js браузер кітапханасы JavaScript ретінде беріледі', async () => {
  const { app } = makeApp();
  const r = await request(app).get('/vendor/swa.js');
  assert.strictEqual(r.status, 200);
  assert.match(r.headers['content-type'], /javascript/);
  assert.match(r.text, /SimpleWebAuthnBrowser/);
});
