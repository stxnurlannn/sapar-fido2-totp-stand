// Жадтағы қарапайым шектегіш: windowMs ішінде max әрекет → lockMs бұғаттау.
function createLimiter({ max, windowMs, lockMs = 0 }) {
  const state = new Map(); // key → { count, start, lockedUntil }

  function get(key, now) {
    let s = state.get(key);
    if (!s || now - s.start > windowMs) {
      s = { count: 0, start: now, lockedUntil: s ? s.lockedUntil : 0 };
      state.set(key, s);
    }
    return s;
  }

  return {
    hit(key, now = Date.now()) {
      const s = get(key, now);
      s.count += 1;
      if (s.count >= max) s.lockedUntil = now + (lockMs || windowMs - (now - s.start));
      return s.count;
    },
    isLocked(key, now = Date.now()) {
      const s = state.get(key);
      return Boolean(s) && s.lockedUntil > now;
    },
    reset(key) {
      state.set(key, { count: 0, start: 0, lockedUntil: 0 });
    },
    clear() {
      state.clear();
    },
  };
}

module.exports = { createLimiter };
