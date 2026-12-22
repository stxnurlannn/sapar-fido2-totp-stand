// Аутентификация оқиғаларының журналы (кім, қашан, қай әдіспен, нәтижесі).
function logEvent(db, { userId = null, username = null, event, method = null, ok, ip = null, durationMs = null, detail = null }) {
  db.prepare(
    `INSERT INTO auth_events (ts, user_id, username, event, method, ok, ip, duration_ms, detail)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(Date.now(), userId, username, event, method, ok ? 1 : 0, ip, durationMs, detail);
}

function recentEvents(db, userId, limit = 20) {
  return db
    .prepare('SELECT * FROM auth_events WHERE user_id = ? ORDER BY id DESC LIMIT ?')
    .all(userId, limit);
}

module.exports = { logEvent, recentEvents };
