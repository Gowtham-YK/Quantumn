# Post-Quantum Cryptography Migration Readiness & CryptoAgility Toolkit

> Discover cryptographic usage in code, certificates, VPNs & firmware → assess quantum exposure → plan phased migration to NIST-approved PQC — **passive, read-only, never touches production.**

A hackathon-ready toolkit with a modern quantum-themed UI (dark/light, collapsible sidebar, glassmorphism + framer-motion) and a FastAPI backend with 4 scanners, risk engine, recommendation engine, benchmarks and CBOM export.

---

## Working Demo

> **Note:** `light.png` = **Dashboard after `Run Full Scan` in light mode with sidebar collapsed**. All other screenshots are **dark mode with sidebar expanded**.

### Dashboard — Light Mode (Collapsed Sidebar, After Full Scan)
![Dashboard — Light Mode Collapsed](assets/light.png)
*45 assets discovered — total, critical, warning, safe counts, risk pie + scan history, quick actions. Sidebar is collapsed (72px icons-only) via the chevron under “PQC Toolkit”.*

### Dashboard — Dark Mode (Expanded)
![Dashboard — Dark Mode](assets/dashboard.png)
*Same dashboard in default dark “Deep Space” theme with expanded sidebar — attention to the indigo→violet→cyan gradients and glow.*

### Crypto Inventory
![Crypto Inventory](assets/crypto.png)
*Search + filter by type/risk, CBOM export. Shows algorithm, key size, location, risk badge. Dark mode, sidebar expanded.*

### Risk Assessment
![Risk Assessment](assets/risk.png)
*Quantum-broken / weakened / safe counts, bar chart by algorithm, animated donut risk score, critical findings with Shor/Grover threats.*

### Migration Planner
![Migration Planner](assets/migration.png)
*4-phase roadmap (Inventory → Hybrid → Full PQC → Decommission), selectable phase cards with progress, per-asset `RSA → ML-KEM-768` recommendations + rollback.*

### Performance Benchmarks
![Performance Benchmarks](assets/performance.png)
*Classical vs PQC vs hybrid comparison — key-gen time / key size / sig / ciphertext, table + insights (e.g., ML-KEM-768 best balance).*

### Reports & Export
![Reports & Export](assets/reports.png)
*CycloneDX CBOM, migration roadmap, and rollback playbooks — one-click JSON download + live preview. Glass cards, gradient CTAs.*

---

## Features

- **Crypto Discovery** — regex/AST + `openssl` + config parsers for `RSA/ECDSA/ECDH/DH/AES/DES/MD5/SHA` in `.py/.java/.js/.go`, X.509, OpenVPN/IPsec/SSH, firmware strings
- **Risk Assessment** — centralized algorithm-family classification, consistent inventory/risk/CBOM labels, heatmap, and `0–1` exposure score
- **Migration Planner** — `ALGORITHM_REPLACEMENTS` map (`RSA → Hybrid X25519+ML-KEM-768`, `ECDSA → ML-DSA-65`), phased roadmap + per-asset rollback playbook (canary, checks, revert)
- **Performance Benchmarks** — illustrative reference figures for `RSA-2048`, `ECDSA-P256`, `ML-KEM-768`, `ML-DSA-65`, `SLH-DSA`, and hybrid `X25519+ML-KEM`; these are not local measurements
- **Reports & Export** — CycloneDX 1.4 CBOM, roadmap JSON, rollback JSON
- **UI Polish** — Quantum Spectrum palette, dark/light toggle (persisted), collapsible sidebar, glassmorphism, `fadeIn/slideUp/stagger` animations

---

## Tech Stack

| Layer | Technology | Key Files |
|-------|------------|-----------|
| Backend | **Python FastAPI**, Pydantic, Uvicorn, `cryptography` | `backend/app/main.py`, `api/routes.py`, `core/*`, `scanners/*` |
| Frontend | **React 18**, **Tailwind CSS**, **framer-motion**, Recharts, lucide-react | `frontend/src/App.js`, `components/Sidebar.js`, `pages/*`, `services/api.js` |
| Styling | CSS variables `:root`/`.dark`, mesh gradients, glass cards | `index.css`, `tailwind.config.js` |
| Data | In-memory `inventory_store` + `sample_data/` | `sample_data/code`, `vpn`, `certs`, `firmware` |

