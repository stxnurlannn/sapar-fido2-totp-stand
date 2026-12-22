// «Пайдаланушы телефонындағы» аутентификатор: RFC 6238 (қосымшадағы іске асырумен бірдей алгоритм).
const crypto = require('node:crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(str) {
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of String(str).toUpperCase().replace(/[\s=]/g, '')) {
    value = (value << 5) | ALPHABET.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

const currentStep = (nowMs = Date.now()) => Math.floor(nowMs / 30000);

function totpAt(secret, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  const bin = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 1e6).padStart(6, '0');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// lastStep-тен кейінгі қадамның кодын қайтарады (қажет болса келесі 30 с терезесін күтеді)
async function freshCode(secret, lastStep = null) {
  while (lastStep !== null && currentStep() <= lastStep) await sleep(250);
  return totpAt(secret, currentStep());
}

// Келесі қадамның басын күту (бір қадам ішінде бірнеше әрекет жасау үшін)
async function waitStepStart(minRemainingMs = 8000) {
  const left = 30000 - (Date.now() % 30000);
  if (left < minRemainingMs) await sleep(left + 50);
}

module.exports = { currentStep, totpAt, freshCode, waitStepStart, sleep };
