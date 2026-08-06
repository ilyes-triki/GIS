/** Client-safe list of tables shown in the DB browser tab. */
export const BROWSABLE_TABLES = [
  "survey_features",
  "survey_variations",
  "survey_feature_versions",
  "change_events",
] as const;

export type BrowsableTable = (typeof BROWSABLE_TABLES)[number];

export function isBrowsableTable(name: string): name is BrowsableTable {
  return (BROWSABLE_TABLES as readonly string[]).includes(name);
}
