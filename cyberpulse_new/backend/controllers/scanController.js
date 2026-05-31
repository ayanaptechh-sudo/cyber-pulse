const fs = require('fs');
const path = require('path');
const Scan = require('../models/Scan');

// ------- Malware detection engine -------
const DANGEROUS_EXT = ['.exe', '.bat', '.cmd', '.scr', '.vbs', '.ps1', '.dll', '.apk', '.jar', '.msi', '.com', '.cpl'];
const SUSPICIOUS_EXT = ['.js', '.py', '.sh', '.zip', '.rar', '.7z'];
const SAFE_EXT = ['.pdf', '.docx', '.txt', '.png', '.jpg', '.jpeg'];

const DANGEROUS_KEYWORDS = [
  'eval(', 'powershell -enc', 'powershell -e ', 'cmd.exe /c', 'CreateRemoteThread',
  'VirtualAlloc', 'WScript.Shell', 'Shell.Application', 'mimikatz', 'meterpreter',
  'reverse_tcp', 'bind_tcp', 'ransom', 'AES.encrypt', 'CryptEncrypt', 'wannacry',
  'bitcoin', 'btc wallet', 'keylogger', 'GetAsyncKeyState', 'SetWindowsHookEx',
  'document.write(unescape', 'String.fromCharCode(', 'atob(', 'base64,', 'subprocess.Popen',
  'os.system(', 'exec(', '__import__(', 'socket.connect', 'nc -e', 'wget http', 'curl http'
];

function entropy(buffer) {
  const map = new Array(256).fill(0);
  for (let i = 0; i < buffer.length; i++) map[buffer[i]]++;
  let h = 0;
  for (let i = 0; i < 256; i++) {
    if (!map[i]) continue;
    const p = map[i] / buffer.length;
    h -= p * Math.log2(p);
  }
  return h;
}

function analyzeFile(filePath, originalName, size) {
  const ext = path.extname(originalName).toLowerCase();
  let score = 0;
  const threats = [];

  if (DANGEROUS_EXT.includes(ext))       { score += 55; threats.push(`Dangerous executable extension (${ext})`); }
  else if (SUSPICIOUS_EXT.includes(ext)) { score += 20; threats.push(`Suspicious script/archive extension (${ext})`); }
  else if (!SAFE_EXT.includes(ext))      { score += 8;  threats.push(`Unrecognized extension (${ext || 'none'})`); }

  // size anomalies
  if (size > 50 * 1024 * 1024) { score += 10; threats.push('Unusually large file (>50MB)'); }
  if (size < 64)               { score += 15; threats.push('Suspiciously small file (<64 bytes)'); }

  // content scan (only first 1MB for safety)
  try {
    const buf = fs.readFileSync(filePath);
    const slice = buf.subarray(0, Math.min(buf.length, 1024 * 1024));
    const text = slice.toString('utf8');

    let keywordHits = 0;
    for (const kw of DANGEROUS_KEYWORDS) {
      if (text.toLowerCase().includes(kw.toLowerCase())) {
        keywordHits++;
        threats.push(`Dangerous keyword: "${kw}"`);
      }
    }
    score += Math.min(keywordHits * 12, 60);

    // obfuscation: long base64-looking blobs
    const b64 = text.match(/[A-Za-z0-9+/=]{200,}/g);
    if (b64) { score += 18; threats.push(`Possible base64 obfuscation (${b64.length} block(s))`); }
    const hexBlobs = text.match(/(?:\\x[0-9a-fA-F]{2}){20,}/g);
    if (hexBlobs) { score += 22; threats.push('Hex-escape obfuscation detected'); }

    // entropy on binary part
    const ent = entropy(slice);
    if (ent > 7.5 && DANGEROUS_EXT.includes(ext)) { score += 15; threats.push(`High entropy (${ent.toFixed(2)}) — likely packed/encrypted`); }
  } catch (_) { /* unreadable -> ignore */ }

  score = Math.max(0, Math.min(score, 100));

  let level = 'Safe', recommendation = 'No threats detected. File appears safe.';
  if (score >= 80)      { level = 'Critical Threat'; recommendation = 'DELETE this file immediately and run a full system scan.'; }
  else if (score >= 55) { level = 'Dangerous';       recommendation = 'Do not open this file. Quarantine recommended.'; }
  else if (score >= 25) { level = 'Medium Risk';     recommendation = 'Open in a sandbox / VM only after manual review.'; }

  if (threats.length === 0) threats.push('No suspicious indicators found');

  // Guess "malware family" for fun/realism
  let family = null;
  if (level !== 'Safe') {
    if (threats.some(t => /ransom|wannacry|AES.encrypt/i.test(t))) family = 'Ransomware.Generic';
    else if (threats.some(t => /keylogger|GetAsyncKeyState/i.test(t))) family = 'Spyware.Keylogger';
    else if (threats.some(t => /reverse_tcp|meterpreter|nc -e/i.test(t))) family = 'Trojan.Backdoor';
    else if (DANGEROUS_EXT.includes(ext)) family = 'Trojan.Generic';
    else family = 'Suspicious.Script';
    threats.unshift(family);
  }

  return { threatLevel: level, threatScore: score, detectedThreats: threats, recommendation };
}

// ------- Multer config -------
const multer = require('multer');
if (!fs.existsSync(path.join(__dirname, '..', 'uploads'))) {
  fs.mkdirSync(path.join(__dirname, '..', 'uploads'), { recursive: true });
}
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, Date.now() + '_' + safe);
  }
});
const ALLOWED = ['.exe', '.zip', '.apk', '.pdf', '.js', '.py', '.docx', '.bat', '.dll', '.txt', '.png', '.jpg', '.jpeg'];
exports.upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED.includes(ext)) return cb(new Error('File type not allowed: ' + ext));
    cb(null, true);
  }
});

// ------- Endpoints -------
exports.scanUpload = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const { path: fp, originalname, size, mimetype } = req.file;
    const result = analyzeFile(fp, originalname, size);

    const scan = await Scan.create({
      userId: req.user._id,
      filename: originalname,
      fileType: mimetype || path.extname(originalname),
      fileSize: size,
      ...result
    });

    // remove uploaded file after scan (privacy)
    try { fs.unlinkSync(fp); } catch (_) {}

    // emit live event
    const io = req.app.get('io');
    if (io) io.emit('scan:new', {
      id: scan._id, username: req.user.username,
      filename: scan.filename, threatLevel: scan.threatLevel, threatScore: scan.threatScore, scanDate: scan.scanDate
    });

    res.json({ scan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.history = async (req, res) => {
  const scans = await Scan.find({ userId: req.user._id }).sort({ scanDate: -1 }).limit(200);
  res.json({ scans });
};

exports.getOne = async (req, res) => {
  const scan = await Scan.findById(req.params.id);
  if (!scan) return res.status(404).json({ error: 'Scan not found' });
  if (String(scan.userId) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  res.json({ scan });
};