**Ports:** Backend **8025** · Frontend **3025** (`backend/app/core/config.py:7`, `frontend/package.json:14`)

---

## Run Instructions

### Prerequisites
- **Python** 3.10+ (tested 3.12) — `python --version`
- **Node.js** 16+ — `node --version` + `npm --version`
- Git (optional), modern browser

### 1. Clone / Unzip
```bash
git clone <repo-url>
cd SOAIDEATHON-S25
# or unzip the submission and cd into it
```

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
# verify
python -c "from app.main import app; print('backend ok')"
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
# verify build
npm run build
```

### 4. Run — Option A: One-Click (Windows)
```bash
# from project root
start.bat
# opens two minimized terminals: backend on 8025, frontend on 3025
```

### 4. Run — Option B: Manual (any OS)

**Terminal 1 — Backend (8025):**
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8025 --reload
# health: http://localhost:8025/  → {"message":"PQC Migration Toolkit API","version":"1.0.0"}
# docs:  http://localhost:8025/docs
```

**Terminal 2 — Frontend (3025):**
```bash
cd frontend
npm start
# or: PORT=3025 npm start  (Linux/Mac)
# wait 20–35s for “Compiled successfully”
# open http://localhost:3025 — title should be “PQC Toolkit — Quantum-Safe Migration” and favicon is the shield
```

### 5. Verify End-to-End
```bash
# in a third terminal
curl -X POST http://localhost:8025/api/scan -H "Content-Type: application/json" -d '{"scan_type":"all"}'
curl http://localhost:8025/api/inventory
curl http://localhost:8025/api/risk/summary
# frontend: click “Run Full Scan” on Dashboard → counts should go to ~45
```

### Troubleshooting
- **Port in use:** `Get-NetTCPConnection -LocalPort 8025 -State Listen` (Win) / `lsof -i :8025` (Mac/Linux) → kill `python`/`node`
- **CORS:** backend allows `http://localhost:3025` (`app/core/config.py`); keep ports as specified
- **Favicon still React:** hard refresh `Ctrl+Shift+R` (or clear cache)
- **Title still “React App”:** ensure `frontend/public/index.html:26` is `PQC Toolkit — Quantum-Safe Migration` (already fixed)
- **Build warning `filterAssets`:** harmless `react-hooks/exhaustive-deps`, ignored for hackathon

### Stop
```bash
# close the two terminals, or:
# Windows: taskkill /F /IM python.exe & taskkill /F /IM node.exe
# Linux/Mac: pkill -f uvicorn; pkill -f react-scripts
```

---

## How to Use the UI / Project

### 1. Sidebar — Navigation, Collapse, Theme
- **Navigation:** `Dashboard` (overview) · `Crypto Inventory` · `Risk Assessment` · `Migration Planner` · `Benchmarks` · `Reports & Export` — active route glows indigo→violet.
- **Collapse:** Click the **chevron** at the top-right of the sidebar (under “PQC Toolkit”). Expanded `256px` ↔ collapsed `72px` (icons-only, hover shows tooltip). State persists in `localStorage`.
- **Theme:** Bottom toggle **Dark / Light** (Moon/Sun) — switches CSS variables (`index.css:6`) + `document.documentElement.classList`, persisted as `pqc-theme`. Light is `slate-50`/white, dark is `050A1F`/`0F172A` with mesh gradients.

### 2. Dashboard — Start Here
1. Land on **Dashboard** (`/`).
2. See 4 stat cards: **Total Assets**, **Critical (Shor-breakable)**, **Warning (Grover-weakened)**, **Safe**.
3. Click **Run Full Scan** (gradient button, top-right) — scans `sample_data/` (code+vpn+certs+firmware) → `45` assets. Or use quick-action cards to scan one type: `Scan Source Code`, `Scan Certificates`, `Scan VPN Configs`, `Scan Firmware`.
4. Watch **Risk Distribution** pie and **Scan History** bar animate in.
5. Light-mode collapsed view is exactly `assets/light.png` — try toggling theme + collapsing before scanning to reproduce.

