-- ============================================================
-- 01_extensions.sql
-- Runs automatically the FIRST time the PostGIS container starts
-- (folder is mounted into /docker-entrypoint-initdb.d)
-- ============================================================

-- PostGIS adds spatial types (geometry) and functions (ST_*)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Confirm it loaded (you'll also see this in psql later)
SELECT postgis_full_version();
