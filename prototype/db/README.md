# Local PostGIS setup (Docker)

## Connection (after container is running)

| Setting | Value |
|---------|--------|
| Host | `localhost` |
| Port | `5432` |
| Database | `survey_gis` |
| User | `gis` |
| Password | `gisdemo` |

URL form:

```text
postgresql://gis:gisdemo@localhost:5432/survey_gis
```

## Tables

| Table | Purpose |
|-------|---------|
| `survey_features` | Live spatial features (map “now”) |
| `survey_variations` | Each manual store (v1, v2, …) |
| `survey_feature_versions` | Full geometry+attrs snapshot per variation |
| `change_events` | What / where / when log |

`geom` columns use PostGIS type `geometry(..., 4326)` = WGS84 lon/lat.
