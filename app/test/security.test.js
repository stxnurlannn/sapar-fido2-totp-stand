const test = require('node:test');
const assert = require('node:assert');
const { hashPassword, verifyPassword } = require('../src/security/password');
const totp = require('../src/security/totp');
const { encrypt, decrypt } = require('../src/security/cryptobox');
const { generateRecoveryCodes, hashCode } = require('../src/security/recovery');
const { createLimiter } = require('../src/security/ratelimit');
const { createChallengeStore } = require('../src/security/challenges');

// RFC 6238 B қосымшасы: ASCII "12345678901234567890" құпиясы (SHA-1)
const RFC_SECRET = totp.base32Encode(Buffer.from('12345678901234567890'));

test('TOTP: RFC 6238 тест векторлары', () => {
  const cases = [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [2000000000, '279037']];
  for (const [t, code] of cases) assert.strictEqual(totp.totpAt(RFC_SECRET, Math.floor(t / 30)), code, `T=${t}`);
});

test('TOTP: ±1 қадам терезесі', () => {
  const s = totp.generateSecret();
  const now = 1_700_000_000_000;
  const step = totp.currentStep(now);
  assert.ok(totp.verifyTotp(s, totp.totpAt(s, step - 1), { nowMs: now }).ok);
  assert.ok(totp.verifyTotp(s, totp.totpAt(s, step + 1), { nowMs: now }).ok);
  assert.strictEqual(totp.verifyTotp(s, totp.totpAt(s, step + 2), { nowMs: now }).ok, false);
});

test('TOTP: replay және формат', () => {
  const s = totp.generateSecret();
  const now = 1_700_000_000_000;
  const step = totp.currentStep(now);
  const code = totp.totpAt(s, step);
  const r1 = totp.verifyTotp(s, code, { nowMs: now, lastStep: step, preventReplay: true });
  assert.deepStrictEqual([r1.ok, r1.reason], [false, 'replay']);
  assert.ok(totp.verifyTotp(s, code, { nowMs: now, lastStep: step, preventReplay: false }).ok);
  assert.strictEqual(totp.verifyTotp(s, '12a456', { nowMs: now }).reason, 'format');
  assert.strictEqual(totp.generateSecret().length, 32);
  assert.match(totp.otpauthUri(s, 'emp001'), /^otpauth:\/\/totp\/.*secret=.*issuer=Sapar%20Logistika/);
});

test('Құпиясөз: scrypt', async () => {
  const h = await hashPassword('Passw0rd!x');
  assert.match(h, /^scrypt\$/);
  assert.strictEqual(await verifyPassword('Passw0rd!x', h), true);
  assert.strictEqual(await verifyPassword('wrong-pass', h), false);
});

test('Cryptobox: AES-256-GCM', () => {
  const key = Buffer.alloc(32, 7);
  const enc = encrypt('SECRET123', key);
  assert.strictEqual(decrypt(enc, key), 'SECRET123');
  const parts = enc.split('.');
  parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
  assert.throws(() => decrypt(parts.join('.'), key));
});

test('Қалпына келтіру кодтары', () => {
  const codes = generateRecoveryCodes();
  assert.strictEqual(codes.length, 10);
  assert.strictEqual(new Set(codes).size, 10);
  for (const c of codes) assert.match(c, /^[a-z2-7]{4}-[a-z2-7]{4}$/);
  assert.strictEqual(hashCode('ABCD-EFGH '), hashCode('abcd-efgh'));
});

test('Limiter: 5 әрекеттен кейін бұғаттау', () => {
  const l = createLimiter({ max: 5, windowMs: 60_000, lockMs: 1000 });
  for (let i = 0; i < 4; i++) l.hit('k', 0);
  assert.strictEqual(l.isLocked('k', 0), false);
  l.hit('k', 0);
  assert.strictEqual(l.isLocked('k', 10), true);
  assert.strictEqual(l.isLocked('k', 1011), false);
});

test('Challenge: бір рет және TTL', () => {
  const c = createChallengeStore({ ttlMs: 1000 });
  c.put('s', 'abc', 0);
  assert.strictEqual(c.take('s', 10), 'abc');
  assert.strictEqual(c.take('s', 10), null);
  c.put('s', 'xyz', 0);
  assert.strictEqual(c.take('s', 1001), null);
});
