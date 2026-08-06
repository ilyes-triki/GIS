/**
 * Mock GeoJSON seed: drone survey footprints + laser scan points.
 * Coordinates are WGS84 (EPSG:4326) — lon, lat order (GeoJSON standard).
 * Area: coastal corridor near Sfax, Tunisia (demo only, not real survey data).
 */

import type {
  ChangeEvent,
  SurveyFeatureCollection,
  Variation,
} from "@/types/survey";

/** Current working set shown on the map (starts as variation v3). */
export const initialFeatures: SurveyFeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [10.72, 34.72],
            [10.78, 34.72],
            [10.78, 34.76],
            [10.72, 34.76],
            [10.72, 34.72],
          ],
        ],
      },
      properties: {
        id: "site-alpha",
        name: "Alpha Coastal Strip",
        kind: "footprint",
        captureDate: "2026-07-28",
        resolutionCm: 2.5,
        laserLayer: "lidar-dsm-v2",
        status: "ready",
        operator: "N. Ben Ali",
        siteGroup: "Coastal East",
      },
    },
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [10.79, 34.7],
            [10.85, 34.7],
            [10.85, 34.74],
            [10.79, 34.74],
            [10.79, 34.7],
          ],
        ],
      },
      properties: {
        id: "site-bravo",
        name: "Bravo Port Sector",
        kind: "footprint",
        captureDate: "2026-07-30",
        resolutionCm: 3.0,
        laserLayer: "lidar-intensity-v1",
        status: "review",
        operator: "S. Khelifi",
        siteGroup: "Port Zone",
      },
    },
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [10.74, 34.66],
            [10.8, 34.66],
            [10.8, 34.69],
            [10.74, 34.69],
            [10.74, 34.66],
          ],
        ],
      },
      properties: {
        id: "site-charlie",
        name: "Charlie Inland Grid",
        kind: "footprint",
        captureDate: "2026-08-01",
        resolutionCm: 2.0,
        laserLayer: "lidar-dsm-v2",
        status: "processing",
        operator: "N. Ben Ali",
        siteGroup: "Inland West",
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [10.745, 34.74] },
      properties: {
        id: "scan-a1",
        name: "Scan A1",
        kind: "scan_point",
        captureDate: "2026-07-28",
        resolutionCm: 2.5,
        laserLayer: "lidar-dsm-v2",
        status: "ready",
        operator: "N. Ben Ali",
        siteGroup: "Coastal East",
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [10.765, 34.735] },
      properties: {
        id: "scan-a2",
        name: "Scan A2",
        kind: "scan_point",
        captureDate: "2026-07-28",
        resolutionCm: 2.5,
        laserLayer: "lidar-dsm-v2",
        status: "ready",
        operator: "N. Ben Ali",
        siteGroup: "Coastal East",
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [10.82, 34.72] },
      properties: {
        id: "scan-b1",
        name: "Scan B1",
        kind: "scan_point",
        captureDate: "2026-07-30",
        resolutionCm: 3.0,
        laserLayer: "lidar-intensity-v1",
        status: "issue",
        operator: "S. Khelifi",
        siteGroup: "Port Zone",
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [10.77, 34.675] },
      properties: {
        id: "scan-c1",
        name: "Scan C1",
        kind: "scan_point",
        captureDate: "2026-08-01",
        resolutionCm: 2.0,
        laserLayer: "lidar-dsm-v2",
        status: "processing",
        operator: "N. Ben Ali",
        siteGroup: "Inland West",
      },
    },
  ],
};

function cloneFeatures(
  fc: SurveyFeatureCollection
): SurveyFeatureCollection {
  return JSON.parse(JSON.stringify(fc)) as SurveyFeatureCollection;
}

/** Seeded variation history so the UI has past versions on first load. */
export function buildSeedVariations(): Variation[] {
  const v1Features = cloneFeatures(initialFeatures);
  // v1: only Alpha + one scan, older laser layer
  v1Features.features = v1Features.features.filter((f) =>
    ["site-alpha", "scan-a1"].includes(f.properties.id)
  );
  v1Features.features.forEach((f) => {
    f.properties.laserLayer = "lidar-dsm-v1";
    f.properties.status = "ready";
    f.properties.captureDate = "2026-07-20";
  });

  const v2Features = cloneFeatures(initialFeatures);
  // v2: Alpha + Bravo, Charlie not yet stored
  v2Features.features = v2Features.features.filter((f) =>
    ["site-alpha", "site-bravo", "scan-a1", "scan-a2", "scan-b1"].includes(
      f.properties.id
    )
  );
  const bravo = v2Features.features.find(
    (f) => f.properties.id === "site-bravo"
  );
  if (bravo) bravo.properties.status = "processing";
  const scanB = v2Features.features.find(
    (f) => f.properties.id === "scan-b1"
  );
  if (scanB) scanB.properties.status = "processing";

  const v3Features = cloneFeatures(initialFeatures);

  return [
    {
      id: "var-1",
      version: 1,
      storedAt: "2026-07-21T09:15:00.000Z",
      label: "Initial coastal import",
      summary:
        "Manual store of Alpha footprint + Scan A1 (lidar-dsm-v1).",
      changedFeatureIds: ["site-alpha", "scan-a1"],
      features: v1Features,
    },
    {
      id: "var-2",
      version: 2,
      storedAt: "2026-07-30T14:40:00.000Z",
      label: "Port sector added",
      summary:
        "Client delivered Bravo footprint + scans; Alpha laser layer bumped to v2.",
      changedFeatureIds: [
        "site-bravo",
        "scan-a2",
        "scan-b1",
        "site-alpha",
      ],
      features: v2Features,
    },
    {
      id: "var-3",
      version: 3,
      storedAt: "2026-08-01T11:05:00.000Z",
      label: "Inland grid + status sync",
      summary:
        "Charlie grid stored; Bravo moved to review; Scan B1 flagged issue.",
      changedFeatureIds: [
        "site-charlie",
        "scan-c1",
        "site-bravo",
        "scan-b1",
      ],
      features: v3Features,
    },
  ];
}

export function buildSeedChangeEvents(): ChangeEvent[] {
  return [
    {
      id: "chg-1",
      at: "2026-07-21T09:15:00.000Z",
      what: "Stored variation v1 — Alpha coastal strip",
      where: "Alpha Coastal Strip / Coastal East",
      featureId: "site-alpha",
      variationId: "var-1",
    },
    {
      id: "chg-2",
      at: "2026-07-30T14:40:00.000Z",
      what: "Stored variation v2 — Bravo port sector + laser layer update",
      where: "Bravo Port Sector / Port Zone",
      featureId: "site-bravo",
      variationId: "var-2",
    },
    {
      id: "chg-3",
      at: "2026-08-01T11:05:00.000Z",
      what: "Stored variation v3 — Charlie inland + status changes",
      where: "Charlie Inland Grid / Inland West",
      featureId: "site-charlie",
      variationId: "var-3",
    },
    {
      id: "chg-4",
      at: "2026-08-01T11:05:00.000Z",
      what: "Scan B1 status → issue (intensity drop)",
      where: "Scan B1 / Port Zone",
      featureId: "scan-b1",
      variationId: "var-3",
    },
  ];
}

/** Also written as static GeoJSON for optional Grafana / PostGIS experiments. */
export { initialFeatures as mockGeoJSON };
