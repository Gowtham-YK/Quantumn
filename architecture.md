# PQC Migration Toolkit — System Architecture

## 1. Overview

**Post-Quantum Cryptography Migration Readiness & CryptoAgility Toolkit** is a passive, read-only platform that discovers cryptographic usage across code, certificates, VPN/SSH configs and firmware, assesses quantum exposure, and produces a phased migration plan to NIST-approved PQC algorithms — without touching production.

**Core principles:**
- **Passive-only** — scanners read files/handshakes, never write.
- **Transparency** — rule-based risk, no black-box ML.
- **Interoperability** — CycloneDX CBOM export.
- **Crypto-agility** — hybrid testing, rollback playbooks.

---

## 2. High-Level Architecture

```
                ┌─────────────────────────────────────────┐
                │           Presentation Layer             │
                │  React 18 + Tailwind + framer-motion    │
                │  Recharts • lucide-react • Context API  │
                └───────────────┬─────────────────────────┘
                                │ REST/JSON (CORS)
                ┌───────────────▼─────────────────────────┐
                │            API Layer (FastAPI)           │
                │  app/main.py • app/api/routes.py        │
                │  Pydantic schemas • CORS (3025→8025)    │
                └──────┬──────────┬──────────┬────────────┘
                       │          │          │
         ┌─────────────▼──┐ ┌─────▼─────┐ ┌──▼──────────┐
         │ Discovery      │ │ Assessment│ │ Planning    │
         │ app/scanners/  │ │ app/core/ │ │ app/core/   │
         │  code_scanner  │ │ risk_     │ │ recommendation│
         │  cert_scanner  │ │ engine    │ │ _engine     │
         │  vpn_scanner   │ │           │ │             │
         │  firmware_     │ └─────┬─────┘ └──┬──────────┘
         │  scanner       │       │          │
         └──────┬─────────┘       │          │
                │                 │          │
                └─────────────────┼──────────┘
                                  ▼
                ┌─────────────────────────────────┐
                │        Data & Stores             │
                │  inventory_store (in-memory)    │
                │  scan_history • SAMPLE_DATA_DIR │
                │  risk/roadmap computed on read  │
                └─────────────────────────────────┘
```

Ports: **Backend 8025**, **Frontend 3025** (see `app/core/config.py:7`, `frontend/package.json:14`).

---

## 3. Component Breakdown

### 3.1 Frontend — `frontend/src/`

| Path | Role |
|------|------|
| `App.js` | `ThemeProvider` (dark/light via `document.documentElement.classList`, `localStorage`), sidebar collapse state, `BrowserRouter` |
| `components/Sidebar.js` | Collapsible `w-64 ↔ 72px`, gradient logo, `useTheme` toggle, nav with active gradient |
| `pages/Dashboard.js` | Stat cards (stagger), pie/bar via Recharts, scan triggers |
| `pages/Inventory.js` | Search + type/risk filters, `table` with badges, CBOM export |
| `pages/RiskAssessment.js` | Heatmap, donut risk score, critical findings list |
| `pages/Migration.js` | 4-phase roadmap, progress bars, recommendation cards, summary |
| `pages/Benchmarks.js` | Metric switcher, bar chart, detail table, insights |
| `pages/Reports.js` | CBOM / roadmap / rollback export cards + JSON preview |
| `services/api.js` | `fetch` wrappers, `API_BASE_URL = http://localhost:8025` |
| `index.css` | CSS variables `:root`/`.dark`, mesh gradients, glass `.card`/`.stat-card`, keyframes `fadeIn/slideUp/pulseGlow` |
| `tailwind.config.js` | `quantum`, `cyber`, `risk` palettes, `animation` + `keyframes`, `darkMode: 'class'` |

Theme uses `var(--bg-primary)` etc. for instant dark/light switch without remount.

### 3.2 Backend — `backend/app/`

| Path | Role |
|------|------|
| `app/main.py` | FastAPI app, `CORSMiddleware` for `http://localhost:3025`, static mount for build |
| `app/core/config.py` | `Settings` (`HOST 0.0.0.0`, `PORT 8025`, `CORS_ORIGINS`, `SAMPLE_DATA_DIR`) |
| `app/models/schemas.py` | `CryptoAsset` (uuid id), `RiskLevel`, `AssetType`, `ScanResult`, `RiskAssessment`, `MigrationRecommendation`, `BenchmarkResult` |
| `app/core/risk_engine.py` | `calculate_risk_score` (algo severity × exposure), `assess_risk`, `get_risk_summary` |
| `app/core/recommendation_engine.py` | `ALGORITHM_REPLACEMENTS` map (`RSA → Hybrid X25519+ML-KEM-768`), `generate_recommendation`, `get_migration_roadmap`, `generate_rollback_plan` |
| `app/scanners/code_scanner.py` | Regex/keyword scan for `RSA/ECDSA/ECDH/AES/DES/MD5/SHA` across `.py/.java/.js/.go` |
| `app/scanners/cert_scanner.py` | `openssl x509 -text` parse, `ALGO_RISK_MAP` |
| `app/scanners/vpn_scanner.py` | `ovpn`, `sshd_config`, `ipsec` parsing for ciphers/KEX/MACs |
| `app/scanners/firmware_scanner.py` | `bytes` search for `OpenSSL/mbedTLS/wolfSSL` constants |
| `app/api/routes.py` | All REST endpoints, `PROJECT_ROOT` + `SAMPLE_DATA_DIR` resolution, in-memory `inventory_store`/`scan_history` |

