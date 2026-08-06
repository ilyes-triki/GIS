/**
 * PostGIS repository — all survey reads/writes for the demo.
 * Geometry is stored in `geom`; we expose GeoJSON / WKT to the web app.
 */

import { query } from "@/lib/db";
import type {
  ChangeEvent,
  SurveyFeature,
  SurveyFeatureCollection,
  SurveyStatus,
  Variation,
} from "@/types/survey";
import {
  BROWSABLE_TABLES,
  isBrowsableTable,
  type BrowsableTable,
} from "@/lib/tables";

export { BROWSABLE_TABLES, isBrowsableTable, type BrowsableTable };

type FeatureRow = {
  id: string;
  name: string;
  kind: "footprint" | "scan_point";
  capture_date: string | Date | null;
  resolution_cm: string | number | null;
  laser_layer: string | null;
  status: SurveyStatus;
  operator: string | null;
  site_group: string | null;
  geojson: string;
};

function dateStr(v: string | Date | null): string {
  if (!v) return "";
  if (typeof v === "string") return v.slice(0, 10);
  return v.toISOString().slice(0, 10);
}

function rowToFeature(row: FeatureRow): SurveyFeature {
  return {
    type: "Feature",
    geometry: JSON.parse(row.geojson) as SurveyFeature["geometry"],
    properties: {
      id: row.id,
      name: row.name,
      kind: row.kind,
      captureDate: dateStr(row.capture_date),
      resolutionCm: Number(row.resolution_cm ?? 0),
      laserLayer: row.laser_layer ?? "",
      status: row.status,
      operator: row.operator ?? "",
      siteGroup: row.site_group ?? "",
    },
  };
}

const FEATURE_SELECT = `
  id, name, kind, capture_date, resolution_cm, laser_layer,
  status, operator, site_group, ST_AsGeoJSON(geom) AS geojson
`;

export async function getLiveFeatureCollection(): Promise<SurveyFeatureCollection> {
  const { rows } = await query<FeatureRow>(
    `SELECT ${FEATURE_SELECT} FROM survey_features ORDER BY kind, id`
  );
  return { type: "FeatureCollection", features: rows.map(rowToFeature) };
}

async function getVariationFeatures(
  variationId: string
): Promise<SurveyFeatureCollection> {
  const { rows } = await query<FeatureRow>(
    `SELECT
       feature_id AS id, name, kind, capture_date, resolution_cm, laser_layer,
       status, operator, site_group, ST_AsGeoJSON(geom) AS geojson
     FROM survey_feature_versions
     WHERE variation_id = $1
     ORDER BY kind, feature_id`,
    [variationId]
  );
  return { type: "FeatureCollection", features: rows.map(rowToFeature) };
}

export async function getVariations(): Promise<Variation[]> {
  const { rows } = await query<{
    id: string;
    version: number;
    stored_at: Date;
    label: string;
    summary: string;
  }>(`SELECT id, version, stored_at, label, summary FROM survey_variations ORDER BY version`);

  const variations: Variation[] = [];
  for (const row of rows) {
    const features = await getVariationFeatures(row.id);
    const { rows: changed } = await query<{ feature_id: string }>(
      `SELECT DISTINCT feature_id
       FROM change_events
       WHERE variation_id = $1 AND feature_id IS NOT NULL`,
      [row.id]
    );
    variations.push({
      id: row.id,
      version: row.version,
      storedAt: new Date(row.stored_at).toISOString(),
      label: row.label,
      summary: row.summary,
      changedFeatureIds: changed.map((c) => c.feature_id),
      features,
    });
  }
  return variations;
}

export async function getChangeEvents(): Promise<ChangeEvent[]> {
  const { rows } = await query<{
    id: string;
    at: Date;
    what: string;
    where_label: string;
    feature_id: string | null;
    variation_id: string | null;
  }>(`SELECT id, at, what, where_label, feature_id, variation_id
      FROM change_events ORDER BY at ASC`);

  return rows.map((r) => ({
    id: r.id,
    at: new Date(r.at).toISOString(),
    what: r.what,
    where: r.where_label,
    featureId: r.feature_id ?? undefined,
    variationId: r.variation_id ?? "",
  }));
}

