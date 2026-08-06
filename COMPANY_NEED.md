# GIS Developer Interview — Company Need Brief

Last updated: 2026-08-03  
Purpose: Capture everything known about the company need for interview prep and presentation.

---

## Company need (summary)

The company receives **spatial (GIS) datasets** from a **client**. That data is **modified dynamically** on the client side and then **stored manually**. They need a **local app / platform** to:

1. **View** the spatial data  
2. **Manage** the spatial data  
3. **Log** activity around that data  
4. **Capture every variation** of the data over time (versions / history of changes)

This is not a static one-time import. The platform must stay aligned with **evolving client data** and keep a record of **each variation**.

---

## Data flow (as described)

```text
Client (source)
    │
    │  spatial data is modified dynamically
    │
    ▼
Manual storage step
    │
    │  data (and its variations) enter the company side
    │
    ▼
GIS database
    │
    ▼
Local platform
    ├── View (maps + attributes)
    ├── Manage (operate / organize records)
    └── Log / track every variation of the data
```

### Important details

| Point | Meaning |
|-------|---------|
| **Spatial dataset** | Geographic / location-based data (GIS DB) |
| **Dynamic from client** | Client keeps changing the data over time |
| **Stored manually** | Ingestion/storage step is manual (not fully automatic sync — at least as currently described) |
| **Every variation** | Platform must retain / show history of how the data changed (versions, diffs, or audit of each stored state) |
| **Local app/platform** | Runs on company side / their infra (not necessarily public SaaS) |

---

## Platform capabilities required

### 1. View
- See spatial data on a map and/or in tables  
- Inspect attributes of features  
- Browse what is currently stored in the GIS DB  

### 2. Manage
- Operate on stored data (organize, update, administer records as needed)  
- Work with data coming from the GIS DB  

### 3. Log
- Track actions and events around the data  
- Support operational visibility (who did what / when, system activity)  

### 4. Variations / history (critical)
Because the client data changes dynamically and is stored manually, the platform must:

- Accept **new versions** of the dataset when they are stored  
- Keep **every variation** (not overwrite silently without history)  
- Allow comparison / review of how data evolved over time  

Possible interpretations to clarify in interview (if needed):

- Full dataset snapshots per manual store  
- Per-feature version history  
- Audit log of field-level changes  
- Import batches with timestamps and source labels  

---

## Suggested technical approach (for presentation)

Treat it as a **web platform on top of a GIS database**, consuming APIs:

```text
Client data (dynamic)
      ↓
Manual store / import into GIS DB
      ↓
GIS DB (e.g. PostGIS) + version/history tables
      ↓
Backend API (CRUD, GeoJSON, auth, audit, versions)
      ↓
Web app (map view + manage UI + history/logs)
```

**Optional later (not part of the core need):** ops dashboards / monitoring tools (e.g. Grafana) — only if the company wants platform health metrics. Do not present this as required.

### Why web + APIs is valid
- Modern GIS products are often: spatial DB → APIs → map/admin UI  
- Matches existing web-app background (frontend, backend, auth, CI/CD)  
- Spatial-specific skills (PostGIS functions, formats) can ramp on the job  

---

## Architecture talking points for interview

1. **Restate need:** local platform to view, manage, log, and keep every variation of client spatial data stored in the GIS DB.  
2. **Data reality:** client modifies data dynamically; company stores it manually; platform must not lose previous variations.  
3. **Approach:** GIS DB + backend APIs + web map/admin app.  
4. **MVP phases:**
   - Import / store a dataset version into GIS DB  
   - Read-only map + attribute view  
   - Manage UI  
   - Version/history + audit log for every variation  
5. **Honest fit:** strong on web platforms and APIs; spatial domain is new but approachable via PostGIS + Leaflet/MapLibre.  
6. **Optional only:** monitoring dashboards — out of scope unless they ask.

---

## Open questions to clarify (if they ask / if you get a chance)

- Desktop app, web app, or both?  
- Do users edit **geometry** on the map, or mainly **attributes**?  
- Is “manual storage” a file drop, admin upload UI, or DB load by an operator?  
- How large are datasets (thousands vs millions of features)?  
- Must old variations stay queryable on the map, or only in a history/log panel?  
- Who are the users (operators, analysts, managers)?  
- Existing GIS stack already (PostGIS, ArcGIS, QGIS, etc.)?  

---

## One-line pitch

> Build a **local web platform** on the GIS database that lets the company **view and manage** spatial data received from the client, and **retain and log every variation** as that data is updated dynamically and stored manually over time.

---

## Change log

| Date | Update |
|------|--------|
| 2026-08-03 | Initial brief from interview notes: view / manage / log spatial data from GIS DB; local platform |
| 2026-08-03 | Added: client data changes dynamically; stored manually; platform must capture every variation |
| 2026-08-03 | Grafana / monitoring marked optional only — removed from core approach |
| 2026-08-03 | Prototype delivered: PostGIS + Next admin + optional Grafana; see `prototype/PROJECT_REPORT.md` |
