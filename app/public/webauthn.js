// Браузер жағы: SimpleWebAuthnBrowser (UMD) арқылы navigator.credentials шақыру.
(function () {
  const { startRegistration, startAuthentication } = window.SimpleWebAuthnBrowser;
  const csrf = document.querySelector('meta[name="csrf"]').content;

  function showError(msg) {
    const el = document.querySelector('[data-testid="webauthn-error"]');
    if (el) {
      el.textContent = msg;
      el.hidden = false;
    }
  }

  async function post(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      credentials: 'same-origin',
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function explain(e) {
    if (e && e.name === 'NotAllowedError') return 'Әрекет тоқтатылды немесе уақыт бітті.';
    if (e && e.name === 'SecurityError') return 'Қауіпсіздік қатесі: бұл домен кілт тіркелген сайтпен сәйкес келмейді.';
    if (e && e.name === 'InvalidStateError') return 'Бұл кілт бұрын тіркелген.';
    return (e && e.message) || String(e);
  }

  async function login(mode) {
    try {
      const optionsJSON = await post('/webauthn/auth/options', { mode });
      const response = await startAuthentication({ optionsJSON });
      const result = await post('/webauthn/auth/verify', { response });
      window.location.assign(result.redirect || '/home');
    } catch (e) {
      showError('Кіру сәтсіз: ' + explain(e));
    }
  }

  async function registerKey() {
    const nameInput = document.querySelector('[data-testid="key-name"]');
    try {
      const optionsJSON = await post('/webauthn/register/options');
      const response = await startRegistration({ optionsJSON });
      await post('/webauthn/register/verify', { response, name: nameInput ? nameInput.value : 'Кілт' });
      window.location.assign('/security?added=1');
    } catch (e) {
      showError('Тіркеу сәтсіз: ' + explain(e));
    }
  }

  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('passkey-login', () => login('passkey'));
  bind('webauthn-2fa', () => login('2fa'));
  bind('add-key', registerKey);
})();
