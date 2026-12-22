// Құпиясөзді scrypt арқылы хэштеу (жеке тұз + баяу функция → іріктеуге төзімді).
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEYLEN = 64;

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, KEYLEN, PARAMS);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function verifyPassword(pw, stored) {
  const [alg, saltB64, keyB64] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, 'base64');
  const key = await scrypt(String(pw), Buffer.from(saltB64, 'base64'), expected.length, PARAMS);
  // timingSafeEqual – уақыт бойынша ақпарат ағуын болдырмайды
  return crypto.timingSafeEqual(key, expected);
}

module.exports = { hashPassword, verifyPassword };
