const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { loadConfig } = require('../src/config');

test('openDb 4 кестені жасайды', () => {
  const db = openDb(':memory:');
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r => r.name);
  for (const t of ['auth_events', 'credentials', 'recovery_codes', 'users']) assert.ok(names.includes(t), t);
});

test('openDb қайта шақырғанда қате бермейді', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'db-')), 'a.db');
  openDb(f).close();
  assert.doesNotThrow(() => openDb(f).close());
});

test('loadConfig HARDENING=off және кілт ұзындығы', () => {
  const c = loadConfig({ HARDENING: 'off', TOTP_ENC_KEY: '00'.repeat(32), SESSION_SECRET: 'x' });
  assert.strictEqual(c.hardening, false);
  assert.strictEqual(c.totpEncKey.length, 32);
  assert.strictEqual(c.rpID, 'auth.sapar.test');
  assert.strictEqual(c.origin, 'https://auth.sapar.test');
  assert.strictEqual(loadConfig({ TOTP_ENC_KEY: '00'.repeat(32), SESSION_SECRET: 'x' }).hardening, true);
});

test('loadConfig TOTP_ENC_KEY жоқ болса қате', () => {
  assert.throws(() => loadConfig({ SESSION_SECRET: 'x' }));
});
