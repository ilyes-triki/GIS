/**
 * Create a multi-panel Grafana dashboard via API for screenshots.
 * Uses GRAFANA_USER / GRAFANA_PASSWORD env (defaults match docker-compose).
 */
const base = process.env.GRAFANA_URL || "http://localhost:3003";
const user = process.env.GRAFANA_USER || "admin";
const pass = process.env.GRAFANA_PASSWORD || "admin";
const auth = "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");

async function api(path, opts = {}) {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!res.ok) {
    throw new Error(`${opts.method || "GET"} ${path} → ${res.status}: ${text}`);
  }
  return body;
}

const dashboard = {
  dashboard: {
    id: null,
    uid: "gis-ops-demo",
    title: "GIS Ops — PostGIS trackers",
    timezone: "browser",
    schemaVersion: 39,
    version: 0,
    refresh: "10s",
    panels: [
      {
        id: 1,
        type: "stat",
        title: "Polygons (footprints)",
        gridPos: { h: 4, w: 6, x: 0, y: 0 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT COUNT(*) AS polygons FROM survey_features WHERE kind = 'footprint';",
            rawQuery: true,
          },
        ],
        options: { reduceOptions: { calcs: ["lastNotNull"] } },
      },
      {
        id: 2,
        type: "stat",
        title: "Scan points",
        gridPos: { h: 4, w: 6, x: 6, y: 0 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT COUNT(*) AS points FROM survey_features WHERE kind = 'scan_point';",
            rawQuery: true,
          },
        ],
        options: { reduceOptions: { calcs: ["lastNotNull"] } },
      },
      {
        id: 3,
        type: "stat",
        title: "Delete events",
        gridPos: { h: 4, w: 6, x: 12, y: 0 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT COUNT(*) AS deleted FROM change_events WHERE what ILIKE '%Deleted%';",
            rawQuery: true,
          },
        ],
        options: { reduceOptions: { calcs: ["lastNotNull"] } },
      },
      {
        id: 4,
        type: "stat",
        title: "Added points events",
        gridPos: { h: 4, w: 6, x: 18, y: 0 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT COUNT(*) AS added FROM change_events WHERE what ILIKE '%Added scan point%';",
            rawQuery: true,
          },
        ],
        options: { reduceOptions: { calcs: ["lastNotNull"] } },
      },
      {
        id: 5,
        type: "piechart",
        title: "Feature status",
        gridPos: { h: 9, w: 8, x: 0, y: 4 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT status, COUNT(*) AS count FROM survey_features GROUP BY status;",
            rawQuery: true,
          },
        ],
      },
      {
        id: 6,
        type: "barchart",
        title: "Activity types (change log)",
        gridPos: { h: 9, w: 8, x: 8, y: 4 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql: `SELECT
  CASE
    WHEN what ILIKE '%Deleted%' THEN 'deleted'
    WHEN what ILIKE '%Added scan point%' THEN 'added_point'
    WHEN what ILIKE '%Added polygon%' OR what ILIKE '%Added survey footprint%' THEN 'added_polygon'
    WHEN what ILIKE '%Moved footprint%' OR what ILIKE '%Reshaped%' THEN 'reshaped'
    WHEN what ILIKE '%status%' OR label_hint THEN 'updated'
    ELSE 'other'
  END AS action_type,
  COUNT(*) AS count
FROM (
  SELECT what, true AS label_hint FROM change_events
) t
GROUP BY 1
ORDER BY count DESC;`,
            rawQuery: true,
          },
        ],
      },
      {
        id: 7,
        type: "table",
        title: "Deleted rows tracker",
        gridPos: { h: 9, w: 8, x: 16, y: 4 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT at, what, where_label, feature_id FROM change_events WHERE what ILIKE '%Deleted%' ORDER BY at DESC LIMIT 15;",
            rawQuery: true,
          },
        ],
      },
      {
        id: 8,
        type: "table",
        title: "Added points tracker",
        gridPos: { h: 8, w: 12, x: 0, y: 13 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "table",
            rawSql:
              "SELECT at, what, where_label, feature_id FROM change_events WHERE what ILIKE '%Added scan point%' ORDER BY at DESC LIMIT 15;",
            rawQuery: true,
          },
        ],
      },
      {
        id: 9,
        type: "timeseries",
        title: "Polygons & points per variation",
        gridPos: { h: 8, w: 12, x: 12, y: 13 },
        datasource: { type: "grafana-postgresql-datasource", uid: null },
        targets: [
          {
            refId: "A",
            format: "time_series",
            rawSql: `SELECT
  v.stored_at AS time,
  COUNT(*) FILTER (WHERE fv.kind = 'footprint') AS polygons,
  COUNT(*) FILTER (WHERE fv.kind = 'scan_point') AS points
FROM survey_variations v
JOIN survey_feature_versions fv ON fv.variation_id = v.id
GROUP BY v.stored_at, v.version
ORDER BY time;`,
            rawQuery: true,
          },
        ],
      },
    ],
  },
  overwrite: true,
  message: "Interview demo ops dashboard",
};

async function main() {
  const ds = await api("/api/datasources");
  const pg = (Array.isArray(ds) ? ds : []).find(
    (d) =>
      d.type === "grafana-postgresql-datasource" ||
      d.type === "postgres" ||
      (d.name || "").toLowerCase().includes("postgres")
  );
  if (!pg) throw new Error("No PostgreSQL datasource found in Grafana");
  console.log("Using datasource", pg.name, pg.uid);

  for (const panel of dashboard.dashboard.panels) {
    panel.datasource.uid = pg.uid;
    panel.datasource.type = pg.type;
    for (const t of panel.targets) {
      t.datasource = { type: pg.type, uid: pg.uid };
    }
  }

  // Fix activity SQL (remove bad label_hint hack)
  dashboard.dashboard.panels[5].targets[0].rawSql = `SELECT
  CASE
    WHEN what ILIKE '%Deleted%' THEN 'deleted'
    WHEN what ILIKE '%Added scan point%' THEN 'added_point'
    WHEN what ILIKE '%Added polygon%' OR what ILIKE '%Added survey footprint%' THEN 'added_polygon'
    WHEN what ILIKE '%Moved footprint%' OR what ILIKE '%Reshaped%' THEN 'reshaped'
    WHEN what ILIKE '%status%' OR what ILIKE '%Updated%' THEN 'updated_attrs'
    ELSE 'other'
  END AS action_type,
  COUNT(*) AS count
FROM change_events
GROUP BY 1
ORDER BY count DESC;`;

  const result = await api("/api/dashboards/db", {
    method: "POST",
    body: JSON.stringify(dashboard),
  });
  console.log("Dashboard URL:", `${base}${result.url}`);
  console.log("UID:", result.uid);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
