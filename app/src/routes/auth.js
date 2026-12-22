// Тіркелу, кіру (1-қадам: құпиясөз), шығу.
const express = require('express');
const { hashPassword, verifyPassword } = require('../security/password');
const { logEvent } = require('../security/audit');
const { normalizeUsername, findByUsername, findById, has2fa } = require('../users');
const { requireLogin, startPending, completeLogin, elapsed, regenerate } = require('../middleware');

// Пайдаланушы жоқ болса да хэш тексеріледі – уақыт бойынша аккаунттың бар-жоғын білу мүмкін болмауы үшін
const DUMMY_HASH = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');
const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

module.exports = function authRoutes({ db, config, limiters }) {
  const r = express.Router();

  r.get('/', (req, res) => res.redirect(req.session.userId ? '/home' : '/login'));

  r.get('/register', (req, res) => res.render('register', { title: 'Тіркелу', error: null, username: '' }));

  r.post('/register', async (req, res) => {
    const username = normalizeUsername(req.body.username);
    const password = String(req.body.password || '');
    const fail = (status, error) => res.status(status).render('register', { title: 'Тіркелу', error, username });
    if (!USERNAME_RE.test(username)) return fail(400, 'Пайдаланушы аты: 3–32 таңба (a-z, 0-9, . _ -)');
    if (password.length < 10) return fail(400, 'Құпиясөз кемінде 10 таңбадан тұруы керек');
    if (findByUsername(db, username)) return fail(409, 'Бұл пайдаланушы аты бұрыннан бар');
    const pwHash = await hashPassword(password);
    const info = db.prepare('INSERT INTO users (username, pw_hash, created_at) VALUES (?, ?, ?)').run(username, pwHash, Date.now());
    const user = findById(db, Number(info.lastInsertRowid));
    logEvent(db, { userId: user.id, username, event: 'register', ok: true, ip: req.ip });
    await completeLogin(req, res, user, 'register', db);
    res.redirect('/security');
  });

  r.get('/login', (req, res) => res.render('login', { title: 'Кіру', error: null, username: '' }));

  r.post('/login', async (req, res) => {
    const username = normalizeUsername(req.body.username);
    const ipKey = `ip:${req.ip}`;
    if (config.hardening) {
      if (limiters.loginIp.isLocked(ipKey)) {
        logEvent(db, { username, event: 'login', method: 'password', ok: false, ip: req.ip, detail: 'rate_limited' });
        return res.status(429).render('login', { title: 'Кіру', error: 'Тым көп әрекет. Біраздан кейін қайталаңыз.', username });
      }
      limiters.loginIp.hit(ipKey);
    }
    const user = findByUsername(db, username);
    const ok = await verifyPassword(String(req.body.password || ''), user ? user.pw_hash : DUMMY_HASH);
    if (!user || !ok) {
      logEvent(db, { userId: user ? user.id : null, username, event: 'login', method: 'password', ok: false, ip: req.ip, durationMs: elapsed(res), detail: 'bad_credentials' });
      return res.status(401).render('login', { title: 'Кіру', error: 'Логин немесе құпиясөз қате', username });
    }
    if (has2fa(db, user)) {
      // 1-фактор өтті: екінші факторға бағыттаймыз
      await startPending(req, user);
      logEvent(db, { userId: user.id, username, event: 'login_step1', method: 'password', ok: true, ip: req.ip, durationMs: elapsed(res) });
      return res.redirect('/login/2fa');
    }
    await completeLogin(req, res, user, 'password', db);
    res.redirect('/home');
  });

  r.post('/logout', async (req, res) => {
    const uid = req.session.userId;
    if (uid) logEvent(db, { userId: uid, username: req.session.username, event: 'logout', ok: true, ip: req.ip });
    await regenerate(req);
    res.redirect('/login');
  });

  r.get('/home', requireLogin, (req, res) => {
    res.render('home', { title: 'Басты бет', username: req.session.username, method: req.session.loginMethod });
  });

  return r;
};