### 3. Crypto Inventory — Explore Findings
- **Search:** by name/algorithm/location (e.g., `RSA`, `server.ovpn`).
- **Filters:** `All Types` / `certificate` / `code` / `vpn` / `config` / `firmware` and `All Risk` / `critical` / `warning` / `safe`.
- **Table:** `Name` (e.g., `RSA in crypto_example.py`) · `Algorithm` (mono badge) · `Key Size` · `Type` · `Risk` (glowing badge) · `Location`.
- **Export:** **Export CBOM** → downloads `pqc-cbom.json` (CycloneDX) — see Reports for preview.

### 4. Risk Assessment — Understand Exposure
- Top 3 stat cards explain **Quantum-Broken** vs **Weakened** vs **Safe**.
- **Risk by Algorithm** vertical bar (color-coded).
- **Risk Score** donut animates `strokeDasharray` from `0 → score*283`; caption changes (`High exposure — act now` etc.).
- **Critical Findings** list shows `quantum_threat` + `Impact`.

### 5. Migration Planner — Plan the Fix
- Top **Roadmap** 4 phases — click a phase card (e.g., **Phase 2: Hybrid Deployment**) to filter.
- Center list shows `current → recommended` (e.g., `RSA-2048 → Hybrid X25519+ML-KEM-768`) with `HIGH/MEDIUM/LOW` + `effort`.
- Right **Summary** shows total/high-priority/estimated timeline + phase breakdown.
- **Export Plan** → `migration-plan.json` rollback playbooks.

### 6. Benchmarks — Compare Performance
- Top toggle: **Key Gen Time** / **Key Size** / **Signature Size** / **Ciphertext** — bar chart updates with animated `Cell` colors.
- Bottom: **Algorithm Details** table + **Key Insights** (fastest, smallest, hybrid overhead `~0.03ms`, recommendation `ML-KEM-768`).

### 7. Reports & Export — Download & Preview
- Three glass cards: **CBOM Export**, **Migration Roadmap**, **Rollback Plans** — clicking triggers download + sets live **Report Preview** (JSON `max-h-[380px]` scrolled).
- **About** explains CBOM vs rollback contents.

### 8. API for Automation
- Use `http://localhost:8025/docs` (Swagger) to try `POST /api/scan`, `GET /api/risk/summary`, `POST /api/export/cbom` etc. Good for CI/CD integration.
- Sample data is in `sample_data/` — add your own `.py`/`.ovpn`/`sshd_config`/`.pem` files and re-scan.

