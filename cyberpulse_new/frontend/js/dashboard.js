// Dashboard
(function () {
  CP.initTheme();
  if (!CP.requireAuth()) return;

  const user = CP.getUser();
  if (user) document.getElementById('user-name').textContent = user.username;

  async function load() {
    try {
      const { scans } = await CP.request('/scan/history', { auth: true });
      render(scans);
    } catch (err) {
      CP.toast(err.message, 'error');
      if (/token/i.test(err.message)) { CP.clearAuth(); location.href = 'login.html'; }
    }
  }

  function render(scans) {
    const total = scans.length;
    const threats = scans.filter(s => s.threatLevel !== 'Safe').length;
    const safe = scans.filter(s => s.threatLevel === 'Safe').length;
    const critical = scans.filter(s => s.threatLevel === 'Critical Threat').length;

    document.getElementById('kpi-total').textContent    = total;
    document.getElementById('kpi-threats').textContent  = threats;
    document.getElementById('kpi-safe').textContent     = safe;
    document.getElementById('kpi-critical').textContent = critical;

    // Recent table
    const tbody = document.getElementById('recent-body');
    tbody.innerHTML = '';
    scans.slice(0, 10).forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(s.filename)}</td>
        <td>${formatBytes(s.fileSize)}</td>
        <td><span class="badge ${badgeClass(s.threatLevel)}">${s.threatLevel}</span></td>
        <td>${s.threatScore}</td>
        <td>${new Date(s.scanDate).toLocaleString()}</td>`;
      tbody.appendChild(tr);
    });
    if (!scans.length) tbody.innerHTML = '<tr><td colspan="5" class="muted center">No scans yet — head to the Scanner to upload your first file.</td></tr>';

    // Chart — last 7 days
    const chart = document.getElementById('chart');
    chart.innerHTML = '';
    const buckets = Array(7).fill(0);
    const now = Date.now();
    scans.forEach(s => {
      const d = Math.floor((now - new Date(s.scanDate).getTime()) / 86400000);
      if (d >= 0 && d < 7) buckets[6 - d]++;
    });
    const max = Math.max(...buckets, 1);
    const days = ['6d','5d','4d','3d','2d','1d','today'];
    buckets.forEach((v, i) => {
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.height = (8 + (v / max) * 92) + '%';
      bar.innerHTML = `<span>${v}</span>`;
      bar.title = days[i] + ': ' + v + ' scans';
      chart.appendChild(bar);
    });

    // Donut
    const donut = document.getElementById('donut');
    if (donut) {
      const med = scans.filter(s => s.threatLevel === 'Medium Risk').length;
      const dan = scans.filter(s => s.threatLevel === 'Dangerous').length;
      const crit = critical;
      const t = total || 1;
      const safePct = Math.round((safe/t)*100);
      const medPct  = Math.round((med/t)*100);
      const danPct  = Math.round((dan/t)*100);
      donut.style.background = `conic-gradient(
        var(--safe) 0 ${safePct}%,
        var(--warn) ${safePct}% ${safePct+medPct}%,
        var(--danger) ${safePct+medPct}% ${safePct+medPct+danPct}%,
        var(--critical) ${safePct+medPct+danPct}% 100%)`;
      document.getElementById('donut-center').innerHTML = `<div class="center"><b style="font-size:22px">${safePct}%</b><div class="muted" style="font-size:11px">Safe</div></div>`;
    }
  }

  function badgeClass(level) {
    if (level === 'Safe') return 'safe';
    if (level === 'Medium Risk') return 'medium';
    if (level === 'Dangerous') return 'danger';
    if (level === 'Critical Threat') return 'critical';
    return '';
  }
  function formatBytes(n) {
    if (!n) return '-';
    if (n < 1024) return n + ' B';
    if (n < 1024*1024) return (n/1024).toFixed(1) + ' KB';
    return (n/1024/1024).toFixed(2) + ' MB';
  }
  function escapeHtml(s) { return String(s).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }

  // Live feed via socket.io (optional, falls back gracefully)
  try {
    const s = io();
    const feed = document.getElementById('feed');
    s.on('scan:new', ev => {
      const div = document.createElement('div');
      div.className = 'feed-item';
      div.innerHTML = `<span>🛰️ <b>${escapeHtml(ev.username)}</b> scanned <span class="code">${escapeHtml(ev.filename)}</span></span>
                       <span class="badge ${badgeClass(ev.threatLevel)}">${ev.threatLevel}</span>`;
      feed.prepend(div);
      while (feed.children.length > 20) feed.removeChild(feed.lastChild);
      load();
    });
  } catch (_) {}

  // logout + theme
  document.getElementById('logout').addEventListener('click', e => { e.preventDefault(); CP.logout(); });
  document.getElementById('theme').addEventListener('click', () => CP.toggleTheme());

  load();
  setInterval(load, 30000);
})();
