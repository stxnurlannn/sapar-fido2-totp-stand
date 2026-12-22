// FIDO2/WebAuthn: кілт тіркеу, екінші фактор ретінде кіру, құпиясөзсіз (passkey) кіру.
// Фишингке төзімділіктің негізі: браузер қол қойылатын clientDataJSON ішіне нақты origin-ді жазады,
// ал сервер оны config.origin және RP ID-мен салыстырады. Жалған доменде қол қою жарамсыз болады.
const express = require('express');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const { logEvent } = require('../security/audit');
const { findById, credentialsOf } = require('../users');
const { requireLogin, completeLogin, elapsed, PENDING_TTL_MS } = require('../middleware');
const twofa = require('../twofa');

function parseTransports(t) {
  try {
    return t ? JSON.parse(t) : undefined;
  } catch {
    return undefined;
  }
}

module.exports = function webauthnRoutes({ db, config, challenges }) {
  const r = express.Router();
  const fail = (res, status, error) => res.status(status).json({ ok: false, error });

  // ---- Тіркеу ----
  r.post('/webauthn/register/options', requireLogin, async (req, res) => {
    const user = findById(db, req.session.userId);
    const options = await generateRegistrationOptions({
      rpName: config.rpName,
      rpID: config.rpID,
      userName: user.username,
      userID: new TextEncoder().encode(`u${user.id}`),
      attestationType: 'none',
      // Бір кілтті екі рет тіркеуге жол бермейміз
      excludeCredentials: credentialsOf(db, user.id).map((c) => ({ id: c.id, transports: parseTransports(c.transports) })),
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' },
    });
    challenges.put(`reg:${req.sessionID}`, { challenge: options.challenge, userId: user.id });
    res.json(options);
  });

  r.post('/webauthn/register/verify', requireLogin, async (req, res) => {
    const pending = challenges.take(`reg:${req.sessionID}`);
    if (!pending || pending.userId !== req.session.userId) return fail(res, 400, 'challenge жоқ немесе ескірген');
    const name = String(req.body.name || 'Кілт').slice(0, 40);
    try {
      const { verified, registrationInfo } = await verifyRegistrationResponse({
        response: req.body.response,
        expectedChallenge: pending.challenge,
        expectedOrigin: config.origin,
        expectedRPID: config.rpID,
        requireUserVerification: false,
      });
      if (!verified) throw new Error('тіркеу расталмады');
      const { credential } = registrationInfo;
      db.prepare(
        'INSERT INTO credentials (id, user_id, public_key, counter, transports, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(credential.id, req.session.userId, Buffer.from(credential.publicKey), credential.counter, JSON.stringify(credential.transports || []), name, Date.now());
      logEvent(db, { userId: req.session.userId, username: req.session.username, event: 'webauthn_register', method: 'webauthn', ok: true, ip: req.ip, detail: name });
      res.json({ ok: true });
    } catch (e) {
      logEvent(db, { userId: req.session.userId, username: req.session.username, event: 'webauthn_register', method: 'webauthn', ok: false, ip: req.ip, detail: e.message });
      fail(res, 400, e.message);
    }
  });

  // ---- Кіру ----
  r.post('/webauthn/auth/options', async (req, res) => {
    const mode = req.body.mode === '2fa' ? '2fa' : 'passkey';
    let allowCredentials = [];
    let userId = null;
    if (mode === '2fa') {
      const p = req.session.pending;
      if (!p || Date.now() - p.pwOkAt > PENDING_TTL_MS) return fail(res, 401, 'Сессия ескірді, қайта кіріңіз');
      userId = p.userId;
      allowCredentials = credentialsOf(db, userId).map((c) => ({ id: c.id, transports: parseTransports(c.transports) }));
    }
    const options = await generateAuthenticationOptions({ rpID: config.rpID, allowCredentials, userVerification: 'preferred' });
    challenges.put(`auth:${req.sessionID}`, { challenge: options.challenge, mode, userId });
    res.json(options);
  });

  r.post('/webauthn/auth/verify', async (req, res) => {
    const pending = challenges.take(`auth:${req.sessionID}`); // бір рет қана
    const method = pending && pending.mode === '2fa' ? 'webauthn' : 'passkey';
    const response = req.body.response || {};
    const logFail = (detail, user) =>
      logEvent(db, { userId: user ? user.id : null, username: user ? user.username : null, event: 'login', method, ok: false, ip: req.ip, durationMs: elapsed(res), detail });

    if (!pending) {
      logFail('no_challenge');
      return fail(res, 400, 'challenge жоқ немесе ескірген');
    }
    const cred = db.prepare('SELECT * FROM credentials WHERE id = ?').get(String(response.id || ''));
    if (!cred) {
      logFail('unknown_credential');
      return fail(res, 400, 'Бұл кілт тіркелмеген');
    }
    const user = findById(db, cred.user_id);
    if (pending.mode === '2fa') {
      if (!req.session.pending || req.session.pending.userId !== pending.userId || cred.user_id !== pending.userId) {
        logFail('wrong_user', user);
        return fail(res, 400, 'Кілт бұл пайдаланушыға тиесілі емес');
      }
      if (twofa.isLocked(user, config)) {
        logFail('locked', user);
        return fail(res, 423, 'Аккаунт уақытша бұғатталды');
      }
    }
    try {
      const { verified, authenticationInfo } = await verifyAuthenticationResponse({
        response,
        expectedChallenge: pending.challenge,
        expectedOrigin: config.origin,
        expectedRPID: config.rpID,
        credential: { id: cred.id, publicKey: new Uint8Array(cred.public_key), counter: cred.counter, transports: parseTransports(cred.transports) },
        requireUserVerification: false,
      });
      if (!verified) throw new Error('қолтаңба расталмады');
      const { newCounter } = authenticationInfo;
      // Санауыш өспесе – кілт клондалған болуы мүмкін
      if ((cred.counter > 0 || newCounter > 0) && newCounter <= cred.counter) throw new Error('counter: кілт клондалған болуы мүмкін');
      db.prepare('UPDATE credentials SET counter = ? WHERE id = ?').run(newCounter, cred.id);
      twofa.resetFailures(db, user);
      await completeLogin(req, res, user, method, db);
      res.json({ ok: true, redirect: '/home' });
    } catch (e) {
      if (pending.mode === '2fa') twofa.registerFailure(db, user, config);
      logFail(e.message, user);
      fail(res, 400, e.message);
    }
  });

  return r;
};
