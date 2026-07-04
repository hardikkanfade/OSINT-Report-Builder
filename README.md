# Personal OSINT Report Builder

A full-stack web application that discovers your digital attack surface by aggregating publicly available information across **13 core data sources** and **50+ social platforms**.

## 🚀 Quick Start

### 1. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Configure API Keys (Optional but Recommended)

```bash
cd backend
copy .env.example .env
# Open .env and add your API keys
```

| Key | Source | Tier |
|-----|--------|------|
| `HIBP_API_KEY` | haveibeenpwned.com/API/Key | $3.50/month |
| `GOOGLE_API_KEY` + `GOOGLE_SEARCH_ENGINE_ID` | console.cloud.google.com | Free 100/day |
| `HUNTER_API_KEY` | hunter.io | Free 25/month |
| `SHODAN_API_KEY` | shodan.io | Free account |
| `EMAILREP_API_KEY` | emailrep.io | Free 1000/day |
| `GITHUB_TOKEN` | github.com/settings/tokens | Free |

> **Note:** The tool works without any API keys! HIBP, Google, and Shodan will return limited results, but 10+ other sources are completely free.

### 3. Start the Backend

```bash
cd backend
npm run dev
# → API running at http://localhost:5000
# → Health check: http://localhost:5000/health
```

### 4. Start the Frontend

```bash
cd frontend
npm run dev
# → UI running at http://localhost:3000
```

## 📊 Data Sources

| Source | Category | API Key Required |
|--------|----------|-----------------|
| HaveIBeenPwned v3 | Breach Databases | Yes ($3.50/mo) |
| EmailRep.io | Email Intelligence | No (free tier) |
| Gravatar | Identity & Profiles | No |
| GitHub (email search) | Developer Platforms | No |
| GitHub (profile) | Developer Platforms | No |
| Google Custom Search | Web Presence | Yes (free tier) |
| Username Probe (50 platforms) | Social Media | No |
| Paste Site Search (psbdmp.ws) | Dark Web & Paste Sites | No |
| Certificate Transparency (crt.sh) | Domain & Infrastructure | No |
| WHOIS / RDAP | Domain & Infrastructure | No |
| Wayback Machine | Historical Data | No |
| Hunter.io | Email Intelligence | Yes (free tier) |
| Shodan | Infrastructure | Yes (free) |

## 🏗️ Architecture

```
osint-report-builder/
├── backend/
│   └── src/
│       ├── index.js              # Express server entry point
│       ├── config/
│       │   └── constants.js      # All constants, platforms, remediation
│       ├── routes/
│       │   └── scan.js           # POST /api/scan, GET /api/scan/sources
│       ├── services/
│       │   ├── hibp.js           # HaveIBeenPwned v3 + k-anon password
│       │   ├── github.js         # GitHub commit & profile search
│       │   ├── google.js         # Google Custom Search (4 queries)
│       │   ├── whoisService.js   # RDAP JSON lookup
│       │   ├── certTransparency.js # crt.sh subdomain discovery
│       │   ├── gravatar.js       # MD5 email → Gravatar
│       │   ├── emailrep.js       # EmailRep.io reputation
│       │   ├── pastebin.js       # psbdmp.ws paste search
│       │   ├── wayback.js        # Wayback Machine CDX API
│       │   ├── hunterShodan.js   # Hunter.io + Shodan
│       │   ├── usernameProbe.js  # 50-platform Sherlock-style probe
│       │   ├── aggregator.js     # Risk scoring & deduplication
│       │   ├── reportGenerator.js# HTML report template
│       │   └── caching.js        # In-memory cache with TTL
│       ├── middleware/
│       │   └── rateLimit.js      # 5 scans/hour/IP
│       └── utils/
│           ├── logger.js         # Winston logger
│           ├── validators.js     # Input validation & sanitization
│           └── errors.js         # Custom error classes
└── frontend/
    ├── app/
    │   ├── layout.js             # Root layout + SEO metadata
    │   ├── page.js               # Landing page
    │   ├── globals.css           # Full dark cyberpunk design system
    │   └── scan/
    │       └── page.js           # Scan page state machine
    └── components/
        ├── ScanForm.js           # Input form with validation
        ├── ScanProgress.js       # Animated scan progress tracker
        └── ReportViewer.js       # Tabbed report with all finding types
```

## ⚠️ Legal & Ethical Use

- **For personal use only** — scan only your own information
- Scans are rate-limited to **5 per hour per IP**
- All data queried is publicly available
- Usage must comply with the Terms of Service of each queried API
- Do not use to scan other individuals without their explicit consent

## 🛡️ Privacy

- No personal data is permanently stored on the server
- Results are cached in-memory for 24 hours to reduce API usage, then expire automatically
- Logs contain email addresses (for debugging) — review `/backend/logs/` if concerned
