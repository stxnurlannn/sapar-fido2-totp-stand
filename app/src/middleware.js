// Ортақ middleware: CSRF, кіруді талап ету, кіруді аяқтау.
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { logEvent } = require('./security/audit');

const PENDING_TTL_MS = 5 * 60 * 1000;

function timing(req, res, next) {
  res.locals.t0 = performance.now();
  next();
}

function elapsed(res) {
  return Math.round((performance.now() - res.locals.t0) * 100) / 100;
}

// CSRF: сессияда сақталған токен әр POST сұрауда (форма өрісі немесе тақырып) тексеріледі
function csrf(req, res, next) {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('base64url');
  res.locals.csrf = req.session.csrf;
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const sent = (req.body && req.body._csrf) || req.get('x-csrf-token') || '';
  const a = Buffer.from(String(sent));
  const b = Buffer.from(req.session.csrf);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).render('error', { title: 'Қате', message: 'CSRF токені жарамсыз. Бетті жаңартып, қайталаңыз.' });
  }
  next();
}

function requireLogin(req, res, next) {
  if (req.session.userId) return next();
  if (req.accepts(['html', 'json']) === 'json' && req.is('json')) return res.status(401).json({ ok: false, error: 'login' });
  return res.redirect('/login');
}

// Құпиясөз тексерілді, екінші фактор күтілуде
function requirePending(req, res, next) {
  const p = req.session.pending;
  if (p && Date.now() - p.pwOkAt < PENDING_TTL_MS) return next();
  delete req.session.pending;
  if (req.is('json')) return res.status(401).json({ ok: false, error: 'Сессия ескірді, қайта кіріңіз' });
  return res.redirect('/login');
}

// Сессия ID-ін жаңарту (session fixation-ға қарсы)
function regenerate(req) {
  return new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
}

async function startPending(req, user) {
  await regenerate(req);
  req.session.pending = { userId: user.id, pwOkAt: Date.now() };
  req.session.csrf = crypto.randomBytes(24).toString('base64url');
}

// Толық кіру: жаңа сессия + журнал жазбасы
async function completeLogin(req, res, user, method, db) {
  await regenerate(req);
  req.session.userId = user.id;
  req.session.username = user.username;
  req.session.loginMethod = method;
  req.session.csrf = crypto.randomBytes(24).toString('base64url');
  logEvent(db, { userId: user.id, username: user.username, event: 'login', method, ok: true, ip: req.ip, durationMs: elapsed(res) });
}

module.exports = { timing, elapsed, csrf, requireLogin, requirePending, regenerate, startPending, completeLogin, PENDING_TTL_MS };
