# Grafana + PostGIS (Docker walkthrough)

Grafana runs in Docker next to your PostGIS container.  
**Do not use the Windows installer** for this demo.

## 1. Start Grafana

From `GIS dev/prototype`:

```bash
docker compose up -d
```

Check both containers:

```bash
docker compose ps
```

You want:

- `gis-demo-postgis` → healthy  
- `gis-demo-grafana` → running  

Open Grafana: **http://localhost:3003**

Login:

- User: `admin`
- Password: `admin`  
(change password if prompted, or skip)

> Port **3003** = Grafana. Port **3000** stays free for the Next.js app.  
> (If 3003 is busy on your PC, change the left side in `docker-compose.yml`, e.g. `"3004:3000"`.)

---

## 2. Connect Grafana → PostGIS

1. Left menu → **Connections** → **Data sources** → **Add data source**
2. Choose **PostgreSQL**
3. Fill:

| Field | Value |
|-------|--------|
| Host URL | `postgis:5432` |
| Database | `survey_gis` |
| User | `gis` |
| Password | `gisdemo` |
| TLS/SSL mode | `disable` |

4. Click **Save & test** → should say database connection OK

Why `postgis:5432`?  
Grafana and PostGIS share the same Docker Compose network. The service name `postgis` is the hostname inside Docker.

---

## 3. Create a simple dashboard

1. **Dashboards** → **New** → **New dashboard** → **Add visualization**
2. Pick your PostgreSQL data source
3. Switch query to **Code** (raw SQL) and try:

**Status counts**

```sql
SELECT status AS metric, COUNT(*) AS value
FROM survey_features
GROUP BY status;
```

**Variations over time**

```sql
SELECT
  stored_at AS time,
  version,
  label
FROM survey_variations
ORDER BY stored_at;
```

**Scan points for Geomap** (optional)

```sql
SELECT
  id AS name,
  ST_Y(geom::geometry) AS latitude,
  ST_X(geom::geometry) AS longitude,
  status
FROM survey_features
WHERE kind = 'scan_point';
```

Then change visualization type to **Geomap** and map latitude/longitude fields.

4. **Save** the dashboard.

---

## 4. Useful commands

```bash
# Start
docker compose up -d

# Stop Grafana only
docker compose stop grafana

# Logs if something fails
docker compose logs grafana --tail 50

# Remove Grafana container but keep PostGIS data
docker compose rm -sf grafana
```

---

## Interview line

> Grafana connects to the same PostGIS database as the admin app. It’s for ops metrics and simple maps — not the main drone/LiDAR viewer. The Next.js dashboard remains the spatial manage/history UI.
