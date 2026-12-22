// Баптаулар: барлығы орта айнымалыларынан (env) оқылады.
function loadConfig(env = process.env) {
  if (!env.TOTP_ENC_KEY || !/^[0-9a-fA-F]{64}$/.test(env.TOTP_ENC_KEY)) {
    throw new Error('TOTP_ENC_KEY: 32 байттық hex кілт (64 таңба) қажет');
  }
  if (!env.SESSION_SECRET) throw new Error('SESSION_SECRET қажет');
  const rpID = env.RP_ID || 'auth.sapar.test';
  return {
    port: Number(env.PORT || 3000),
    // HARDENING=off – базалық (қорғаусыз) нұсқа: replay, lockout, rate limit өшеді
    hardening: (env.HARDENING || 'on').toLowerCase() !== 'off',
    rpID,
    origin: env.ORIGIN || `https://${rpID}`,
    rpName: env.RP_NAME || 'Сапар Логистика',
    sessionSecret: env.SESSION_SECRET,
    totpEncKey: Buffer.from(env.TOTP_ENC_KEY, 'hex'),
    dbPath: env.DB_PATH || 'data/app.db',
    testApiToken: env.TEST_API_TOKEN || null,
    secureCookies: (env.SECURE_COOKIES || 'true') !== 'false',
  };
}
module.exports = { loadConfig };