### 3.3 Sample Data — `sample_data/`

| Dir | Content | Scanners |
|-----|---------|----------|
| `code/crypto_example.py` | RSA, ECDSA, MD5/SHA/AES examples | `code_scanner` |
| `vpn/server.ovpn`, `sshd_config` | `AES-128-CBC`, `SHA1`, `3DES`, `ChaCha20`, `KexAlgorithms` | `vpn_scanner` |
| `certs/` (optional) | `.pem/.crt` | `cert_scanner` |
| `firmware/` (optional) | `.bin` | `firmware_scanner` |

---

## 4. Data Flow

1. **Scan** `POST /api/scan {scan_type, target_path?}` → resolves via `_resolve_scan_path` (`routes.py:11`) → dispatches to scanner(s) → `CryptoAsset` list (uuid ids `schemas.py:23`) → stored in `inventory_store` → `ScanResult` + `scan_history` entry.
2. **Inventory** `GET /api/inventory` → dumps store.
3. **Risk** `GET /api/risk/summary|assessments|heatmap` → `risk_engine` computes severity/exposure on the fly.
4. **Planning** `GET /api/recommendations|migration/roadmap|migration/rollback/{asset_id}` → `recommendation_engine` maps current→PQC, groups by phase, builds rollback steps.
5. **Benchmarks** `GET /api/benchmarks` → static `BenchmarkResult` list (key gen/sign/verify sizes).
6. **Export** `POST /api/export/cbom` → CycloneDX 1.4 JSON; `POST /api/export/rollback-plans` → per-asset playbooks.
7. **UI** polls these via `services/api.js`, renders with Recharts, exports via Blob download.

---

## 5. API Reference

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Health |
| POST | `/api/scan` | Run scan (`code|certificate|vpn|firmware|all`) |
| GET | `/api/inventory` | List assets |
| GET | `/api/inventory/{asset_id}` | Single asset |
| GET | `/api/risk/summary` | Counts + score |
| GET | `/api/risk/assessments` | Per-asset assessments |
| GET | `/api/risk/heatmap` | Algo→count map |
| GET | `/api/recommendations` | PQC recommendations |
| GET | `/api/migration/roadmap` | Phases + timeline |
| GET | `/api/migration/rollback/{asset_id}` | Rollback plan |
| GET | `/api/benchmarks` | Perf numbers |
| GET | `/api/history` | Scan history |
| POST | `/api/export/cbom` | CBOM JSON |
| POST | `/api/export/rollback-plans` | All rollback plans |

Docs at `http://localhost:8025/docs` (Swagger).

---

## 6. Risk & Recommendation Logic

**Severity** (`risk_engine.py:10`):
```python
ALGORITHM_SEVERITY = {"RSA":1.0, "ECDSA":1.0, "DES":1.0, "AES-128":0.6, "SHA-256":0.4, "AES-256":0.1, ...}
EXPOSURE_WEIGHTS = {"internet-facing":1.0, "certificate":0.9, "vpn-config":0.8, ...}
score = severity * exposure * key_size_factor  # capped 1.0
```

**Buckets:** `≥0.7 critical`, `≥0.4 warning`, else `safe`.

**Recommendations** (`recommendation_engine.py:6`):
- `RSA/ECDSA/ECDH/DH → ML-KEM-768 (Kyber) + ML-DSA-65 (Dilithium) / SLH-DSA`
- `AES-128 → AES-256-GCM`
- `SHA-1 → SHA-384`, `3DES → AES-256-GCM`
- Phase `1` (agility) → `2` (hybrid) → `3` (full PQC) → `4` (decommission).

---

## 7. Security & Non-Functional

- **No write path** to scanned systems; rollback plans are generated YAML/JSON for manual review.
- **No secrets in repo** (`.gitignore` covers `.env`, keys, `node_modules`).
- **Stateless store** — in-memory for hackathon; swap to PostgreSQL/Mongo by replacing `inventory_store`.
- **Performance** — scanners O(n) regex over files <10MB, benchmarks static.
- **Theming** — CSS variables enable <400ms dark/light transition, `prefers-reduced-motion` supported.

---

## 8. Deployment & Run

```
backend/  → pip install -r requirements.txt → python -m uvicorn app.main:app --host 0.0.0.0 --port 8025 --reload
frontend/ → npm install → npm start (PORT=3025)  or npm run build → serve -s build
```

`start.bat` launches both. Ports fixed per `design.md:11`.

---

## 9. Future Extensions

- Persistent CBOM store + Neo4j for dependency graph.
- liboqs/OQS-provider Docker for live hybrid TLS handshake demo.
- CycloneDX CBOM ingestion + SBOM correlation.
- Auth/RBAC, scan scheduling, PDF reporting via ReportLab.

---

## 10. Related Docs

- `plan.md` — execution plan, module priority, demo script
- `design.md` — Quantum Spectrum palette, glassmorphism, motion system
- `README.md` — quick start
