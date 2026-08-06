# Demo script (interview)

## Start services

```bash
cd "GIS dev/prototype"
docker compose up -d          # PostGIS + Grafana
npm run dev                   # Admin app
```

- Admin: http://localhost:3000  
- Grafana: http://localhost:3003 (`admin` / `admin`)  
- DB: `postgresql://gis:gisdemo@localhost:5432/survey_gis`

Suggested narration (~5–7 minutes):

---

### 1. Restate the need
“The company gets spatial data from a client that changes dynamically, then stores it manually. They need a local platform to **view**, **manage**, **log**, and **keep every variation**.”

### 2. Dashboard overview
Open **Dashboard** tab. Point at stats (sites, scans, issues, latest variation).  
“This admin UI sits on a real **PostGIS** database in Docker — not mock-only memory.”

### 3. Map
Click a footprint / scan point → popup (laser layer, resolution, operator, status).  
“Polygons = drone survey footprints; points = laser scan samples. Colors = workflow status.”

### 4. Change feed + charts
“Every store writes **what / where / when**. Charts show status mix and growth of variations.”

### 5. Variations (critical)
Select an older variation → map shows that snapshot → **Back to live**.  
“We never silently overwrite — each manual store is a kept variation.”

### 6. Simulate client update
Click **Simulate** a few times. Show add polygon / add point / delete / reshape / attribute update in the feed.  
“This fakes client dynamic changes plus the company’s manual store into PostGIS.”

### 7. Database tables tab
Switch to **Database tables**. Show `survey_features`, Edit / Add / Delete.  
“I can inspect and manipulate the same rows the map uses — geometry as WKT. That’s how I got comfortable with how spatial data is stored.”

### 8. Grafana (optional, 30–60s)
Open http://localhost:3003 → show status / delete / add / polygon count panels.  
“Grafana connects to the **same PostGIS**. It’s for ops metrics — not the drone/LiDAR viewer. Core GIS manage/history stays in the Next.js app.”

### 9. Close
“Production path is the same idea: PostGIS + API + web admin + version tables. My strength is web platforms and APIs; spatial skills (PostGIS, GeoJSON, Leaflet) I’m learning hands-on — and this demo proves I can do the job.”

---

Docs: `PROJECT_REPORT.md` (full log), `EXPLANATIONS.md` (terms), `GRAFANA.md` (Grafana steps).
