# Stack — GIS Admin Prototype

Quick reference for running and explaining this interview demo.

## Runtime

| Item | Version / note |
|------|----------------|
| Node.js | **20.x** (tested with 20.20.2) |
| npm | 10.x |
| OS | Windows / macOS / Linux |

## Prototype stack (what this app uses)

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js 14** (App Router) | Fast React scaffolding, easy `npm run dev` |
| UI | **React 18** + **TypeScript** | Typed components, matches web background |
| Styling | **Tailwind CSS** | Speed for a 2-day demo |
| Map | **Leaflet** + **react-leaflet v4** | Lightweight browser maps; works with GeoJSON |
| Charts | **Recharts** | Simple pie/bar charts for status & variations |
| Data | **PostGIS** (Docker) + optional `mock/*.geojson` | Live spatial DB; GeoJSON file kept for QGIS experiments |
| DB client | **pg** (node-postgres) | Next.js API routes query Postgres |
| Auth | **None** | Straight to admin dashboard |

## How to run locally

```bash
cd "GIS dev/prototype"
docker compose up -d
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Tabs:

- **Dashboard** — map / stats / log / variations (reads PostGIS)
- **Database tables** — live SQL rows, editable

Other scripts:

- `npm run build` — production build check
- `npm run lint` — ESLint

## Project layout (important folders)

```text
prototype/
├── mock/                  # Static GeoJSON for optional tools later
├── src/
│   ├── app/               # Next.js routes + global CSS
│   ├── components/        # Dashboard UI (map, charts, log, variations)
│   ├── context/           # Client store + fake realtime updates
│   ├── data/              # Seed GeoJSON + variation history
│   └── types/             # Shared TypeScript types
├── STACK.md               # This file
├── EXPLANATIONS.md        # GIS terms + how each module works
└── DEMO_SCRIPT.md         # What to click in the interview
```

## Optional tools (not required for the demo)

- **Grafana OSS** — ops metrics / simple Geomap markers only; not a drone/LiDAR viewer
- **QGIS** — desktop GIS to inspect the `.geojson` file
- **Docker + PostGIS** — real spatial DB (see “Later / real GIS” below)

---

## Later / real GIS (PostGIS) — NOW USED LOCALLY

This prototype **reads and writes PostGIS** via Docker:

```bash
docker compose up -d
npm run dev
```

Connection: `postgresql://gis:gisdemo@localhost:5432/survey_gis` (see `.env.local`).

| Mock (old) | PostGIS (now) |
|------------|---------------|
| In-memory GeoJSON | `survey_features.geom` |
| Variations array | `survey_variations` + `survey_feature_versions` |
| Change feed array | `change_events` |

Use the **Database tables** tab in the UI to inspect/edit live rows.

### Basic operations you would learn

| Operation | Idea |
|-----------|------|
| **Insert** | `INSERT INTO survey_features (...) VALUES (...);` with `ST_GeomFromGeoJSON(...)` |
| **Select by bbox** | `WHERE geom && ST_MakeEnvelope(minLon, minLat, maxLon, maxLat, 4326)` |
| **Update** | `UPDATE ... SET status = ..., geom = ST_SetSRID(ST_GeomFromText(...), 4326)` |
| **Version** | Insert into `survey_variations` + copy feature rows into history on each manual store |
| **Export** | `ST_AsGeoJSON(geom)` to feed Leaflet |

You still do **not** need a native Windows Postgres install — Docker runs it.
