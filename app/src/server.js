// «Сапар Логистика» порталы: Express қосымшасын құрастыру.
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { createLimiter } = require('./security/ratelimit');
const { createChallengeStore } = require('./security/challenges');
const { timing, csrf } = require('./middleware');

function createApp({ config, db }) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.set('trust proxy', 1); // Nginx артында: X-Forwarded-For/Proto сеніледі
  app.disable('x-powered-by');

  const limiters = {
    // IP бойынша: 5 минутта 20 кіру әрекеті
    loginIp: createLimiter({ max: 20, windowMs: 5 * 60 * 1000 }),
  };
  const challenges = createChallengeStore({ ttlMs: 5 * 60 * 1000 });
  app.locals.limiters = limiters;
  app.locals.challenges = challenges;
  app.locals.config = config;

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'same-origin');
    res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'");
    next();
  });
  app.use('/static', express.static(path.join(__dirname, '..', 'public')));
  // Пакеттің "exports" өрісі ішкі жолды require.resolve-қа бермейді, сондықтан файлды тікелей береміз
  const swaBundle = path.join(__dirname, '..', 'node_modules', '@simplewebauthn', 'browser', 'dist', 'bundle', 'index.umd.min.js');
  app.get('/vendor/swa.js', (req, res) => res.type('application/javascript').sendFile(swaBundle));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(express.json({ limit: '50kb' }));
  app.use(
    session({
      name: 'sid',
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, secure: config.secureCookies, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 },
    })
  );
  app.use(timing);
  app.use((req, res, next) => {
    res.locals.currentUser = req.session.username || null;
    res.locals.csrf = req.session.csrf || '';
    next();
  });

  const deps = { db, config, limiters, challenges };
  // Тест API тек TEST_API_TOKEN берілгенде қосылады; әйтпесе бар екені де білінбейді (404)
  if (config.testApiToken) app.use('/__test', require('./routes/testapi')(deps));
  else app.use('/__test', (req, res) => res.status(404).json({ ok: false }));
  app.use(csrf);
  app.use(require('./routes/auth')(deps));
  app.use(require('./routes/totp')(deps));
  app.use(require('./routes/webauthn')(deps));
  app.use(require('./routes/security')(deps));

  app.use((req, res) => res.status(404).render('error', { title: 'Табылмады', message: 'Бет табылмады' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('error', { title: 'Қате', message: 'Ішкі қате' });
  });
  return app;
}

if (require.main === module) {
  const { loadConfig } = require('./config');
  const { openDb } = require('./db');
  const config = loadConfig();
  const db = openDb(config.dbPath);
  createApp({ config, db }).listen(config.port, () =>
    console.log(`portal :${config.port} hardening=${config.hardening ? 'on' : 'off'} rp=${config.rpID}`)
  );
}

module.exports = { createApp };
