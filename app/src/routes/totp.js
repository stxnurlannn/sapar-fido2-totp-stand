// TOTP: қосу (QR-код), өшіру, кірудің 2-қадамы; қалпына келтіру кодтары.
const express = require('express');
const QRCode = require('qrcode');
const totp = require('../security/totp');
const { encrypt, decrypt } = require('../security/cryptobox');
const { generateRecoveryCodes, hashCode } = require('../security/recovery');
const { verifyPassword } = require('../security/password');
const { logEvent } = require('../security/audit');
const { findById, credentialsOf, remainingRecoveryCodes } = require('../users');
const { requireLogin, requirePending, completeLogin, elapsed } = require('../middleware');
const twofa = require('../twofa');

function storeRecoveryCodes(db, userId) {
  const codes = generateRecoveryCodes(10);
  db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(userId);
  const ins = db.prepare('INSERT INTO recovery_codes (user_id, code_hash) VALUES (?, ?)');
  for (const c of codes) ins.run(userId, hashCode(c));
  return codes;
}

module.exports = function totpRoutes({ db, config }) {
  const r = express.Router();

  // ---- Қосу ----
  r.get('/security/totp/setup', requireLogin, async (req, res) => {
    const user = findById(db, req.session.userId);
    const secret = totp.generateSecret();
    req.session.totpSetup = secret; // растағанша тек сессияда
    const qr = await QRCode.toDataURL(totp.otpauthUri(secret, user.username), { margin: 1, width: 220 });
    res.render('totp-setup', { title: 'TOTP қосу', secret, qr, error: null });
  });

  r.post('/security/totp/confirm', requireLogin, async (req, res) => {
    const secret = req.session.totpSetup;
    if (!secret) return res.redirect('/security/totp/setup');
    const check = totp.verifyTotp(secret, req.body.code, { preventReplay: false });
    if (!check.ok) {
      const qr = await QRCode.toDataURL(totp.otpauthUri(secret, req.session.username), { margin: 1, width: 220 });
      return res.status(400).render('totp-setup', { title: 'TOTP қосу', secret, qr, error: 'Код сәйкес келмеді. Қосымшадағы жаңа кодты енгізіңіз.' });
    }
    const uid = req.session.userId;
    // Растау кодының қадамы да «қолданылған» деп белгіленеді
    db.prepare('UPDATE users SET totp_enc = ?, totp_enabled = 1, last_totp_step = ? WHERE id = ?').run(encrypt(secret, config.totpEncKey), check.step, uid);
    delete req.session.totpSetup;
    logEvent(db, { userId: uid, username: req.session.username, event: 'totp_enable', method: 'totp', ok: true, ip: req.ip });
    if (remainingRecoveryCodes(db, uid) === 0) {
      return res.render('recovery', { title: 'Қалпына келтіру кодтары', codes: storeRecoveryCodes(db, uid) });
    }
    res.render('recovery', { title: 'TOTP қосылды', codes: null });
  });

  r.post('/security/totp/disable', requireLogin, async (req, res) => {
    const user = findById(db, req.session.userId);
    if (!(await verifyPassword(String(req.body.password || ''), user.pw_hash))) {
      return res.status(401).render('error', { title: 'Қате', message: 'Құпиясөз қате' });
    }
    db.prepare('UPDATE users SET totp_enc = NULL, totp_enabled = 0, last_totp_step = NULL WHERE id = ?').run(user.id);
    logEvent(db, { userId: user.id, username: user.username, event: 'totp_disable', method: 'totp', ok: true, ip: req.ip });
    res.redirect('/security');
  });

  r.post('/security/recovery/regenerate', requireLogin, (req, res) => {
    const codes = storeRecoveryCodes(db, req.session.userId);
    logEvent(db, { userId: req.session.userId, username: req.session.username, event: 'recovery_regenerate', ok: true, ip: req.ip });
    res.render('recovery', { title: 'Жаңа қалпына келтіру кодтары', codes });
  });

  // ---- Кірудің 2-қадамы ----
  function render2fa(res, user, status = 200, error = null) {
    return res.status(status).render('twofa', {
      title: 'Екінші фактор',
      error,
      hasTotp: Boolean(user.totp_enabled),
      hasKeys: credentialsOf(db, user.id).length > 0,
    });
  }

  function lockedResponse(req, res, user, method) {
    logEvent(db, { userId: user.id, username: user.username, event: 'login', method, ok: false, ip: req.ip, durationMs: elapsed(res), detail: 'locked' });
    return render2fa(res, user, 423, 'Аккаунт уақытша бұғатталды (тым көп қате әрекет). 15 минуттан кейін қайталаңыз.');
  }

  r.get('/login/2fa', requirePending, (req, res) => render2fa(res, findById(db, req.session.pending.userId)));

  r.post('/login/totp', requirePending, async (req, res) => {
    const user = findById(db, req.session.pending.userId);
    if (twofa.isLocked(user, config)) return lockedResponse(req, res, user, 'totp');
    if (!user.totp_enabled) return render2fa(res, user, 400, 'TOTP қосылмаған');
    const result = totp.verifyTotp(decrypt(user.totp_enc, config.totpEncKey), req.body.code, {
      lastStep: user.last_totp_step,
      preventReplay: config.hardening,
    });
    if (!result.ok) {
      twofa.registerFailure(db, user, config);
      logEvent(db, { userId: user.id, username: user.username, event: 'login', method: 'totp', ok: false, ip: req.ip, durationMs: elapsed(res), detail: result.reason });
      const msg = result.reason === 'replay' ? 'Бұл код бұрын қолданылған. Келесі кодты күтіңіз.' : 'Код қате';
      return render2fa(res, user, 401, msg);
    }
    db.prepare('UPDATE users SET last_totp_step = MAX(COALESCE(last_totp_step, 0), ?) WHERE id = ?').run(result.step, user.id);
    twofa.resetFailures(db, user);
    await completeLogin(req, res, user, 'totp', db);
    res.redirect('/home');
  });

  r.post('/login/recovery', requirePending, async (req, res) => {
    const user = findById(db, req.session.pending.userId);
    if (twofa.isLocked(user, config)) return lockedResponse(req, res, user, 'recovery');
    // Атомарлы түрде «қолданылды» деп белгілейміз – бір кодты екі рет қолдану мүмкін емес
    const upd = db
      .prepare('UPDATE recovery_codes SET used_at = ? WHERE user_id = ? AND code_hash = ? AND used_at IS NULL')
      .run(Date.now(), user.id, hashCode(req.body.code));
    if (upd.changes !== 1) {
      twofa.registerFailure(db, user, config);
      logEvent(db, { userId: user.id, username: user.username, event: 'login', method: 'recovery', ok: false, ip: req.ip, durationMs: elapsed(res), detail: 'bad_code' });
      return render2fa(res, user, 401, 'Қалпына келтіру коды қате немесе бұрын қолданылған');
    }
    twofa.resetFailures(db, user);
    await completeLogin(req, res, user, 'recovery', db);
    res.redirect('/home');
  });

  return r;
};

module.exports.storeRecoveryCodes = storeRecoveryCodes;
