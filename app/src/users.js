// Пайдаланушыларға қатысты дерекқор сұраулары.
function normalizeUsername(u) {
  return String(u || '').trim().toLowerCase();
}

function findByUsername(db, username) {
  return db.prepare('SELECT * FROM users WHERE username = ?').get(normalizeUsername(username));
}

function findById(db, id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

function credentialsOf(db, userId) {
  return db.prepare('SELECT * FROM credentials WHERE user_id = ? ORDER BY created_at').all(userId);
}

// 2FA қосулы ма: TOTP қосылған немесе кемінде бір кілт тіркелген
function has2fa(db, user) {
  if (user.totp_enabled) return true;
  return Boolean(db.prepare('SELECT 1 FROM credentials WHERE user_id = ? LIMIT 1').get(user.id));
}

function remainingRecoveryCodes(db, userId) {
  return db.prepare('SELECT COUNT(*) AS n FROM recovery_codes WHERE user_id = ? AND used_at IS NULL').get(userId).n;
}

module.exports = { normalizeUsername, findByUsername, findById, credentialsOf, has2fa, remainingRecoveryCodes };
