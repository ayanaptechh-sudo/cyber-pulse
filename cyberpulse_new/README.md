# CyberPulse 🛡️

**CyberPulse** is a next-generation cybersecurity SaaS platform that detects viruses, malware, ransomware, spyware, trojans, and hidden threats from uploaded files in real time.

Built with **pure HTML5, CSS3, and Vanilla JavaScript** on the frontend, and **Node.js + Express + MongoDB** on the backend. No React, no Tailwind, no frameworks.

---

## ✨ Features

- 🎨 Futuristic cyberpunk UI with neon glow, glassmorphism, animated cyber grid, particle background
- 🔐 JWT authentication (register / login / profile) with bcrypt password hashing
- 📤 Drag & drop file scanner with real-time AI scan animation and radar effect
- 🧪 Malware detection engine (suspicious extensions, dangerous keywords, obfuscation, entropy)
- 📊 Live user dashboard: total scans, threats, safe files, animated charts, recent activity
- 🛠️ Admin panel: user management, file management, threat analytics, ban users
- 🌗 Dark / light mode toggle
- 📄 Downloadable PDF/JSON scan reports
- 🛡️ Helmet, CORS, rate limiting, input sanitization, secure uploads

---

## 📁 Folder Structure

```
CyberPulse/
├── frontend/
│   ├── index.html         # Landing page
│   ├── login.html
│   ├── signup.html
│   ├── dashboard.html     # User dashboard
│   ├── scanner.html       # File scanner
│   ├── admin.html         # Admin panel
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── landing.js
│   │   ├── dashboard.js
│   │   ├── scanner.js
│   │   ├── admin.js
│   │   └── particles.js
│   └── assets/
├── backend/
│   ├── server.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── scan.js
│   │   └── admin.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── scanController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── admin.js
│   ├── models/
│   │   ├── User.js
│   │   └── Scan.js
│   ├── sockets/
│   │   └── index.js
│   ├── uploads/
│   └── malware/
│       └── scanner.py     # (optional) Python advanced scanner
├── package.json
├── .env.example
└── README.md
```

---

## 🚀 Installation

### 1. Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017/cyberpulse`) or a MongoDB Atlas URI

### 2. Install dependencies

```bash
cd CyberPulse
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# edit .env and set MONGO_URI, JWT_SECRET, PORT
```

### 4. Run the backend

```bash
npm start
```

The server runs on `http://localhost:5000` and **also serves the frontend statically**, so just open:

```
http://localhost:5000
```

Alternatively you can open `frontend/index.html` directly with VS Code Live Server — the frontend will hit `http://localhost:5000/api`.

### 5. Create an admin

Register a normal account, then in Mongo run:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

Visit `/admin.html` while logged in.

---

## 🔌 API Endpoints

### Auth
- `POST /api/auth/register` — `{ username, email, password }`
- `POST /api/auth/login` — `{ email, password }`
- `GET  /api/auth/profile` — Bearer token

### Scan
- `POST /api/scan/upload` — multipart `file`
- `GET  /api/scan/history`
- `GET  /api/scan/:id`

### Admin (role=admin)
- `GET    /api/admin/users`
- `DELETE /api/admin/user/:id`
- `GET    /api/admin/stats`
- `GET    /api/admin/scans`
- `DELETE /api/admin/scan/:id`

---

## 🧬 Malware Detection

The engine inspects:
- File extension against a danger list (`.exe .bat .vbs .scr .js .apk .dll ...`)
- Dangerous keywords inside text-like files (`eval`, `powershell -enc`, `CreateRemoteThread`, `ransom`, ...)
- Obfuscation indicators (long base64 blobs, hex-only blocks, `\x` escapes)
- File size anomalies & entropy
- Known fake-signature patterns

Output:
```json
{
  "threatLevel": "Critical Threat",
  "threatScore": 92,
  "detectedThreats": ["Trojan.Generic", "Obfuscated JS"],
  "recommendation": "Delete this file immediately and run a full system scan."
}
```

---

## 🛡️ Security
JWT, bcrypt (10 rounds), Helmet, CORS, express-rate-limit, mongo-sanitize, multer file-size & MIME validation.

---

## 📜 License
MIT © CyberPulse
