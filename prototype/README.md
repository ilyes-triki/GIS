# GIS Admin Prototype

Interview demo: **view · manage · log · version** spatial survey data on **PostGIS**.

## Quick start

```bash
docker compose up -d
npm install
npm run dev
```

| Service | URL |
|---------|-----|
| Admin app | http://localhost:3000 |
| Grafana (optional) | http://localhost:3003 |
| PostGIS | localhost:5432 / `survey_gis` / `gis` / `gisdemo` |

## Docs

| Doc | Use |
|-----|-----|
| [PROJECT_REPORT.md](./PROJECT_REPORT.md) | Achievements + full step log |
| [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) | What to click in the interview |
| [EXPLANATIONS.md](./EXPLANATIONS.md) | GIS terms + how modules work |
| [STACK.md](./STACK.md) | Tech stack + run notes |
| [GRAFANA.md](./GRAFANA.md) | Grafana ↔ PostGIS setup |
| [db/README.md](./db/README.md) | DB connection cheat sheet |
| [../COMPANY_NEED.md](../COMPANY_NEED.md) | Company need brief |
| [../AGENT_PROMPT.md](../AGENT_PROMPT.md) | Original build prompt |

## Tabs in the app

1. **Dashboard** — map, stats, charts, change feed, variations, simulate  
2. **Database tables** — live PostGIS rows (Add / Edit / Delete)
