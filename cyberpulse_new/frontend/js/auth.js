// Auth: signup + login
(function () {
  CP.initTheme();

  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('msg');
      msg.className = 'auth-msg'; msg.textContent = '';
      const fd = new FormData(signupForm);
      const username = (fd.get('username') || '').toString().trim();
      const email    = (fd.get('email') || '').toString().trim();
      const password = (fd.get('password') || '').toString();
      if (username.length < 2)  return showErr(msg, 'Username too short');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr(msg, 'Invalid email');
      if (password.length < 6)  return showErr(msg, 'Password must be ≥ 6 chars');

      const btn = signupForm.querySelector('button[type=submit]');
      btn.disabled = true; btn.innerHTML = '<span class="loader"></span> Creating account...';
      try {
        const data = await CP.request('/auth/register', { method: 'POST', body: { username, email, password } });
        CP.setToken(data.token); CP.setUser(data.user);
        CP.toast('Welcome, ' + data.user.username + '!', 'ok');
        setTimeout(() => location.href = 'dashboard.html', 600);
      } catch (err) {
        showErr(msg, err.message);
        btn.disabled = false; btn.textContent = 'Create account';
      }
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('msg');
      msg.className = 'auth-msg'; msg.textContent = '';
      const fd = new FormData(loginForm);
      const email    = (fd.get('email') || '').toString().trim();
      const password = (fd.get('password') || '').toString();
      const btn = loginForm.querySelector('button[type=submit]');
      btn.disabled = true; btn.innerHTML = '<span class="loader"></span> Signing in...';
      try {
        const data = await CP.request('/auth/login', { method: 'POST', body: { email, password } });
        CP.setToken(data.token); CP.setUser(data.user);
        CP.toast('Authenticated. Loading dashboard...', 'ok');
        setTimeout(() => location.href = 'dashboard.html', 500);
      } catch (err) {
        showErr(msg, err.message);
        btn.disabled = false; btn.textContent = 'Sign in';
      }
    });
  }

  function showErr(node, m) { node.className = 'auth-msg error'; node.textContent = '✖ ' + m; }
})();