### Tips
- All scans are **passive** — no files are modified.
- Inventory is **in-memory** — restart backend to clear, then re-scan.
- For best demo: start in **dark mode expanded**, then toggle to **light collapsed** and click **Run Full Scan** to recreate `light.png`.

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/scan` | POST | Run scan (`code`/`certificate`/`vpn`/`firmware`/`all`, optional `target_path`) |
| `/api/inventory` | GET | List all assets |
| `/api/risk/summary` | GET | Counts + `risk_score` |
| `/api/risk/assessments` | GET | Per-asset assessments |
| `/api/risk/heatmap` | GET | Algo → count map |
| `/api/recommendations` | GET | PQC recommendations |
| `/api/migration/roadmap` | GET | Phases + timeline |
| `/api/benchmarks` | GET | Perf numbers |
| `/api/export/cbom` | POST | CycloneDX CBOM |
| `/api/export/rollback-plans` | POST | All rollback plans |

---

## Sample Data

| Dir | Example | Scanned By |
|-----|---------|------------|
| `code/crypto_example.py` | `RSA.generate(2048)`, `ECDSA`, `hashlib.md5`, `AES.new` | `code_scanner.py` |
| `vpn/server.ovpn` | `cipher AES-128-CBC`, `auth SHA1`, `dh dh2048.pem` | `vpn_scanner.py` |
| `vpn/sshd_config` | `Ciphers aes128-cbc`, `KexAlgorithms ecdh-sha2-nistp256` | `vpn_scanner.py` |
| `certs/` | `.pem/.crt` (add your own) | `cert_scanner.py` |
| `firmware/` | `.bin` with `OpenSSL` strings | `firmware_scanner.py` |

---

## Project Structure

```
SOAIDEATHON-S25/
├── assets/               # demo screenshots (light.png = after scan, light collapsed)
├── backend/app/
│   ├── main.py           # FastAPI + CORS 3025
│   ├── api/routes.py     # REST + PROJECT_ROOT/SAMPLE_DATA_DIR resolution
│   ├── core/             # config, risk_engine, recommendation_engine
│   ├── models/schemas.py # CryptoAsset (uuid), RiskLevel, etc.
│   └── scanners/         # code/cert/vpn/firmware
├── frontend/src/
│   ├── App.js            # ThemeProvider + collapse + Router
│   ├── components/Sidebar.js
│   ├── pages/            # Dashboard, Inventory, Risk, Migration, Benchmarks, Reports
│   └── services/api.js   # fetch wrappers (localhost:8025)
├── sample_data/
├── plan.md design.md architecture.md  # docs (kept via .gitignore !)
└── start.bat
```

---

## Design & Architecture

- **design.md** — Quantum Spectrum palette, glassmorphism, motion system (`fadeIn/slideUp/stagger`)
- **architecture.md** — layers, data flow, risk logic, deployment

---

## License

MIT — see `LICENSE`



## QuantumSafe Python repository scanning (project extension)

The Dashboard now supports uploading a Python repository as a ZIP using **Upload Python ZIP**. The API validates the archive, rejects unsafe paths, enforces compressed/uncompressed size and file-count limits, extracts only source/config text files into a temporary directory, and scans `.py` files without executing them. Upload endpoint: `POST /api/scan/upload` (multipart field: `file`).

The Python scanner inventories RSA, ECDSA, ECDH, X25519, Ed25519, DH, DSA, AES-128/256, DES, MD5, SHA-1 and SHA-256. It uses the built-in syntax parsing/context pass and regex normalization; if Semgrep is installed, the local rules in `backend/rules/pqc-python.yml` are also invoked as a supplemental analysis pass. The built-in scanner remains available when Semgrep is not installed.

### Run locally
1. Install Python 3.10+ and Node.js 18+.
2. In `backend`: `python -m venv .venv` then activate it, then `pip install -r requirements.txt`. Semgrep is optional; omit its install if you prefer the fallback scanner.
3. In `frontend`: `npm install`.
4. Start backend from `backend`: `python -m uvicorn app.main:app --reload --port 8025`.
5. Start frontend from `frontend`: `npm start` (configured proxy points to port 8025; CRA may choose 3000 unless `PORT=3025` is set).
6. Open the frontend and upload a ZIP containing your Python source tree. API docs: `http://localhost:8025/docs`.

### Synthetic evaluation fixture
`sample_data/quantumsafe_synthetic/` contains vulnerable and clean Python examples plus `GROUND_TRUTH.md`. It is a small functional test fixture, not a performance benchmark or a comprehensive labelled corpus.

### Important scope notes
- Uploaded code is never imported or executed.
- Findings are heuristic inventory signals and require human review; comments and unusual wrappers may still cause false positives/negatives.
- Semgrep is optional and the current adapter keeps normalized findings from the built-in scanner; Semgrep output is supplemental, not yet a separately scored rule result set.
- Existing benchmark figures are illustrative values from the original toolkit, not measurements performed on the current machine.
- In-memory inventory/history are cleared when the API process restarts.


## Latest fixes

See [FIXES_AND_VALIDATION.md](FIXES_AND_VALIDATION.md) for the risk-classification, scanner deduplication, migration roadmap, benchmark provenance, and validation details in this build.
