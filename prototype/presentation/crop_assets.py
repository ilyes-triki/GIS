"""Crop full screenshots into focused assets for the presentation."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "screenshots"
OUT = ROOT / "screenshots" / "crops"
OUT.mkdir(parents=True, exist_ok=True)


def crop(name: str, box: tuple[int, int, int, int], out_name: str, pad=8):
    im = Image.open(SRC / name).convert("RGB")
    x0, y0, x1, y1 = box
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(im.width, x1), min(im.height, y1)
    piece = im.crop((x0, y0, x1, y1))
    # subtle white matte border
    bordered = Image.new("RGB", (piece.width + pad * 2, piece.height + pad * 2), (255, 255, 255))
    bordered.paste(piece, (pad, pad))
    # thin frame
    draw = ImageDraw.Draw(bordered)
    draw.rectangle(
        [0, 0, bordered.width - 1, bordered.height - 1],
        outline=(201, 208, 198),
        width=2,
    )
    path = OUT / out_name
    bordered.save(path, "PNG", optimize=True)
    print(f"crop {out_name} {bordered.size}")
    return path


def main():
    # --- App dashboard (01) 1440x900 ---
    crop("01-app-dashboard.png", (0, 0, 1440, 168), "app-header.png")
    crop("01-app-dashboard.png", (24, 168, 1416, 292), "app-stats.png")
    crop("01-app-dashboard.png", (24, 292, 880, 700), "app-map.png")
    crop("01-app-dashboard.png", (880, 292, 1416, 700), "app-change-feed.png")

    # charts from scrolled shot
    crop("03-app-charts-feed.png", (24, 520, 720, 900), "app-status-chart.png")
    crop("03-app-charts-feed.png", (720, 520, 1416, 900), "app-variations-chart.png")

    # historic + variations
    crop("05-app-historic-variation.png", (24, 168, 1416, 292), "app-historic-banner.png")
    crop("05-app-historic-variation.png", (24, 292, 880, 720), "app-historic-map.png")
    crop("04-app-variations.png", (24, 200, 1416, 880), "app-variations-panel.png")

    # simulate result — map + feed focus
    crop("06-app-after-simulate.png", (24, 168, 1416, 700), "app-simulate-result.png")

    # DB tables
    crop("07-app-db-tables.png", (24, 150, 1416, 280), "app-db-toolbar.png")
    crop("07-app-db-tables.png", (24, 280, 1416, 880), "app-db-table.png")
    crop("08-app-db-add-form.png", (24, 250, 1416, 820), "app-db-add-form.png")

    # --- Grafana ops (10) — expanded sidebar ~200px ---
    crop("10-grafana-ops-dashboard.png", (200, 55, 1440, 210), "grafana-kpis.png")
    crop("10-grafana-ops-dashboard.png", (200, 210, 620, 575), "grafana-feature-status.png")
    crop("10-grafana-ops-dashboard.png", (620, 210, 1030, 575), "grafana-activity.png")
    crop("10-grafana-ops-dashboard.png", (1030, 210, 1440, 575), "grafana-deleted-table.png")
    crop("10-grafana-ops-dashboard.png", (200, 575, 820, 900), "grafana-added-table.png")
    crop("10-grafana-ops-dashboard.png", (820, 575, 1440, 900), "grafana-trend.png")

    # Feature status dashboard (13)
    crop("13-grafana-feature-status.png", (200, 70, 900, 560), "grafana-fs-activity.png")
    crop("13-grafana-feature-status.png", (900, 70, 1440, 280), "grafana-fs-delete-count.png")
    crop("13-grafana-feature-status.png", (900, 280, 1440, 720), "grafana-fs-deleted-rows.png")

    # datasource
    crop("14-grafana-datasources.png", (200, 90, 1440, 520), "grafana-datasource.png")

    print("done", OUT)


if __name__ == "__main__":
    main()
