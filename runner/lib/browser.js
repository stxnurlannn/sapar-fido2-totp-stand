// «Құрбан» браузері: Chromium + CDP виртуалды FIDO2 аутентификаторы (ctap2, platform, UV).
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const totp = require('./totp');

let sharedBrowser = null;
async function getBrowser() {
  if (!sharedBrowser) sharedBrowser = await chromium.launch({ headless: true });
  return sharedBrowser;
}

async function closeBrowser() {
  if (sharedBrowser) await sharedBrowser.close();
  sharedBrowser = null;
}

async function newVictim() {
  const browser = await getBrowser();
  const context = await browser.newContext({ locale: 'kk-KZ' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return { context, page, cdp, authenticatorId, close: () => context.close() };
}

const randUser = (prefix = 'emp') => `${prefix}${crypto.randomBytes(4).toString('hex')}`;

async function errorText(page) {
  for (const sel of ['[data-testid="webauthn-error"]:not([hidden])', '[data-testid="twofa-error"]', '.error']) {
    const el = page.locator(sel).first();
    if (await el.count()) {
      const t = (await el.textContent()) || '';
      if (t.trim()) return t.trim();
    }
  }
  return null;
}

const flows = {
  async register(page, base, username, password) {
    await page.goto(`${base}/register`);
    await page.fill('input[name="username"]', username);
    await page.fill('input[name="password"]', password);
    await Promise.all([page.waitForURL(/\/security$/), page.click('[data-testid="register-submit"]')]);
  },

  async enrollTotp(page, base) {
    await page.goto(`${base}/security/totp/setup`);
    const secret = (await page.textContent('[data-testid="totp-secret"]')).trim();
    const step = totp.currentStep();
    await page.fill('[data-testid="totp-confirm-code"]', totp.totpAt(secret, step));
    await page.click('[data-testid="totp-confirm"]');
    await page.waitForSelector('[data-testid="recovery-codes"]');
    const codes = await page.$$eval('[data-testid="recovery-codes"] li', (els) => els.map((e) => e.textContent.trim()));
    return { secret, codes, step };
  },

  async enrollKey(page, base, name = 'Виртуалды кілт') {
    await page.goto(`${base}/security`);
    await page.fill('[data-testid="key-name"]', name);
    await Promise.all([page.waitForURL(/added=1/), page.click('[data-testid="add-key"]')]);
  },

  async logout(page) {
    await Promise.all([page.waitForURL(/\/login$/), page.click('[data-testid="logout"]')]);
  },

  /**
   * Кіру: method = password | totp | webauthn | passkey.
   * Қайтарады { ok, ms, url, error }. ms – бетті ашқаннан /home жүктелгенге дейінгі уақыт.
   */
  async login(page, base, username, password, method, { secret, lastStep = null, timeout = 10000 } = {}) {
    const t0 = performance.now();
    try {
      await page.goto(`${base}/login`);
      if (method === 'passkey') {
        await page.click('[data-testid="passkey-login"]');
      } else {
        await page.fill('input[name="username"]', username);
        await page.fill('input[name="password"]', password);
        await page.click('[data-testid="login-submit"]');
        if (method !== 'password') {
          await page.waitForURL(/\/login\/2fa$/, { timeout });
          if (method === 'totp') {
            const code = await totp.freshCode(secret, lastStep);
            await page.fill('[data-testid="totp-code"]', code);
            await page.click('[data-testid="totp-submit"]');
          } else {
            await page.click('[data-testid="webauthn-2fa"]');
          }
        }
      }
      await page.waitForURL(/\/home$/, { timeout });
      return { ok: true, ms: performance.now() - t0, url: page.url(), error: null };
    } catch (e) {
      return { ok: false, ms: performance.now() - t0, url: page.url(), error: (await errorText(page).catch(() => null)) || e.message.split('\n')[0] };
    }
  },
};

module.exports = { newVictim, closeBrowser, flows, randUser };