export async function getSurveyState() {
  const [features, variations, changeEvents] = await Promise.all([
    getLiveFeatureCollection(),
    getVariations(),
    getChangeEvents(),
  ]);
  return { features, variations, changeEvents };
}

const STATUS_CYCLE: SurveyStatus[] = [
  "processing",
  "review",
  "ready",
  "issue",
];

const LASER_LAYERS = [
  "lidar-dsm-v2",
  "lidar-dsm-v3",
  "lidar-intensity-v1",
  "lidar-intensity-v2",
];

type MutationResult = {
  summary: string;
  whereLabel: string;
  featureId: string | null;
  label: string;
};

type MutationKind =
  | "update_attrs"
  | "add_footprint"
  | "add_scan"
  | "delete_feature"
  | "reshape_polygon";

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randOffset(): number {
  // ~0.01–0.04 degrees near the Sfax demo corridor
  return (Math.random() * 0.03 + 0.01) * (Math.random() < 0.5 ? -1 : 1);
}

/** Apply one realistic client-side change to live survey_features. */
async function applyRandomMutation(
  live: SurveyFeatureCollection
): Promise<MutationResult> {
  const footprints = live.features.filter(
    (f) => f.properties.kind === "footprint"
  );
  const scans = live.features.filter(
    (f) => f.properties.kind === "scan_point"
  );
  const captureDate = new Date().toISOString().slice(0, 10);

  const options: MutationKind[] = ["update_attrs", "add_footprint", "add_scan"];
  // Only delete if we keep enough features for a usable demo map
  if (live.features.length > 2) {
    options.push("delete_feature");
  }
  if (footprints.length > 0) {
    options.push("reshape_polygon");
  }

  // Empty DB: always add a footprint
  const kind: MutationKind = live.features.length
    ? pick(options)
    : "add_footprint";

  if (kind === "add_footprint") {
    const id = `site-${Date.now().toString(36)}`;
    const lon = 10.74 + Math.random() * 0.1;
    const lat = 34.66 + Math.random() * 0.1;
    const w = 0.035;
    const h = 0.028;
    const wkt = `POLYGON((${lon} ${lat}, ${lon + w} ${lat}, ${lon + w} ${lat + h}, ${lon} ${lat + h}, ${lon} ${lat}))`;
    const name = `Delta Sector ${id.slice(-4).toUpperCase()}`;
    const laser = pick(LASER_LAYERS);
    await query(
      `INSERT INTO survey_features (
         id, name, kind, capture_date, resolution_cm, laser_layer,
         status, operator, site_group, geom
       ) VALUES (
         $1, $2, 'footprint', $3, $4, $5,
         'processing', 'Sim Client', 'New Delivery',
         ST_SetSRID(ST_GeomFromText($6), 4326)
       )`,
      [id, name, captureDate, 2.5, laser, wkt]
    );
    return {
      label: "Added survey footprint",
      summary: `Added polygon footprint “${name}” (${laser})`,
      whereLabel: `${name} / New Delivery`,
      featureId: id,
    };
  }

  if (kind === "add_scan") {
    const id = `scan-${Date.now().toString(36)}`;
    const lon = 10.73 + Math.random() * 0.12;
    const lat = 34.67 + Math.random() * 0.09;
    const name = `Scan ${id.slice(-4).toUpperCase()}`;
    const laser = pick(LASER_LAYERS);
    const anchor = footprints.length ? pick(footprints) : null;
    const siteGroup = anchor?.properties.siteGroup ?? "New Delivery";
    await query(
      `INSERT INTO survey_features (
         id, name, kind, capture_date, resolution_cm, laser_layer,
         status, operator, site_group, geom
       ) VALUES (
         $1, $2, 'scan_point', $3, $4, $5,
         'ready', 'Sim Client', $6,
         ST_SetSRID(ST_GeomFromText($7), 4326)
       )`,
      [id, name, captureDate, 2.0, laser, siteGroup, `POINT(${lon} ${lat})`]
    );
    return {
      label: "Added laser scan point",
      summary: `Added scan point “${name}” at POINT(${lon.toFixed(3)} ${lat.toFixed(3)})`,
      whereLabel: `${name} / ${siteGroup}`,
      featureId: id,
    };
  }

  if (kind === "delete_feature") {
    // Prefer scans; never delete the last footprint
    let deletable =
      footprints.length <= 1
        ? scans
        : [...scans, ...footprints];
    if (!deletable.length) {
      // Fallback to attribute update path below
      const target = pick(live.features);
      const prevStatus = target.properties.status;
      const nextStatus =
        STATUS_CYCLE[
          (STATUS_CYCLE.indexOf(prevStatus) + 1) % STATUS_CYCLE.length
        ];
      await query(
        `UPDATE survey_features SET status = $1, capture_date = $2 WHERE id = $3`,
        [nextStatus, captureDate, target.properties.id]
      );
      return {
        label: "Updated attributes",
        summary: `${target.properties.name}: status ${prevStatus}→${nextStatus}`,
        whereLabel: `${target.properties.name} / ${target.properties.siteGroup}`,
        featureId: target.properties.id,
      };
    }
    const target = pick(deletable);
    await query(`DELETE FROM survey_features WHERE id = $1`, [
      target.properties.id,
    ]);
    return {
      label: "Removed feature",
      summary: `Deleted ${target.properties.kind} “${target.properties.name}”`,
      whereLabel: `${target.properties.name} / ${target.properties.siteGroup}`,
      featureId: target.properties.id,
    };
  }

  if (kind === "reshape_polygon") {
    const target = pick(footprints);
    const dx = randOffset() * 0.4;
    const dy = randOffset() * 0.4;
    await query(
      `UPDATE survey_features
       SET geom = ST_SetSRID(ST_Translate(geom, $1, $2), 4326),
           capture_date = $3,
           status = 'review'
       WHERE id = $4`,
      [dx, dy, captureDate, target.properties.id]
    );
    return {
      label: "Reshaped footprint",
      summary: `Moved footprint “${target.properties.name}” (Δlon ${dx.toFixed(4)}, Δlat ${dy.toFixed(4)})`,
      whereLabel: `${target.properties.name} / ${target.properties.siteGroup}`,
      featureId: target.properties.id,
    };
  }

  // update_attrs
  const target = pick(footprints.length ? footprints : live.features);
  const prevStatus = target.properties.status;
  const prevLayer = target.properties.laserLayer;
  const nextStatus =
    STATUS_CYCLE[(STATUS_CYCLE.indexOf(prevStatus) + 1) % STATUS_CYCLE.length];
  const nextLayer = pick(LASER_LAYERS);
  await query(
    `UPDATE survey_features
     SET status = $1, laser_layer = $2, capture_date = $3
     WHERE id = $4`,
    [nextStatus, nextLayer, captureDate, target.properties.id]
  );
  return {
    label: "Updated attributes",
    summary: `${target.properties.name}: status ${prevStatus}→${nextStatus}, laser ${prevLayer}→${nextLayer}`,
    whereLabel: `${target.properties.name} / ${target.properties.siteGroup}`,
    featureId: target.properties.id,
  };
}

