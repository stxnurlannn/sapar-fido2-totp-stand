const test = require('node:test');
const assert = require('node:assert');
const { makeApp, getCsrf, register, login, logout, request } = require('./helpers');
const totp = require('../src/security/totp');

function addFakeKey(db, username, id = 'cred-1') {
  const u = db.prepare('SELECT id FROM users WHERE username=?').get(username);
  db.prepare('INSERT INTO credentials (id, user_id, public_key, counter, transports, name, created_at) VALUES (?,?,?,?,?,?,?)').run(id, u.id, Buffer.from([1]), 0, '[]', 'Ноутбук', Date.now());
}

test('Қауіпсіздік беті: кілттер, TOTP күйі, тек өз журналы', async () => {
  const { app, db } = makeApp();
  const a = request.agent(app);
  await register(a, 'emp001');
  const b = request.agent(app);
  await register(b, 'emp002');
  addFakeKey(db, 'emp001');
  const page = await a.get('/security');
  assert.strictEqual(page.status, 200);
  assert.match(page.text, /Ноутбук/);
  assert.match(page.text, /data-testid="totp-status"[^>]*>[^<]*өшірулі/);
  assert.doesNotMatch(page.text, /emp002/);
});

test('Жалғыз кілтті өшіру (TOTP жоқ) → тек құпиясөзбен кіру', async () => {
  const { app, db } = makeApp();
  const a = request.agent(app);
  await register(a, 'emp001');
  addFakeKey(db, 'emp001');
  const csrf = await getCsrf(a, '/security');
  const del = await a.post('/security/keys/cred-1/delete').type('form').send({ _csrf: csrf });
  assert.strictEqual(del.status, 302);
  await logout(a);
  const r = await login(a, 'emp001');
  assert.strictEqual(r.headers.location, '/home');
});

test('Басқа пайдаланушының кілтін өшіру → 404', async () => {
  const { app, db } = makeApp();
  const a = request.agent(app);
  await register(a, 'emp001');
  const b = request.agent(app);
  await register(b, 'emp002');
  addFakeKey(db, 'emp002', 'cred-b');
  const csrf = await getCsrf(a, '/security');
  const r = await a.post('/security/keys/cred-b/delete').type('form').send({ _csrf: csrf });
  assert.strictEqual(r.status, 404);
  assert.ok(db.prepare("SELECT 1 FROM credentials WHERE id='cred-b'").get());
});

test('Кілт атауын өзгерту', async () => {
  const { app, db } = makeApp();
  const a = request.agent(app);
  await register(a, 'emp001');
  addFakeKey(db, 'emp001');
  const csrf = await getCsrf(a, '/security');
  await a.post('/security/keys/cred-1/rename').type('form').send({ _csrf: csrf, name: 'YubiKey' });
  assert.strictEqual(db.prepare("SELECT name FROM credentials WHERE id='cred-1'").get().name, 'YubiKey');
});

test('Тест API: токен жоқ → 404, қате токен → 403', async () => {
  const off = makeApp();
  assert.strictEqual((await request(off.app).post('/__test/seed').send({ users: [] })).status, 404);
  const on = makeApp({ TEST_API_TOKEN: 'tkn' });
  assert.strictEqual((await request(on.app).post('/__test/seed').set('x-test-token', 'bad').send({ users: [] })).status, 403);
});

test('Тест API: seed TOTP құпиясын қайтарады, reset тазалайды, events', async () => {
  const { app, db } = makeApp({ TEST_API_TOKEN: 'tkn' });
  const r = await request(app).post('/__test/seed').set('x-test-token', 'tkn').send({ users: [{ username: 'emp010', password: 'Passw0rd!x', totp: true }, { username: 'emp011', password: 'Passw0rd!x', totp: false }] });
  assert.strictEqual(r.status, 200);
  const [u1, u2] = r.body.users;
  assert.strictEqual(u2.totpSecret, null);
  assert.match(totp.totpAt(u1.totpSecret, 1), /^\d{6}$/);
  const a = request.agent(app);
  assert.strictEqual((await login(a, 'emp010')).headers.location, '/login/2fa');
  const ev = await request(app).get('/__test/events?since=0').set('x-test-token', 'tkn');
  assert.ok(ev.body.events.length >= 1);
  await request(app).post('/__test/reset').set('x-test-token', 'tkn').send({});
  assert.strictEqual(db.prepare('SELECT COUNT(*) n FROM users').get().n, 0);
});

test('Тест API: limits/clear тек шектегіштерді тазалайды, деректерді қалдырады', async () => {
  const { app, db } = makeApp({ TEST_API_TOKEN: 'tkn', HARDENING: 'on' });
  await request(app).post('/__test/seed').set('x-test-token', 'tkn').send({ users: [{ username: 'emp020', password: 'Passw0rd!x' }] });
  app.locals.limiters.loginIp.hit('k');
  for (let i = 0; i < 25; i++) app.locals.limiters.loginIp.hit('k');
  assert.ok(app.locals.limiters.loginIp.isLocked('k'));
  const r = await request(app).post('/__test/limits/clear').set('x-test-token', 'tkn').send({});
  assert.strictEqual(r.status, 200);
  assert.ok(!app.locals.limiters.loginIp.isLocked('k'));
  assert.strictEqual(db.prepare('SELECT COUNT(*) n FROM users').get().n, 1);
  assert.strictEqual((await request(app).post('/__test/limits/clear').set('x-test-token', 'bad').send({})).status, 403);
});
