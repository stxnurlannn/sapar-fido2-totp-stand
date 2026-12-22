// Екінші фактор әрекеттерін есепке алу: 5 қате → аккаунт 15 минутқа бұғатталады (HARDENING=on).
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

function isLocked(user, config, now = Date.now()) {
  return config.hardening && user.locked_until && user.locked_until > now;
}

function registerFailure(db, user, config, now = Date.now()) {
  if (!config.hardening) return;
  const fails = (user.twofa_fail || 0) + 1;
  if (fails >= MAX_FAILS) {
    db.prepare('UPDATE users SET twofa_fail = 0, locked_until = ? WHERE id = ?').run(now + LOCK_MS, user.id);
  } else {
    db.prepare('UPDATE users SET twofa_fail = ? WHERE id = ?').run(fails, user.id);
  }
}

function resetFailures(db, user) {
  db.prepare('UPDATE users SET twofa_fail = 0, locked_until = NULL WHERE id = ?').run(user.id);
}

module.exports = { isLocked, registerFailure, resetFailures, MAX_FAILS, LOCK_MS };
