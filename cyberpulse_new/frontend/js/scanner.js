// Scanner page
(function () {
  CP.initTheme();
  if (!CP.requireAuth()) return;

  const user = CP.getUser();
  if (user) document.getElementById('user-name').textContent = user.username;
  document.getElementById('logout').addEventListener('click', e => { e.preventDefault(); CP.logout(); });
  document.getElementById('theme').addEventListener('click', () => CP.toggleTheme());

  const dz       = document.getElementById('drop');
  const fileIn   = document.getElementById('file');
  const progress = document.getElementById('progress');
  const bar      = progress.querySelector('div');
  const log      = document.getElementById('log');
  const result   = document.getElementById('result');
  const radarBox = document.getElementById('radar-box');

  ['dragenter','dragover'].forEach(ev =>
    dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave','drop'].forEach(ev =>
    dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('click', () => fileIn.click());
  dz.addEventListener('drop', e => { if (e.dataTransfer.files[0]) handle(e.dataTransfer.files[0]); });
  fileIn.addEventListener('change', e => { if (e.target.files[0]) handle(e.target.files[0]); });

  function logLine(text, color) {
    const div = document.createElement('div');
    div.className = 'line';
    div.style.color = color || '';
    div.textContent = '> ' + text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  async function handle(file) {
    result.classList.add('hidden');
    log.innerHTML = '';
    radarBox.classList.remove('hidden');
    bar.style.width = '0%';

    const steps = [
      'Initializing scan engine...',
      `Indexing file: ${file.name}`,
      `Size: ${(file.size/1024).toFixed(1)} KB`,
      'Loading signature database...',
      'Checking file extension & MIME...',
      'Searching for obfuscated payloads...',
      'Running entropy analysis...',
      'Cross-referencing threat intelligence...',
      'Uploading to CyberPulse backend...'
    ];
    let i = 0;
    const tick = setInterval(() => {
      if (i < steps.length) { logLine(steps[i++]); bar.style.width = Math.min(85, +bar.style.width.replace('%','') + 8) + '%'; }
    }, 280);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const { scan } = await CP.request('/scan/upload', { method: 'POST', body: fd, auth: true, isForm: true });
      clearInterval(tick);
      bar.style.width = '100%';
      logLine('Scan complete ✓', '#00ffaa');
      radarBox.classList.add('hidden');
      showResult(scan);
    } catch (err) {
      clearInterval(tick);
      bar.style.width = '0%';
      logLine('Scan failed: ' + err.message, '#ff3d6b');
      CP.toast(err.message, 'error');
    }
  }

  function levelColor(level) {
    return {
      'Safe': 'var(--safe)',
      'Medium Risk': 'var(--warn)',
      'Dangerous': 'var(--danger)',
      'Critical Threat': 'var(--pink)'
    }[level] || 'var(--safe)';
  }
  function badgeClass(level) {
    return { 'Safe':'safe','Medium Risk':'medium','Dangerous':'danger','Critical Threat':'critical' }[level] || '';
  }
  function escapeHtml(s) { return String(s).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }

  function showResult(scan) {
    const color = levelColor(scan.threatLevel);
    result.innerHTML = `
      <h3 style="margin-bottom:8px">Scan Report</h3>
      <div class="muted" style="font-size:13px; margin-bottom:18px">${escapeHtml(scan.filename)} · ${(scan.fileSize/1024).toFixed(1)} KB · ${new Date(scan.scanDate).toLocaleString()}</div>

      <div class="row" style="gap:24px; align-items:flex-start; flex-wrap:wrap">
        <div class="score-meter" style="--score:${scan.threatScore}; --color:${color}">
          <div class="arc"></div>
          <div class="label"><b style="color:${color}">${scan.threatScore}</b><span>Threat Score</span></div>
        </div>

        <div style="flex:1; min-width: 260px">
          <div style="margin-bottom:10px">
            <span class="badge ${badgeClass(scan.threatLevel)}" style="font-size:13px">${scan.threatLevel}</span>
          </div>
          <p class="muted" style="font-size:14px; margin-bottom:10px"><b style="color:var(--text)">Recommendation:</b> ${escapeHtml(scan.recommendation)}</p>
          <h4 style="font-size:13px; color:var(--text-dim); letter-spacing:1px; text-transform:uppercase; margin: 14px 0 8px">Detected Indicators</h4>
          <ul class="threat-list">
            ${scan.detectedThreats.map(t => `<li>⚠ ${escapeHtml(t)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="result-actions" style="margin-top:20px">
        <button class="btn" id="dl-json">⬇ Download JSON Report</button>
        <button class="btn btn-ghost" id="dl-pdf">⬇ Download PDF Report</button>
        <a class="btn btn-ghost" href="dashboard.html">View Dashboard</a>
      </div>
    `;
    result.classList.remove('hidden');

    document.getElementById('dl-json').onclick = () => downloadJSON(scan);
    document.getElementById('dl-pdf').onclick  = () => downloadPDF(scan);
  }

  function downloadJSON(scan) {
    const blob = new Blob([JSON.stringify(scan, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `cyberpulse_${scan.filename}.json`);
  }
  function downloadPDF(scan) {
    // Minimal PDF (text-only) — no library needed
    const lines = [
      'CyberPulse — Scan Report',
      '------------------------------------',
      `File: ${scan.filename}`,
      `Size: ${(scan.fileSize/1024).toFixed(1)} KB`,
      `Date: ${new Date(scan.scanDate).toLocaleString()}`,
      `Threat Level: ${scan.threatLevel}`,
      `Threat Score: ${scan.threatScore}/100`,
      '',
      'Recommendation:',
      scan.recommendation,
      '',
      'Detected Indicators:',
      ...scan.detectedThreats.map(t => '  - ' + t)
    ];
    const pdf = buildSimplePDF(lines);
    triggerDownload(new Blob([pdf], { type: 'application/pdf' }), `cyberpulse_${scan.filename}.pdf`);
  }
  function triggerDownload(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  // Tiny zero-dependency PDF generator (single page, Helvetica, text only).
  function buildSimplePDF(lines) {
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    let content = 'BT /F1 12 Tf 50 780 Td 14 TL\n';
    lines.forEach((l, i) => {
      if (i === 0) content += `(${esc(l)}) Tj T*\n`;
      else content += `(${esc(l)}) ' \n`;
    });
    content += 'ET';
    const objects = [];
    objects.push('<< /Type /Catalog /Pages 2 0 R >>');
    objects.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>');
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    let pdf = '%PDF-1.4\n', offsets = [];
    objects.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i+1} 0 obj\n${o}\nendobj\n`; });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach(off => { pdf += String(off).padStart(10, '0') + ' 00000 n \n'; });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    return pdf;
  }
})();
