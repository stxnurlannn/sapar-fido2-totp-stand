// Қалпына келтіру кодтары: кілт/телефон жоғалғанда бір рет қолданылады.
const crypto = require('node:crypto');
const { base32Encode } = require('./totp');

function generateRecoveryCodes(n = 10) {
  const codes = new Set();
  while (codes.size < n) {
    const s = base32Encode(crypto.randomBytes(5)).toLowerCase(); // 40 бит → 8 таңба
    codes.add(`${s.slice(0, 4)}-${s.slice(4, 8)}`);
  }
  return [...codes];
}

function normalize(code) {
  return String(code || '')
    .toLowerCase()
    .replace(/\s/g, '');
}

// Дерекқорда тек SHA-256 хэші сақталады
function hashCode(code) {
  return crypto.createHash('sha256').update(normalize(code)).digest('hex');
}

module.exports = { generateRecoveryCodes, hashCode, normalize };
