// «Қауіпсіздік» беті: TOTP күйі, кілттер, қалпына келтіру кодтары, кіру журналы.
const express = require('express');
const { logEvent, recentEvents } = require('../security/audit');
const { findById, credentialsOf, remainingRecoveryCodes } = require('../users');
const { requireLogin } = require('../middleware');

module.exports = function securityRoutes({ db }) {
  const r = express.Router();

  r.get('/security', requireLogin, (req, res) => {
    const user = findById(db, req.session.userId);
    res.render('security', {
      title: 'Қауіпсіздік',
      user,
      keys: credentialsOf(db, user.id),
      recoveryLeft: remainingRecoveryCodes(db, user.id),
      events: recentEvents(db, user.id, 20),
      added: req.query.added === '1',
    });
  });

  // Кілт тек өз иесінің аккаунтында ғана өзгертіледі/өшіріледі
  function ownKey(req) {
    return db.prepare('SELECT * FROM credentials WHERE id = ? AND user_id = ?').get(req.params.id, req.session.userId);
  }

  r.post('/security/keys/:id/delete', requireLogin, (req, res) => {
    const key = ownKey(req);
    if (!key) return res.status(404).render('error', { title: 'Табылмады', message: 'Кілт табылмады' });
    db.prepare('DELETE FROM credentials WHERE id = ?').run(key.id);
    logEvent(db, { userId: req.session.userId, username: req.session.username, event: 'webauthn_delete', method: 'webauthn', ok: true, ip: req.ip, detail: key.name });
    res.redirect('/security');
  });

  r.post('/security/keys/:id/rename', requireLogin, (req, res) => {
    const key = ownKey(req);
    if (!key) return res.status(404).render('error', { title: 'Табылмады', message: 'Кілт табылмады' });
    const name = String(req.body.name || '').trim().slice(0, 40) || key.name;
    db.prepare('UPDATE credentials SET name = ? WHERE id = ?').run(name, key.id);
    res.redirect('/security');
  });

  return r;
};
