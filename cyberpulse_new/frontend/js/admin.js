// Admin panel
(function () {
  CP.initTheme();
  if (!CP.requireAuth()) return;
  const user = CP.getUser();
  if (!user || user.role !== 'admin') {
    CP.toast('Admin access required', 'error');
    setTimeout(() => location.href = 'dashboard.html', 1200);
    return;
  }
  document.getElementById('user-name').textContent = user.username;
  document.getElementById('logout').addEventListener('click', e => { e.preventDefault(); CP.logout(); });
  document.getElementById('theme').addEventListener('click', () => CP.toggleTheme());

  function badgeClass(level) {
    return { 'Safe':'safe','Medium Risk':'medium','Dangerous':'danger','Critical Threat':'critical' }[level] || '';
  }
  function escapeHtml(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }

  async function loadAll() {
    try {
      const [stats, users, scans] = await Promise.all([
        CP.request('/admin/stats',  { auth: true }),
        CP.request('/admin/users',  { auth: true }),
        CP.request('/admin/scans',  { auth: true })
      ]);
      document.getElementById('s-users').textContent     = stats.users;
      document.getElementById('s-scans').textContent     = stats.totalScans;
      document.getElementById('s-threats').textContent   = stats.threats;
      document.getElementById('s-critical').textContent  = stats.byLevel.critical;

      const ut = document.getElementById('users-body');
      ut.innerHTML = users.users.map(u => `
        <tr>
          <td>${escapeHtml(u.username)}</td>
          <td>${escapeHtml(u.email)}</td>
          <td>${escapeHtml(u.role)}</td>
          <td>${u.banned ? '<span class="badge danger">Banned</span>' : '<span class="badge safe">Active</span>'}</td>
          <td>${new Date(u.createdAt).toLocaleDateString()}</td>
          <td>${u.role !== 'admin' ? `<button class="btn btn-danger" data-ban="${u._id}" style="padding:6px 12px;font-size:12px">Ban</button>` : ''}</td>
        </tr>`).join('') || '<tr><td colspan="6" class="muted center">No users.</td></tr>';

      ut.querySelectorAll('[data-ban]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Ban this user?')) return;
        try {
          await CP.request('/admin/user/' + b.dataset.ban, { method: 'DELETE', auth: true });
          CP.toast('User banned', 'ok'); loadAll();
        } catch (e) { CP.toast(e.message, 'error'); }
      }));

      const st = document.getElementById('scans-body');
      st.innerHTML = scans.scans.map(s => `
        <tr>
          <td>${escapeHtml(s.filename)}</td>
          <td>${escapeHtml(s.userId && s.userId.username)}</td>
          <td><span class="badge ${badgeClass(s.threatLevel)}">${s.threatLevel}</span></td>
          <td>${s.threatScore}</td>
          <td>${new Date(s.scanDate).toLocaleString()}</td>
          <td><button class="btn btn-danger" data-del="${s._id}" style="padding:6px 12px;font-size:12px">Delete</button></td>
        </tr>`).join('') || '<tr><td colspan="6" class="muted center">No scans.</td></tr>';

      st.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Delete this scan?')) return;
        try {
          await CP.request('/admin/scan/' + b.dataset.del, { method: 'DELETE', auth: true });
          CP.toast('Scan deleted', 'ok'); loadAll();
        } catch (e) { CP.toast(e.message, 'error'); }
      }));
    } catch (err) {
      CP.toast(err.message, 'error');
    }
  }

  loadAll();
  setInterval(loadAll, 20000);
})();
