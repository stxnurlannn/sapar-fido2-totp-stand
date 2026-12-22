// ТЕК СТЕНДКЕ АРНАЛҒАН тест API: эксперименттерде оқу аккаунттарын жасау және журналды оқу.
// TEST_API_TOKEN орнатылмаса, бұл маршруттар мүлде қосылмайды (404).
const crypto = require('node:crypto');
const express = require('express');
const { hashPassword } = require('../security/password');
const totp = require('../security/totp');
const { encrypt } = require('../security/cryptobox');
const { normalizeUsername } = require('../users');

module.exports = function testApi({ db, config, limiters }) {
  const r = express.Router();
  r.use(express.json({ limit: '1mb' }));
  r.use((req, res, next) => {
    const a = Buffer.from(String(req.get('x-test-token') || ''));
    const b = Buffer.from(config.testApiToken);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(403).json({ ok: false });
    next();
  });

  r.post('/seed', async (req, res) => {
    const out = [];
    for (const u of req.body.users || []) {
      const username = normalizeUsername(u.username);
      const secret = u.totp ? totp.generateSecret() : null;
      db.prepare('INSERT INTO users (username, pw_hash, totp_enc, totp_enabled, created_at) VALUES (?, ?, ?, ?, ?)').run(
        username,
        await hashPassword(String(u.password)),
        secret ? encrypt(secret, config.totpEncKey) : null,
        secret ? 1 : 0,
        Date.now()
      );
      out.push({ username, totpSecret: secret });
    }
    res.json({ ok: true, users: out });
  });

  r.post('/reset', (req, res) => {
    db.exec('DELETE FROM recovery_codes; DELETE FROM credentials; DELETE FROM auth_events; DELETE FROM users;');
    for (const l of Object.values(limiters)) l.clear();
    res.json({ ok: true });
  });

  // Заңды пайдаланушыны модельдейтін эксперименттер (E3, E6) үшін: деректерді қалдырып, тек шектегіштерді тазалау
  r.post('/limits/clear', (req, res) => {
    for (const l of Object.values(limiters)) l.clear();
    res.json({ ok: true });
  });

  r.get('/events', (req, res) => {
    const since = Number(req.query.since || 0);
    res.json({ ok: true, events: db.prepare('SELECT * FROM auth_events WHERE ts >= ? ORDER BY id').all(since) });
  });

  r.get('/config', (req, res) => res.json({ hardening: config.hardening, rpID: config.rpID, origin: config.origin }));

  return r;
};