/** Client update + manual store → mutation in PostGIS, then version + log. */
export async function simulateClientUpdate() {
  const live = await getLiveFeatureCollection();
  const mutation = await applyRandomMutation(live);

  const { rows: verRows } = await query<{ next: number }>(
    `SELECT COALESCE(MAX(version), 0) + 1 AS next FROM survey_variations`
  );
  const version = Number(verRows[0].next);
  const variationId = `var-${version}`;

  await query(
    `INSERT INTO survey_variations (id, version, stored_at, label, summary)
     VALUES ($1, $2, now(), $3, $4)`,
    [
      variationId,
      version,
      `${mutation.label} (#${version})`,
      mutation.summary,
    ]
  );

  await query(
    `INSERT INTO survey_feature_versions (
       variation_id, feature_id, name, kind, capture_date, resolution_cm,
       laser_layer, status, operator, site_group, geom
     )
     SELECT
       $1, id, name, kind, capture_date, resolution_cm,
       laser_layer, status, operator, site_group, geom
     FROM survey_features`,
    [variationId]
  );

  await query(
    `INSERT INTO change_events (id, at, what, where_label, feature_id, variation_id)
     VALUES ($1, now(), $2, $3, $4, $5)`,
    [
      `chg-${Date.now()}`,
      mutation.summary,
      mutation.whereLabel,
      mutation.featureId,
      variationId,
    ]
  );

  return getSurveyState();
}

