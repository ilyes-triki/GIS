# Explanations — GIS Admin Prototype

Written for someone strong in web apps but **new to GIS**. Read this before the interview so you can narrate the demo confidently.

---

## Company need → what this demo shows

| Company need | Demo feature |
|--------------|--------------|
| View spatial data | Leaflet map + popups with attributes |
| Manage records | Admin dashboard (stats, statuses, sites) |
| Log activity | Change feed (what / where / when) |
| Keep every variation | Variations panel + full GeoJSON snapshots |

Flow simulated here:

```text
Client changes data (fake)
        ↓
Manual store (Simulate button)
        ↓
New variation kept + change log entry
        ↓
Map / charts refresh from live store
```

---

## GIS terms (simple)

### GeoJSON
A JSON format for geographic data. A file (or object) usually has `"type": "FeatureCollection"` and a list of **features**.

### Feature
One spatial object: a **geometry** (shape) + **properties** (attributes like name, status, laser layer).

### Geometry
The shape. This demo uses:

- **Polygon** — drone flight / survey footprint (area on the map)
- **Point** — laser scan sample location

GeoJSON coordinates are **`[longitude, latitude]`** (lon first). Leaflet markers use **`[lat, lon]`** — easy to mix up.

### Layer
A visual group drawn on the map. Examples:

- Basemap tiles (OpenStreetMap streets)
- Our GeoJSON footprints layer
- Our scan-point markers

### Bbox (bounding box)
A rectangle defined by min/max lon/lat that contains some features. Used later in PostGIS queries (“give me everything in this map view”).

### CRS / WGS84
**CRS** = Coordinate Reference System (how numbers map to Earth).  
**WGS84** (EPSG:4326) = the usual GPS lon/lat system. Leaflet + our mock data use WGS84.

### Variation / version
A **stored snapshot** of the dataset at a moment in time. When the client updates and the company stores again, we **do not overwrite history** — we append a new variation.

### Why mock GeoJSON originally vs PostGIS now
- **First version:** mock GeoJSON in memory for a fast UI.
- **Now:** Docker PostGIS is the source of truth. The app loads via `/api/survey` (`ST_AsGeoJSON`), and the **Database tables** tab edits real rows.

### Linking platform ↔ database
```text
Browser (Dashboard / DB tab)
    → Next.js API routes (/api/survey, /api/tables)
    → pg pool
    → PostGIS container (localhost:5432)
```

---

## Leaflet pieces used

| Piece | Role in this app |
|-------|------------------|
| `MapContainer` | Creates the map widget |
| `TileLayer` | Downloads basemap image tiles (OSM) |
| `GeoJSON` | Draws polygons from our FeatureCollection |
| `CircleMarker` | Draws scan points (no default icon path hassle) |
| `Popup` | Shows attributes when you click a feature |
| `fitBounds` | Zooms the map to enclose our features |

Leaflet cannot run during Next.js server rendering (needs `window`), so the map is loaded with `dynamic(..., { ssr: false })` in `MapViewClient.tsx`.

---

## Fake realtime mechanism

File: `src/context/SurveyContext.tsx`

1. **Simulate client update** button clones the live FeatureCollection.
2. Picks a footprint (or any feature), cycles its `status`, randomizes `laserLayer`, updates `captureDate`.
3. Appends a new **Variation** (full snapshot) and a **ChangeEvent**.
4. Clears historic selection so the map shows **live** again.
5. Optional **Auto every 12s** runs the same function on a timer.

This stands in for: client dynamic edits → operator manual store → platform retains history.

---

## Module guide

### `src/types/survey.ts`
Shared TypeScript types: feature properties, variation, change event. Keeps the map, charts, and store aligned.

### `src/data/mockSurvey.ts`
Seed data: 3 survey footprints + 4 scan points near Sfax (demo coords only), plus 3 pre-built variations and change-log lines so the UI is not empty on first load.

### `mock/survey-sites.geojson`
Same live-ish dataset as a static file. Useful if you open it in QGIS or feed a future Grafana Geomap / PostGIS import.

### `src/context/SurveyContext.tsx`
Fetches survey state from `/api/survey` (PostGIS). Simulate calls `/api/survey/simulate` which writes variation + change event rows.

### `src/components/DbBrowser.tsx`
Second tab: live table browser/editor for PostGIS rows (WKT for geometry).

### `src/lib/surveyRepo.ts` + `src/lib/db.ts`
Server-side SQL against Docker PostGIS.

### `src/components/Dashboard.tsx`
Shell layout: header, controls, stats, map, feed, charts, variations.

### `src/components/StatsCards.tsx`
Counts sites, scans, issues, and latest variation number.

### `src/components/MapView.tsx` + `MapViewClient.tsx`
Browser-only map. Colors by status. Historic mode swaps `displayFeatures` to a past snapshot.

### `src/components/ChartsPanel.tsx`
Recharts: status pie + variations bar chart.

### `src/components/ChangeFeed.tsx`
Newest-first list of what / where / when.

### `src/components/VariationsPanel.tsx`
Lists every stored variation; selecting one loads that snapshot on the map.

### `src/components/SimulateControls.tsx`
Button + auto checkbox for fake updates.

### `STACK.md`
Install/run list + PostGIS conceptual mapping.

### `DEMO_SCRIPT.md`
Click-path for the interview.

---

## Interview talking points (honest fit)

1. Restate need: local platform to view, manage, log, and keep every variation.
2. Show the prototype as an **MVP UI** on top of spatial data (today: mock GeoJSON; tomorrow: PostGIS API).
3. Emphasize **version history** as the hard requirement — not just a live map.
4. Be honest: web/API strength is solid; GIS depth (PostGIS functions, LiDAR viewers) is the learning curve — and this architecture is the usual industry path.

## What this demo deliberately is not

- Not a real drone imagery / point-cloud viewer (that would be Cesium/Potree/QGIS-class tools)
- Not Grafana (optional ops only)
- Not production auth, sync, or PostGIS
