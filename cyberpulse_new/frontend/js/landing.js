// Landing page: typing animation for the hero subline + count-up stats
(function () {
  CP.initTheme();

  // Typing
  const el = document.getElementById('typed');
  if (el) {
    const phrases = [
      'Detect malware before it strikes.',
      'Stop ransomware. Stop spyware. Stop everything.',
      'AI-powered real-time threat analysis.',
      'CyberPulse — your digital immune system.'
    ];
    let pi = 0, ci = 0, deleting = false;
    function loop() {
      const cur = phrases[pi];
      el.textContent = cur.slice(0, ci);
      if (!deleting && ci < cur.length) { ci++; setTimeout(loop, 55); }
      else if (deleting && ci > 0)      { ci--; setTimeout(loop, 25); }
      else {
        deleting = !deleting;
        if (!deleting) pi = (pi + 1) % phrases.length;
        setTimeout(loop, deleting ? 1400 : 500);
      }
    }
    loop();
  }

  // Count up
  document.querySelectorAll('[data-count]').forEach(node => {
    const target = +node.getAttribute('data-count');
    let n = 0, step = Math.max(1, Math.round(target / 60));
    const t = setInterval(() => {
      n += step;
      if (n >= target) { n = target; clearInterval(t); }
      node.textContent = n.toLocaleString();
    }, 22);
  });

  // Nav: show dashboard link if logged in
  const navLogin = document.getElementById('nav-login');
  const navDash  = document.getElementById('nav-dash');
  if (CP.getToken()) {
    if (navLogin) navLogin.classList.add('hidden');
    if (navDash)  navDash.classList.remove('hidden');
  }
})();
