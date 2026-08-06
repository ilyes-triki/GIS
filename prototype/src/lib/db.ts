import { Pool, types } from "pg";

// Keep DATE columns as 'YYYY-MM-DD' strings (avoid timezone day-shift)
types.setTypeParser(1082, (val) => val);

/**
 * Shared Postgres pool for API routes.
 * Connects to the Docker PostGIS container (see docker-compose.yml).
 */
const globalForPg = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString:
      process.env.DATABASE_URL ??
      "postgresql://gis:gisdemo@localhost:5432/survey_gis",
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pool;
}

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[]
) {
  return pool.query<T>(text, params);
}
