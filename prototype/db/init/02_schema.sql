-- ============================================================
-- 02_schema.sql
-- Tables that mirror the demo: live features + variations + log
-- ============================================================

-- LIVE features currently shown on the map / managed in admin
CREATE TABLE survey_features (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  kind          text NOT NULL CHECK (kind IN ('footprint', 'scan_point')),
  capture_date  date,
  resolution_cm numeric(6,2),
  laser_layer   text,
  status        text NOT NULL CHECK (status IN ('ready', 'processing', 'review', 'issue')),
  operator      text,
  site_group    text,
  -- Spatial column: shape in WGS84 (EPSG:4326) — lon/lat GPS system
  geom          geometry(Geometry, 4326) NOT NULL
);

-- Speed up "what's in this map view?" queries later
CREATE INDEX survey_features_geom_idx
  ON survey_features
  USING GIST (geom);

-- One row per manual store (a variation / version)
CREATE TABLE survey_variations (
  id          text PRIMARY KEY,
  version     integer NOT NULL UNIQUE,
  stored_at   timestamptz NOT NULL DEFAULT now(),
  label       text NOT NULL,
  summary     text NOT NULL
);

-- Full snapshot of each feature at that variation (history kept forever)
CREATE TABLE survey_feature_versions (
  variation_id text NOT NULL REFERENCES survey_variations(id) ON DELETE CASCADE,
  feature_id   text NOT NULL,
  name         text NOT NULL,
  kind         text NOT NULL,
  capture_date date,
  resolution_cm numeric(6,2),
  laser_layer  text,
  status       text NOT NULL,
  operator     text,
  site_group   text,
  geom         geometry(Geometry, 4326) NOT NULL,
  PRIMARY KEY (variation_id, feature_id)
);

CREATE INDEX survey_feature_versions_geom_idx
  ON survey_feature_versions
  USING GIST (geom);

-- Operational change feed (what / where / when)
CREATE TABLE change_events (
  id            text PRIMARY KEY,
  at            timestamptz NOT NULL DEFAULT now(),
  what          text NOT NULL,
  where_label   text NOT NULL,
  feature_id    text,
  variation_id  text REFERENCES survey_variations(id) ON DELETE SET NULL
);

CREATE INDEX change_events_at_idx ON change_events (at DESC);
