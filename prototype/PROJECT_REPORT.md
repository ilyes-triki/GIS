# GIS Demo — Project Report & Step Log

**Owner:** Mohamed Ilyes Triki  
**Purpose:** Interview prep prototype for a GIS developer role  
**Last updated:** 2026-08-03  
**Status:** Demo ready for PowerPoint / live presentation  

---

## 1. Company need (what we set out to solve)

The company receives **spatial datasets from a client**. Data is **modified dynamically** on the client side, then **stored manually** on the company side. They need a **local platform** to:

1. **View** spatial data  
2. **Manage** records  
3. **Log** activity (what / where / when)  
4. **Keep every variation** of the data over time  

Domain context (from CEO notes): high-quality **drone imagery** with **laser layering** (LiDAR-style metadata).

---

## 2. What we achieved

| Goal | Result |
|------|--------|
| Fast interview demo | Working Next.js admin app at `http://localhost:3000` |
| Spatial view | Leaflet map: footprints (polygons) + scan points, status colors, popups |
| Manage + log + versions | Stats, charts, change feed, variations panel with historic map snapshots |
| Real spatial DB | **PostgreSQL + PostGIS** in Docker (not mock-only) |
| Platform ↔ DB linked | Next.js API (`pg`) reads/writes PostGIS |
| Live table comfort | **Database tables** tab: Add / Edit / Delete rows (WKT geometry) |
| Realistic client updates | Simulate randomly adds/deletes/reshapes/updates, then stores a variation |
| Optional ops layer | **Grafana** in Docker on `:3003`, connected to same PostGIS |
| Learning docs | STACK, EXPLANATIONS, DEMO_SCRIPT, GRAFANA, this report |
| Honest positioning | Strong web/API skills; GIS stack learned hands-on; not claiming senior GIS |

### Architecture delivered

```text
Client change (simulated or manual CRUD)
        ↓
PostGIS (survey_features + variations + history + change_events)
        ↓
┌───────────────────────┬────────────────────────┐
│ Next.js admin (:3000) │ Grafana ops UI (:3003) │
│ Dashboard + DB tables │ SQL charts / metrics   │
└───────────────────────┴────────────────────────┘
```

### Stack delivered

- Next.js 14 + React 18 + TypeScript + Tailwind  
- Leaflet / react-leaflet  
- Recharts  
- Docker: `postgis/postgis:16-3.4` + `grafana/grafana`  
- node-postgres (`pg`)  

### Database tables

| Table | Role |
|-------|------|
| `survey_features` | Live map features (`geom` + attributes) |
| `survey_variations` | One row per manual store (version header) |
| `survey_feature_versions` | Full snapshot per variation |
| `change_events` | What / where / when log |

---

## 3. Step-by-step log (what we did)

### Phase A — Capture the need & plan

| Step | Action | Outcome |
|------|--------|---------|
| A1 | Wrote `COMPANY_NEED.md` from interview notes | Need: view / manage / log / every variation |
| A2 | Wrote `AGENT_PROMPT.md` with confirmed constraints | Next+Leaflet, mock first, Grafana optional, EN PPT later, ~2-day demo |
| A3 | Confirmed understanding with owner | Proceed to build prototype under `GIS dev/prototype/` |

### Phase B — First web prototype (mock GeoJSON)

| Step | Action | Outcome |
|------|--------|---------|
| B1 | Scaffolded Next.js 14 (TS, Tailwind, App Router) | App folder created |
| B2 | Installed Leaflet v4 + Recharts (React 18 compatible) | Map + charts ready |
| B3 | Created types + mock survey GeoJSON (Sfax demo corridor) | Footprints + scan points + seeded variations |
| B4 | Built admin dashboard: stats, map, charts, feed, variations | End-to-end UI without auth |
| B5 | Added “Simulate client update” (in-memory) | Fake client store → new variation |
| B6 | Wrote `STACK.md`, `EXPLANATIONS.md`, `DEMO_SCRIPT.md` | Interview teaching materials |
| B7 | Fixed React hydration error (`toLocaleString` → fixed UTC format) | Stable SSR/client dates |

### Phase C — Local PostGIS (real spatial DB)

| Step | Action | Outcome |
|------|--------|---------|
| C1 | Chose **PostgreSQL + PostGIS** as market-standard GIS DB | Aligns with industry web GIS stacks |
| C2 | Chose **Docker** for reproducible PostGIS (no messy Windows install) | `docker-compose.yml` |
| C3 | Installed Docker Desktop; fixed WSL update blocker | Engine running |
| C4 | Added init SQL: `01_extensions` → `02_schema` → `03_seed` | PostGIS enabled, tables + seed data |
| C5 | Started `gis-demo-postgis`, inspected rows via `psql` | Owner saw real `geom` / WKT storage |

### Phase D — Link platform to PostGIS

