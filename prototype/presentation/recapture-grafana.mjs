/**
 * Re-capture Grafana Feature status dashboard only.
 */
import { chromium } from "playwright";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "screenshots");
fs.mkdirSync(OUT, { recursive: true });

const GRAFANA = "http://localhost:3003";
const user = process.env.GRAFANA_USER || "admin";
const pass = process.env.GRAFANA_PASSWORD || "admin";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto(`${GRAFANA}/login`, { waitUntil: "networkidle", timeout: 60000 });
  if (page.url().includes("/login")) {
    await page.fill('input[name="user"]', user);
    await page.fill('input[name="password"]', pass);
    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle", timeout: 30000 }).catch(() => null),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForTimeout(1200);
  }

  await page.goto(`${GRAFANA}/d/bfu3an4vdg0lcb/feature-status?orgId=1&refresh=10s`, {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  await page.waitForTimeout(4000);
  const file = path.join(OUT, "13-grafana-feature-status.png");
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", file);

  // Also refresh ops dashboard top in case useful
  await page.goto(`${GRAFANA}/d/gis-ops-demo?orgId=1&refresh=10s`, {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  await page.waitForTimeout(4000);
  await page.screenshot({
    path: path.join(OUT, "10-grafana-ops-dashboard.png"),
    fullPage: false,
  });
  console.log("saved ops dashboard");

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
