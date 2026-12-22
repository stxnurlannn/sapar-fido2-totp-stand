const test = require('node:test');
const assert = require('node:assert');
const { makeApp, getCsrf, sidOf, register, login, logout, request } = require('./helpers');

test('тіркелу: аты қалыпқа келтіріледі, қайталау 409', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  const r1 = await register(a, ' Emp001 ');
  assert.strictEqual(r1.status, 302);
  const b = request.agent(app);
  const r2 = await register(b, 'emp001');
  assert.strictEqual(r2.status, 409);
  assert.match(r2.text, /бұрыннан бар/);
});

test('тіркелу: қысқа құпиясөз 400', async () => {
  const { app } = makeApp();
  const r = await register(request.agent(app), 'emp002', 'short');
  assert.strictEqual(r.status, 400);
});

test('кіру: қате құпиясөз 401, дұрыс → /home, sid ауысады, журнал', async () => {
  const { app, db } = makeApp();
  const a = request.agent(app);
  await register(a, 'emp001');
  await logout(a);

  const bad = await login(a, 'emp001', 'wrong-password');
  assert.strictEqual(bad.status, 401);
  assert.match(bad.text, /Логин немесе құпиясөз қате/);

  const pre = await a.get('/login');
  const sidBefore = sidOf(pre) || sidOf(bad);
  const ok = await login(a, 'emp001');
  assert.strictEqual(ok.status, 302);
  assert.strictEqual(ok.headers.location, '/home');
  const sidAfter = sidOf(ok);
  assert.ok(sidAfter);
  assert.notStrictEqual(sidAfter, sidBefore);

  const home = await a.get('/home');
  assert.strictEqual(home.status, 200);
  assert.match(home.text, /emp001/);

  const rows = db.prepare("SELECT ok FROM auth_events WHERE event='login' AND method='password'").all();
  assert.ok(rows.some((r) => r.ok === 0));
  assert.ok(rows.some((r) => r.ok === 1));
});

test('CSRF токенсіз POST → 403', async () => {
  const { app } = makeApp();
  const a = request.agent(app);
  await a.get('/login');
  const r = await a.post('/login').type('form').send({ username: 'x', password: 'y' });
  assert.strictEqual(r.status, 403);
});

test('/home кірмей → /login', async () => {
  const { app } = makeApp();
  const r = await request(app).get('/home');
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.headers.location, '/login');
});

test('IP бойынша шектеу: HARDENING=on → 21-ші сұрау 429', async () => {
  const { app } = makeApp({ HARDENING: 'on' });
  const a = request.agent(app);
  const _csrf = await getCsrf(a);
  let last;
  for (let i = 0; i < 21; i++) {
    last = await a.post('/login').set('X-Forwarded-For', '10.9.9.9').type('form').send({ username: 'nobody', password: 'x', _csrf });
  }
  assert.strictEqual(last.status, 429);
});

test('IP бойынша шектеу: HARDENING=off → шектеу жоқ', async () => {
  const { app } = makeApp({ HARDENING: 'off' });
  const a = request.agent(app);
  const _csrf = await getCsrf(a);
  for (let i = 0; i < 21; i++) {
    const r = await a.post('/login').set('X-Forwarded-For', '10.9.9.9').type('form').send({ username: 'nobody', password: 'x', _csrf });
    assert.strictEqual(r.status, 401);
  }
});