/** Allowlisted tables for the DB browser tab — see also src/lib/tables.ts */

export async function getTableRows(table: BrowsableTable) {
  if (table === "survey_features") {
    const { rows } = await query(
      `SELECT id, name, kind, capture_date, resolution_cm, laser_layer,
              status, operator, site_group, ST_AsText(geom) AS geom_wkt,
              ST_GeometryType(geom) AS geom_type
       FROM survey_features ORDER BY kind, id`
    );
    return rows;
  }
  if (table === "survey_feature_versions") {
    const { rows } = await query(
      `SELECT variation_id, feature_id, name, kind, capture_date, resolution_cm,
              laser_layer, status, operator, site_group, ST_AsText(geom) AS geom_wkt
       FROM survey_feature_versions
       ORDER BY variation_id, feature_id`
    );
    return rows;
  }
  if (table === "survey_variations") {
    const { rows } = await query(
      `SELECT id, version, stored_at, label, summary
       FROM survey_variations ORDER BY version`
    );
    return rows;
  }
  const { rows } = await query(
    `SELECT id, at, what, where_label, feature_id, variation_id
     FROM change_events ORDER BY at DESC`
  );
  return rows;
}

type UpdatePayload = Record<string, string | number | null>;

export async function updateSurveyFeature(
  id: string,
  fields: UpdatePayload
) {
  const allowed = [
    "name",
    "kind",
    "capture_date",
    "resolution_cm",
    "laser_layer",
    "status",
    "operator",
    "site_group",
    "geom_wkt",
  ] as const;

  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  for (const key of allowed) {
    if (!(key in fields)) continue;
    if (key === "geom_wkt") {
      sets.push(`geom = ST_SetSRID(ST_GeomFromText($${i}), 4326)`);
      values.push(fields.geom_wkt);
    } else {
      sets.push(`${key} = $${i}`);
      values.push(fields[key]);
    }
    i += 1;
  }

  if (!sets.length) return;
  values.push(id);
  await query(
    `UPDATE survey_features SET ${sets.join(", ")} WHERE id = $${i}`,
    values
  );
}

export async function updateSurveyVariation(
  id: string,
  fields: UpdatePayload
) {
  const allowed = ["label", "summary", "version"] as const;
  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (!(key in fields)) continue;
    sets.push(`${key} = $${i}`);
    values.push(fields[key]);
    i += 1;
  }
  if (!sets.length) return;
  values.push(id);
  await query(
    `UPDATE survey_variations SET ${sets.join(", ")} WHERE id = $${i}`,
    values
  );
}

export async function updateChangeEvent(id: string, fields: UpdatePayload) {
  const allowed = ["what", "where_label", "feature_id", "variation_id"] as const;
  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (!(key in fields)) continue;
    sets.push(`${key} = $${i}`);
    values.push(fields[key] === "" ? null : fields[key]);
    i += 1;
  }
  if (!sets.length) return;
  values.push(id);
  await query(
    `UPDATE change_events SET ${sets.join(", ")} WHERE id = $${i}`,
    values
  );
}

export async function updateFeatureVersion(
  variationId: string,
  featureId: string,
  fields: UpdatePayload
) {
  const allowed = [
    "name",
    "kind",
    "capture_date",
    "resolution_cm",
    "laser_layer",
    "status",
    "operator",
    "site_group",
    "geom_wkt",
  ] as const;
  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (!(key in fields)) continue;
    if (key === "geom_wkt") {
      sets.push(`geom = ST_SetSRID(ST_GeomFromText($${i}), 4326)`);
      values.push(fields.geom_wkt);
    } else {
      sets.push(`${key} = $${i}`);
      values.push(fields[key]);
    }
    i += 1;
  }
  if (!sets.length) return;
  values.push(variationId, featureId);
  await query(
    `UPDATE survey_feature_versions SET ${sets.join(", ")}
     WHERE variation_id = $${i} AND feature_id = $${i + 1}`,
    values
  );
}