| Step | Action | Outcome |
|------|--------|---------|
| D1 | Added `pg` + `.env.local` + `src/lib/db.ts` | Server pool to `survey_gis` |
| D2 | Built `surveyRepo` + API routes (`/api/survey`, simulate, tables) | CRUD + GeoJSON export via `ST_AsGeoJSON` |
| D3 | Rewired `SurveyContext` to fetch PostGIS (not in-memory mock) | Dashboard = live DB |
| D4 | Added **Database tables** tab | Browse live SQL rows |
| D5 | Added Edit + Delete + Add row in DB browser | Manual insert/update/delete including WKT |
| D6 | Enriched Simulate: add polygon, add point, delete, reshape, update attrs | More realistic client dynamics |
| D7 | Fixed date parsing timezone shift for Postgres DATE | Stable dates in UI |

### Phase E — Grafana (optional ops)

| Step | Action | Outcome |
|------|--------|---------|
| E1 | Explained Grafana role (metrics ≠ drone/LiDAR viewer) | Correct interview framing |
| E2 | Windows OSS installer abandoned; used Docker Grafana instead | Avoided installer pain |
| E3 | Added Grafana service to compose (port **3003** after 3001 busy) | `gis-demo-grafana` running |
| E4 | Connected Grafana → PostGIS (`postgis:5432`, db `survey_gis`) | Save & test OK |
| E5 | Built panels (status counts; delete/add trackers; polygon counts) | Ops dashboard usable for demo |
| E6 | Wrote `GRAFANA.md` walkthrough | Repeatable setup notes |

### Phase F — Housekeeping for presentation

| Step | Action | Outcome |
|------|--------|---------|
| F1 | Freed ports 3000–3002 (stale Node processes) | Clean local ports |
| F2 | Updated reports / step log (this file) | Single source of truth before PPT |
| F3 | Captured app + Grafana screenshots; built English PPTX | `presentation/GIS_Admin_Prototype_Interview.pptx` |

---

## 4. How to run (current)

```bash
cd "GIS dev/prototype"
docker compose up -d          # PostGIS :5432 + Grafana :3003
npm install
npm run dev                   # Next.js :3000
```

| Service | URL / port |
|---------|------------|
| Admin app | http://localhost:3000 |
| Grafana | http://localhost:3003 (`admin` / `admin`) |
| PostGIS | `localhost:5432` — db `survey_gis`, user `gis`, password `gisdemo` |

```bash
# Inspect DB
docker exec -it gis-demo-postgis psql -U gis -d survey_gis
```

---

## 5. Success criteria (updated)

- [x] Admin dashboard runs with `npm run dev`  
- [x] Map shows drone/laser-related spatial data from **PostGIS**  
- [x] Stats + graphs work  
- [x] Simulate creates variation + change log (add/delete/reshape/update)  
- [x] Variations history viewable on map  
- [x] Database tables tab: Add / Edit / Delete  
- [x] Explanations docs for GIS terms + architecture  
- [x] PostGIS schema + seed + how-to manipulate  
- [x] Grafana optional but **working** for ops SQL panels  
- [x] English PowerPoint with live screenshots (`presentation/GIS_Admin_Prototype_Interview.pptx`)  

---

## 6. Interview one-liners

**Need:**  
> Local web platform on the GIS database to view, manage, log, and retain every variation of client spatial data stored manually over time.

**What I built:**  
> A Next.js admin on PostGIS with version history, plus an optional Grafana layer for SQL metrics — demonstrating I can learn the GIS stack quickly on top of a strong web background.

**Grafana:**  
> Same PostGIS source of truth; Grafana is ops visibility, not the spatial editor or imagery viewer.

---

## 7. Document index

| File | Contents |
|------|----------|
| `COMPANY_NEED.md` | Original company brief |
| `AGENT_PROMPT.md` | Build constraints for the agent |
| `prototype/PROJECT_REPORT.md` | **This report** — achievements + step log |
| `prototype/STACK.md` | Run stack + PostGIS notes |
| `prototype/EXPLANATIONS.md` | GIS terms + module guide |
| `prototype/DEMO_SCRIPT.md` | Live click-path narration |
| `prototype/GRAFANA.md` | Grafana Docker + datasource steps |
| `prototype/db/README.md` | DB connection cheat sheet |

---

## 8. Change log

| Date | Update |
|------|--------|
| 2026-08-03 | Initial need brief + agent prompt |
| 2026-08-03 | Mock GeoJSON Next.js prototype |
| 2026-08-03 | Docker PostGIS + seed + platform link |
| 2026-08-03 | DB browser CRUD; richer simulate |
| 2026-08-03 | Grafana Docker + PostGIS panels |
| 2026-08-03 | Full project report & step log (pre-PowerPoint) |
| 2026-08-03 | Screenshots + English PPTX in `prototype/presentation/` |
