// WebAuthn challenge қоймасы: әр challenge бір рет қана алынады, TTL – 5 минут.
function createChallengeStore({ ttlMs = 300_000 } = {}) {
  const map = new Map();
  return {
    put(key, challenge, now = Date.now()) {
      map.set(key, { challenge, exp: now + ttlMs });
    },
    take(key, now = Date.now()) {
      const v = map.get(key);
      map.set(key, null); // бір рет қолдану (replay-ге қарсы)
      if (!v || v.exp < now) return null;
      return v.challenge;
    },
  };
}

module.exports = { createChallengeStore };