export async function deleteTableRow(args: {
  table: BrowsableTable;
  id?: string;
  variationId?: string;
  featureId?: string;
}) {
  const { table, id, variationId, featureId } = args;

  if (table === "survey_features") {
    if (!id) throw new Error("id required");
    await query(`DELETE FROM survey_features WHERE id = $1`, [id]);
    return;
  }
  if (table === "survey_variations") {
    if (!id) throw new Error("id required");
    // Cascades to survey_feature_versions; change_events.variation_id → NULL
    await query(`DELETE FROM survey_variations WHERE id = $1`, [id]);
    return;
  }
  if (table === "change_events") {
    if (!id) throw new Error("id required");
    await query(`DELETE FROM change_events WHERE id = $1`, [id]);
    return;
  }
  if (table === "survey_feature_versions") {
    if (!variationId || !featureId) {
      throw new Error("variationId + featureId required");
    }
    await query(
      `DELETE FROM survey_feature_versions
       WHERE variation_id = $1 AND feature_id = $2`,
      [variationId, featureId]
    );
  }
}

type InsertPayload = Record<string, string | number | null>;

export async function insertTableRow(
  table: BrowsableTable,
  fields: InsertPayload
) {
  if (table === "survey_features") {
    const id = String(fields.id || "").trim();
    if (!id) throw new Error("id is required");
    const geomWkt = String(fields.geom_wkt || "").trim();
    if (!geomWkt) throw new Error("geom_wkt is required");
    await query(
      `INSERT INTO survey_features (
         id, name, kind, capture_date, resolution_cm, laser_layer,
         status, operator, site_group, geom
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9,
         ST_SetSRID(ST_GeomFromText($10), 4326)
       )`,
      [
        id,
        fields.name ?? id,
        fields.kind ?? "footprint",
        fields.capture_date || null,
        fields.resolution_cm ?? null,
        fields.laser_layer ?? null,
        fields.status ?? "processing",
        fields.operator ?? null,
        fields.site_group ?? null,
        geomWkt,
      ]
    );
    return;
  }

  if (table === "survey_variations") {
    const id = String(fields.id || "").trim();
    if (!id) throw new Error("id is required");
    const version = Number(fields.version);
    if (!Number.isFinite(version)) throw new Error("version is required");
    await query(
      `INSERT INTO survey_variations (id, version, stored_at, label, summary)
       VALUES ($1, $2, now(), $3, $4)`,
      [
        id,
        version,
        fields.label ?? `Manual variation ${version}`,
        fields.summary ?? "Inserted from Database tables tab",
      ]
    );
    return;
  }

  if (table === "change_events") {
    const id = String(fields.id || "").trim();
    if (!id) throw new Error("id is required");
    await query(
      `INSERT INTO change_events (id, at, what, where_label, feature_id, variation_id)
       VALUES ($1, now(), $2, $3, $4, $5)`,
      [
        id,
        fields.what ?? "Manual change event",
        fields.where_label ?? "manual",
        fields.feature_id || null,
        fields.variation_id || null,
      ]
    );
    return;
  }

  if (table === "survey_feature_versions") {
    const variationId = String(fields.variation_id || "").trim();
    const featureId = String(fields.feature_id || "").trim();
    const geomWkt = String(fields.geom_wkt || "").trim();
    if (!variationId || !featureId) {
      throw new Error("variation_id and feature_id are required");
    }
    if (!geomWkt) throw new Error("geom_wkt is required");
    await query(
      `INSERT INTO survey_feature_versions (
         variation_id, feature_id, name, kind, capture_date, resolution_cm,
         laser_layer, status, operator, site_group, geom
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
         ST_SetSRID(ST_GeomFromText($11), 4326)
       )`,
      [
        variationId,
        featureId,
        fields.name ?? featureId,
        fields.kind ?? "footprint",
        fields.capture_date || null,
        fields.resolution_cm ?? null,
        fields.laser_layer ?? null,
        fields.status ?? "processing",
        fields.operator ?? null,
        fields.site_group ?? null,
        geomWkt,
      ]
    );
  }
}
