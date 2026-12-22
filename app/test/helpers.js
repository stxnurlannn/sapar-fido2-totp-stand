// Тесттерге ортақ көмекші функциялар.
const request = require('supertest');
const { createApp } = require('../src/server');
const { openDb } = require('../src/db');
const { loadConfig } = require('../src/config');

function makeApp(env = {}) {
  const config = loadConfig({
    TOTP_ENC_KEY: '11'.repeat(32),
    SESSION_SECRET: 'test-secret',
    SECURE_COOKIES: 'false',
    HARDENING: 'on',
    ...env,
  });
  const db = openDb(':memory:');
  const app = createApp({ config, db });
  return { app, db, config };
}

function csrfFrom(html) {
  const m = /name="_csrf" value="([^"]+)"/.exec(html);
  if (!m) throw new Error('CSRF токені табылмады');
  return m[1];
}

async function getCsrf(agent, url = '/login') {
  const res = await agent.get(url);
  return csrfFrom(res.text);
}

function sidOf(res) {
  const c = (res.headers['set-cookie'] || []).find((x) => x.startsWith('sid='));
  return c ? c.split(';')[0] : null;
}

async function register(agent, username, password = 'Passw0rd!x') {
  const _csrf = await getCsrf(agent, '/register');
  return agent.post('/register').type('form').send({ username, password, _csrf });
}

async function login(agent, username, password = 'Passw0rd!x', ip = '10.0.0.1') {
  const _csrf = await getCsrf(agent, '/login');
  return agent.post('/login').set('X-Forwarded-For', ip).type('form').send({ username, password, _csrf });
}

async function logout(agent) {
  const _csrf = await getCsrf(agent, '/home');
  return agent.post('/logout').type('form').send({ _csrf });
}

module.exports = { makeApp, csrfFrom, getCsrf, sidOf, register, login, logout, request };
