// CyberPulse API helper
(function () {
  // Auto-detect API base. If frontend served by backend, use same origin.
  // If opened via file://, default to localhost:5000.
  const isFile = location.protocol === 'file:';
  const API_BASE = isFile ? 'http://localhost:5000/api' : (location.origin + '/api');

  const TOKEN_KEY = 'cp_token';
  const USER_KEY  = 'cp_user';

  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
  function clearAuth() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }
  function getUser() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } }
  function setUser(u) { localStorage.setItem(USER_KEY, JSON.stringify(u)); }

  async function request(path, { method = 'GET', body, auth = false, isForm = false } = {}) {
    const headers = {};
    if (!isForm) headers['Content-Type'] = 'application/json';
    if (auth) {
      const t = getToken();
      if (t) headers['Authorization'] = 'Bearer ' + t;
    }
    const res = await fetch(API_BASE + path, {
      method,
      headers,
      body: isForm ? body : (body ? JSON.stringify(body) : undefined)
    });
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status));
    return data;
  }

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3200);
  }

  function requireAuth(redirect = 'login.html') {
    if (!getToken()) { location.href = redirect; return false; }
    return true;
  }

  function logout() { clearAuth(); location.href = 'index.html'; }

  // Theme
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('cp_theme', t);
  }
  function initTheme() {
    const t = localStorage.getItem('cp_theme') || 'dark';
    applyTheme(t);
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  window.CP = {
    API_BASE, request, getToken, setToken, clearAuth, getUser, setUser,
    toast, requireAuth, logout, initTheme, toggleTheme
  };
})();
