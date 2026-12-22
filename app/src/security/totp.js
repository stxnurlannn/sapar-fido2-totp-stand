// TOTP (RFC 6238) өз іске асыруымыз: HOTP (RFC 4226) + уақыт қадамы.
const crypto = require('node:crypto');

const STEP_SECONDS = 30;
const DIGITS = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(str) {
  const clean = String(str).toUpperCase().replace(/[\s=]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error('base32: жарамсыз таңба');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

// 20 байт (160 бит) кездейсоқ құпия – RFC 4226 ұсынысы
function generateSecret() {
  return base32Encode(crypto.randomBytes(20));
}

function currentStep(nowMs = Date.now()) {
  return Math.floor(nowMs / 1000 / STEP_SECONDS);
}

// HOTP: HMAC-SHA1(K, C) → динамикалық қысқарту → 6 цифр
function totpAt(secretB32, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = crypto.createHmac('sha1', base32Decode(secretB32)).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const bin =
    ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(bin % 10 ** DIGITS).padStart(DIGITS, '0');
}

function safeEqual(a, b) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

/**
 * Кодты тексеру. window=1 → сағат ауытқуына ±30 с рұқсат.
 * preventReplay=true болса, бұрын қолданылған (lastStep) немесе одан ескі қадам қабылданбайды.
 */
function verifyTotp(secretB32, code, { nowMs = Date.now(), window = 1, lastStep = null, preventReplay = true } = {}) {
  const c = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(c)) return { ok: false, step: null, reason: 'format' };
  const now = currentStep(nowMs);
  for (let d = -window; d <= window; d++) {
    const step = now + d;
    if (safeEqual(totpAt(secretB32, step), c)) {
      if (preventReplay && lastStep !== null && lastStep !== undefined && step <= lastStep) {
        return { ok: false, step, reason: 'replay' };
      }
      return { ok: true, step };
    }
  }
  return { ok: false, step: null, reason: 'mismatch' };
}

function otpauthUri(secret, username) {
  const issuer = 'Sapar Logistika';
  const label = encodeURIComponent(`${issuer}:${username}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;
}

module.exports = { base32Encode, base32Decode, generateSecret, currentStep, totpAt, verifyTotp, otpauthUri, STEP_SECONDS };
