# Requirements — GIS Admin Prototype

Everything you need to install and run this project after cloning on a new machine.

**Repo:** https://github.com/ilyes-triki/GIS

---

## 1. System tools (install once)

| Tool | Version | Why | Install |
|------|---------|-----|---------|
| **Git** | 2.x+ | Clone and pull the repo | [git-scm.com](https://git-scm.com/) |
| **Node.js** | **20.x LTS** (tested on 20.20.2) | Next.js admin app | [nodejs.org](https://nodejs.org/) |
| **npm** | 10.x (ships with Node 20) | JavaScript dependencies | Included with Node |
| **Docker Desktop** | Latest stable | PostGIS + Grafana containers | [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) |

### Verify

```bash
git --version
node --version    # expect v20.x
npm --version
docker --version
docker compose version
```

On Windows, enable **WSL 2** for Docker Desktop if prompted. If Docker fails with a WSL error, run `wsl --update` and restart.

---

## 2. Clone the repo

```bash
git clone https://github.com/ilyes-triki/GIS.git
cd GIS
```

The app lives in `prototype/`. Root docs (`COMPANY_NEED.md`, `AGENT_PROMPT.md`) sit one level above.

---

## 3. App setup (required)

```bash
cd prototype
npm install
```

Create the local env file (not committed to Git):

```bash
cp .env.local.example .env.local
```

Or create `prototype/.env.local` manually:

```env
DATABASE_URL=postgresql://gis:gisdemo@localhost:5432/survey_gis
```

Start the database and Grafana:

```bash
docker compose up -d
```

Wait until PostGIS is healthy (~10–30 s on first boot; init SQL runs automatically).

Start the admin app:

```bash
npm run dev
```

### URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| Admin app | http://localhost:3000 | — |
| Grafana | http://localhost:3003 | `admin` / `admin` |
| PostGIS | `localhost:5432` | DB `survey_gis`, user `gis`, password `gisdemo` |

### Stop services

```bash
docker compose down          # keep data
docker compose down -v       # delete DB + Grafana volumes (fresh seed)
```

---

## 4. Node.js dependencies (installed via `npm install`)

These are listed in `prototype/package.json` — you do **not** install them manually.

**Runtime:** Next.js 14, React 18, TypeScript, Tailwind CSS, Leaflet, react-leaflet, Recharts, `pg` (PostgreSQL client)

**Dev:** ESLint, Playwright (screenshot scripts only)

---

## 5. Docker images (pulled automatically)

| Image | Purpose |
|-------|---------|
| `postgis/postgis:16-3.4` | PostgreSQL + PostGIS spatial extension |
| `grafana/grafana:11.5.2` | Ops dashboards |

First `docker compose up -d` downloads these images.

---

## 6. Optional — rebuild presentation assets

Only needed if you want to regenerate screenshots or PowerPoint files. **Not required** to run the demo.

### Python 3.10+

```bash
pip install python-pptx Pillow arabic-reshaper python-bidi lxml
```

Scripts in `prototype/presentation/`:

| Script | Purpose |
|--------|---------|
| `capture-screenshots.mjs` | Playwright screenshots of the running app |
| `recapture-grafana.mjs` | Grafana dashboard screenshot |
| `create-grafana-dashboard.mjs` | Push Grafana dashboard JSON via API |
| `crop_assets.py` | Crop screenshot regions |
| `build_pptx.py` | Build EN/AR `.pptx` decks |

Playwright browsers (one-time, from `prototype/`):

```bash
npx playwright install chromium
```

App + Docker must be running before capture scripts.

Pre-built decks are already in `prototype/presentation/`:

- `GIS_Admin_Prototype_EN_FINAL.pptx`
- `GIS_Admin_Prototype_AR_FINAL.pptx`

---

## 7. Optional desktop tools

| Tool | Use |
|------|-----|
| **QGIS** | Inspect GeoJSON in `prototype/mock/` |
| **VS Code / Cursor** | Edit TypeScript and SQL |

---

## 8. Troubleshooting

| Problem | Fix |
|---------|-----|
| Port **5432** in use | Stop local Postgres or change the port mapping in `docker-compose.yml` |
| Port **3000** in use | Run `npm run dev -- -p 3001` and open that port |
| Port **3003** in use | Change Grafana host port in `docker-compose.yml` |
| App can't connect to DB | Ensure `docker compose up -d` finished; check `.env.local` |
| Empty database | First boot only runs init SQL; use `docker compose down -v` then `up -d` to re-seed |
| `npm install` fails | Use Node 20.x; delete `node_modules` and retry |

---

## 9. Quick start checklist

```bash
git clone https://github.com/ilyes-triki/GIS.git
cd GIS/prototype
npm install
cp .env.local.example .env.local
docker compose up -d
npm run dev
```

Open http://localhost:3000
