-- ============================================================
-- 03_seed.sql
-- Same demo data as the mock GeoJSON (Sfax coastal corridor)
-- ST_GeomFromText(..., 4326) builds geometry from WKT + CRS
-- ============================================================

-- ----- Live features -----
INSERT INTO survey_features (
  id, name, kind, capture_date, resolution_cm, laser_layer,
  status, operator, site_group, geom
) VALUES
(
  'site-alpha', 'Alpha Coastal Strip', 'footprint', '2026-07-28', 2.5,
  'lidar-dsm-v2', 'ready', 'N. Ben Ali', 'Coastal East',
  ST_GeomFromText(
    'POLYGON((10.72 34.72, 10.78 34.72, 10.78 34.76, 10.72 34.76, 10.72 34.72))',
    4326
  )
),
(
  'site-bravo', 'Bravo Port Sector', 'footprint', '2026-07-30', 3.0,
  'lidar-intensity-v1', 'review', 'S. Khelifi', 'Port Zone',
  ST_GeomFromText(
    'POLYGON((10.79 34.7, 10.85 34.7, 10.85 34.74, 10.79 34.74, 10.79 34.7))',
    4326
  )
),
(
  'site-charlie', 'Charlie Inland Grid', 'footprint', '2026-08-01', 2.0,
  'lidar-dsm-v2', 'processing', 'N. Ben Ali', 'Inland West',
  ST_GeomFromText(
    'POLYGON((10.74 34.66, 10.8 34.66, 10.8 34.69, 10.74 34.69, 10.74 34.66))',
    4326
  )
),
(
  'scan-a1', 'Scan A1', 'scan_point', '2026-07-28', 2.5,
  'lidar-dsm-v2', 'ready', 'N. Ben Ali', 'Coastal East',
  ST_GeomFromText('POINT(10.745 34.74)', 4326)
),
(
  'scan-a2', 'Scan A2', 'scan_point', '2026-07-28', 2.5,
  'lidar-dsm-v2', 'ready', 'N. Ben Ali', 'Coastal East',
  ST_GeomFromText('POINT(10.765 34.735)', 4326)
),
(
  'scan-b1', 'Scan B1', 'scan_point', '2026-07-30', 3.0,
  'lidar-intensity-v1', 'issue', 'S. Khelifi', 'Port Zone',
  ST_GeomFromText('POINT(10.82 34.72)', 4326)
),
(
  'scan-c1', 'Scan C1', 'scan_point', '2026-08-01', 2.0,
  'lidar-dsm-v2', 'processing', 'N. Ben Ali', 'Inland West',
  ST_GeomFromText('POINT(10.77 34.675)', 4326)
);

-- ----- Variations (history metadata) -----
INSERT INTO survey_variations (id, version, stored_at, label, summary) VALUES
(
  'var-1', 1, '2026-07-21T09:15:00Z', 'Initial coastal import',
  'Manual store of Alpha footprint + Scan A1 (lidar-dsm-v1).'
),
(
  'var-2', 2, '2026-07-30T14:40:00Z', 'Port sector added',
  'Client delivered Bravo footprint + scans; Alpha laser layer bumped to v2.'
),
(
  'var-3', 3, '2026-08-01T11:05:00Z', 'Inland grid + status sync',
  'Charlie grid stored; Bravo moved to review; Scan B1 flagged issue.'
);

-- ----- Variation v1 snapshot (Alpha + scan-a1 only, older laser layer) -----
INSERT INTO survey_feature_versions (
  variation_id, feature_id, name, kind, capture_date, resolution_cm,
  laser_layer, status, operator, site_group, geom
)
SELECT
  'var-1', id, name, kind, '2026-07-20'::date, resolution_cm,
  'lidar-dsm-v1', 'ready', operator, site_group, geom
FROM survey_features
WHERE id IN ('site-alpha', 'scan-a1');

-- ----- Variation v2 snapshot -----
INSERT INTO survey_feature_versions (
  variation_id, feature_id, name, kind, capture_date, resolution_cm,
  laser_layer, status, operator, site_group, geom
)
SELECT
  'var-2',
  id,
  name,
  kind,
  capture_date,
  resolution_cm,
  CASE WHEN id = 'site-alpha' THEN 'lidar-dsm-v2' ELSE laser_layer END,
  CASE
    WHEN id IN ('site-bravo', 'scan-b1') THEN 'processing'
    ELSE status
  END,
  operator,
  site_group,
  geom
FROM survey_features
WHERE id IN ('site-alpha', 'site-bravo', 'scan-a1', 'scan-a2', 'scan-b1');

-- ----- Variation v3 snapshot = current live set -----
INSERT INTO survey_feature_versions (
  variation_id, feature_id, name, kind, capture_date, resolution_cm,
  laser_layer, status, operator, site_group, geom
)
SELECT
  'var-3', id, name, kind, capture_date, resolution_cm,
  laser_layer, status, operator, site_group, geom
FROM survey_features;

-- ----- Change feed -----
INSERT INTO change_events (id, at, what, where_label, feature_id, variation_id) VALUES
(
  'chg-1', '2026-07-21T09:15:00Z',
  'Stored variation v1 — Alpha coastal strip',
  'Alpha Coastal Strip / Coastal East', 'site-alpha', 'var-1'
),
(
  'chg-2', '2026-07-30T14:40:00Z',
  'Stored variation v2 — Bravo port sector + laser layer update',
  'Bravo Port Sector / Port Zone', 'site-bravo', 'var-2'
),
(
  'chg-3', '2026-08-01T11:05:00Z',
  'Stored variation v3 — Charlie inland + status changes',
  'Charlie Inland Grid / Inland West', 'site-charlie', 'var-3'
),
(
  'chg-4', '2026-08-01T11:05:00Z',
  'Scan B1 status → issue (intensity drop)',
  'Scan B1 / Port Zone', 'scan-b1', 'var-3'
);
