/**
 * Shared TypeScript types for the drone / laser-layering demo.
 * GeoJSON shapes follow the public GeoJSON spec (RFC 7946).
 */

export type SurveyStatus = "ready" | "processing" | "review" | "issue";

/** Attributes attached to each spatial feature (polygon or point). */
export interface SurveyProperties {
  id: string;
  name: string;
  kind: "footprint" | "scan_point";
  captureDate: string;
  resolutionCm: number;
  laserLayer: string;
  status: SurveyStatus;
  operator: string;
  siteGroup: string;
}

export type SurveyFeature = GeoJSON.Feature<
  GeoJSON.Polygon | GeoJSON.Point,
  SurveyProperties
>;

export type SurveyFeatureCollection = GeoJSON.FeatureCollection<
  GeoJSON.Polygon | GeoJSON.Point,
  SurveyProperties
>;

/** One stored variation = snapshot after a client update + manual store. */
export interface Variation {
  id: string;
  version: number;
  storedAt: string;
  label: string;
  /** Short human summary of what changed in this store. */
  summary: string;
  /** Feature id(s) that changed. */
  changedFeatureIds: string[];
  /** Snapshot of the full dataset at this variation. */
  features: SurveyFeatureCollection;
}

/** Single line in the operational change feed. */
export interface ChangeEvent {
  id: string;
  at: string;
  what: string;
  where: string;
  featureId?: string;
  variationId: string;
}
