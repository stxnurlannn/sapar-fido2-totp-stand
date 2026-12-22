// HTTP деңгейіндегі шабуылдаушы клиенті: cookie қоймасы + CSRF токенін беттен алу.
// TLS: NODE_EXTRA_CA_CERTS=/certs/ca.crt арқылы стенд CA-сына сенеді.
const REAL = process.env.REAL || 'https://auth.sapar.test';
const PHISH = process.env.PHISH || 'https://auth-sapar.test';
const PHISH_ADMIN = process.env.PHISH_ADMIN || 'http://phish:4000';
const TOKEN = process.env.TEST_API_TOKEN || '';

function jar(initial = {}) {
  return { cookies: { ...initial } };
}

async function request(j, method, url, { form, json, headers = {} } = {}) {
  const h = { ...headers };
  const cookie = Object.entries(j.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  if (cookie) h.cookie = cookie;
  let body;
  if (form) {
    h['content-type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(form).toString();
  } else if (json) {
    h['content-type'] = 'application/json';
    body = JSON.stringify(json);
  }
  const res = await fetch(url, { method, headers: h, body, redirect: 'manual' });
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(';');
    const i = pair.indexOf('=');
    j.cookies[pair.slice(0, i)] = pair.slice(i + 1);
  }
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* HTML */
  }
  return { status: res.status, location: res.headers.get('location'), text, data };
}

function csrfOf(html) {
  const m = /name="_csrf" value="([^"]+)"/.exec(html) || /name="csrf" content="([^"]+)"/.exec(html);
  return m ? m[1] : null;
}

// Құпиясөз қадамы: нәтижесі '/home', '/login/2fa' немесе қате статус
async function passwordStep(j, base, username, password) {
  const page = await request(j, 'GET', `${base}/login`);
  const r = await request(j, 'POST', `${base}/login`, { form: { username, password, _csrf: csrfOf(page.text) } });
  return r;
}

async function testApi(method, path, json) {
  const res = await fetch(`${REAL}/__test${path}`, {
    method,
    headers: { 'x-test-token': TOKEN, 'content-type': 'application/json' },
    body: json ? JSON.stringify(json) : undefined,
  });
  if (!res.ok) throw new Error(`test api ${path}: ${res.status}`);
  return res.json();
}

async function loot() {
  return (await fetch(`${PHISH_ADMIN}/__loot`)).json();
}

async function clearLoot() {
  await fetch(`${PHISH_ADMIN}/__loot/clear`, { method: 'POST' });
}

module.exports = { REAL, PHISH, jar, request, csrfOf, passwordStep, testApi, loot, clearLoot };
