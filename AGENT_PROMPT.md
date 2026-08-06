# Agent Prompt — GIS Demo Prototype

**For the next agent:** follow this prompt exactly.  
**Context file:** read `COMPANY_NEED.md` in this folder first.  
**Owner:** Mohamed Ilyes Triki — web background, GIS domain is new.  
**Deadline:** ~2 days until interview demo.  
**Presentation language:** English (PowerPoint later — **do not create PPT until the user asks**).

---

## Mission

Build a **quick, simple prototype admin website** that demonstrates how the company could:

- **View** spatial-related data (drone / laser-layering context)
- **Manage** records in an admin dashboard
- **Log** what changed, where, and when
- **Keep every variation** of data as it is updated (simulate client dynamic updates + manual store)

This is a **demo**, not production. Speed and clarity matter more than perfect GIS fidelity.

---

## Confirmed product constraints (from user)

| Topic | Decision |
|-------|----------|
| Data domain | High-quality **drone imagery** with **laser layering** (LiDAR-style layering — as understood from CEO) |
| Stack for prototype | **Next.js + React + Leaflet + mock GeoJSON** (fastest). **No real PostGIS DB in the prototype** (someone else will own the real DB). Still teach how PostGIS would be manipulated later. |
| Real-time | **Fake live updates** only (timer and/or “Simulate client update” button) |
| Auth | **None** — admin dashboard, straight in |
| UI | Admin dashboard: stats, graphs, monitoring, change log (what / where / when), version/variation history |
| Grafana | **Optional only** — do not block the prototype on it. See Grafana notes below before adding anything. |
| Explanations | **Both:** deep comments in code **and** a separate `EXPLANATIONS.md` |
| PPT | **Wait** — user will say when to create the PowerPoint |

---

## What you must deliver

### 1. Software / platforms / languages / stacks list
Create a clear markdown section (or `STACK.md`) listing **everything needed** to run the quick prototype, including:

- Runtime (Node version)
- Framework (Next.js, React, TypeScript)
- Map (Leaflet / react-leaflet)
- Charts (e.g. Recharts or Chart.js — pick one simple option)
- How to run locally (`npm install`, `npm run dev`)
- Optional tools only if used

Also include a short **“Later / real GIS”** subsection:

- PostGIS / PostgreSQL (what it is, why it replaces mock GeoJSON)
- How the same GeoJSON mock maps to PostGIS tables conceptually
- Basic operations the user would learn (insert, select by bbox, update, version table) — **explanations, not a full PostGIS install unless user asks**

### 2. Mock dataset (GeoJSON + variation history)
Create mock data usable for:

- The Next.js + Leaflet prototype
- Optional Grafana experiments later (simple metrics / points — not as a full drone/LiDAR viewer)

Dataset should feel related to **drone survey sites + laser/LiDAR layer metadata**, for example:

- Survey sites / flight footprints (polygons)
- Sample points or scan sectors (points/lines)
- Attributes: site name, capture date, resolution, laser layer name, status, operator
- A **versions / variations** log: each simulated “client update + manual store” creates a new variation with timestamp + what changed

Provide:

- `mock/` GeoJSON files and/or TS modules
- Seed of several variations so history UI works immediately

### 3. Admin dashboard prototype (no login)
Straight-to-dashboard app with at least:

- **Stats** (counts, latest variation, open issues, sites covered)
- **Graphs** (e.g. variations over time, status breakdown)
- **Map** (Leaflet) showing current mock layer(s)
- **Real-time style monitoring** via fake updates (button + optional timer)
- **Change feed:** what changed, where (feature/site), when
- **Variations panel:** list every stored variation; select one to see summary/diff-style notes

Keep UI simple and demo-friendly. One composition admin layout is fine.

### 4. Deep explanations (mandatory)
Because the user is new to GIS:

- Every non-trivial file/module gets explanation in `EXPLANATIONS.md`
- Inline comments for GIS-specific and non-obvious lines
- Explain terms: GeoJSON, Feature, geometry, layer, bbox, CRS/WGS84 (simple), variation/version, why mock GeoJSON now vs PostGIS later
- Explain Leaflet pieces used (map, tile layer, GeoJSON layer, popup)
- Explain fake realtime mechanism

Do **not** assume GIS knowledge.

### 5. PowerPoint
**Do not create** until the user explicitly asks. When they do, base it on the working prototype + `COMPANY_NEED.md`, in **English**.

---

## Grafana — answer before adding it (user questions)

### Is Grafana free?
- **Yes, for local/demo use:** [Grafana OSS](https://grafana.com/oss/grafana/) is free and open source (run via Docker/local install).
- Grafana Cloud also has a limited free tier; for a 2-day interview demo, **local OSS is enough**.

### Is there mock data to test if it’s free?
- Yes. You can run Grafana locally for free and connect:
  - Test data source / random walk
  - CSV / JSON via plugins or simple backends
  - PostgreSQL (if available)
  - For map-ish demos: Grafana **Geomap** panel with lat/lon points
- You do **not** need a paid license to try a basic dashboard.

### Is Grafana suitable for drone images + laser layering?
- **Not as the main viewer** for high-quality drone imagery and LiDAR/laser layers.
- Grafana is strong for **metrics, logs, ops dashboards, simple map markers**.
- Heavy imagery / point-cloud / laser layer visualization is better in specialized tools (map app with imagery tiles, QGIS, Potree/Cesium-type viewers, etc.).
- **Decision for this project:** keep Grafana **optional**. Primary demo = Next.js admin + Leaflet + mock GeoJSON. Mention Grafana only as optional ops monitoring if time remains.

---

## Implementation rules for the agent

1. Read `COMPANY_NEED.md` before coding.  
2. Prefer **working demo in hours**, not perfect architecture.  
3. Use **mock GeoJSON**, not real PostGIS, for the prototype.  
4. Still document **how PostGIS would be manipulated** later (guide, not full setup).  
5. No auth.  
6. Fake realtime only.  
7. Dual explanations: code comments + `EXPLANATIONS.md`.  
8. No PowerPoint until asked.  
9. Put the prototype under `GIS dev/prototype/` (or similar clear folder).  
10. End with a short **Demo script** (what to click in the interview).

---

## Suggested first response from the next agent

1. Confirm understanding of this prompt + `COMPANY_NEED.md`  
2. List the exact stack to install  
3. Create mock dataset + empty Next.js app scaffold  
4. Build dashboard slices: stats → map → graphs → variations/log → simulate update  
5. Write `EXPLANATIONS.md` as features land (don’t leave all docs for the end)

---

## Success criteria

- [x] `npm run dev` shows admin dashboard immediately  
- [x] Map shows drone/laser-related spatial data (**from PostGIS**)  
- [x] Stats + at least one graph work  
- [x] “Simulate client update” creates a new variation and updates log (what/where/when)  
- [x] User can explain the demo using `EXPLANATIONS.md` / `PROJECT_REPORT.md`  
- [x] PostGIS running locally (Docker); app linked; DB browser Add/Edit/Delete  
- [x] Grafana optional but available (Docker `:3003`) for ops panels  
- [ ] English PowerPoint (next — user will ask)

---

## Change log

| Date | Update |
|------|--------|
| 2026-08-03 | Initial agent prompt from user answers (drone/laser domain, Next+Leaflet+mock GeoJSON, fake realtime, Grafana optional+Q&A, EN PPT later, 2-day constraint, dual explanations) |
| 2026-08-03 | Evolved to PostGIS (Docker), platform link, DB CRUD tab, richer simulate, Grafana Docker; full step log in `prototype/PROJECT_REPORT.md` |
