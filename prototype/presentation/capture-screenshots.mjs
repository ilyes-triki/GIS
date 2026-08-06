/**
 * Capture presentation screenshots from the Next.js app + Grafana.
 * Run: node presentation/capture-screenshots.mjs
 */
import { chromium } from "playwright";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "screenshots");
fs.mkdirSync(OUT, { recursive: true });

const APP = "http://localhost:3000";
const GRAFANA = "http://localhost:3003";

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
  return file;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });

  // ----- APP: Dashboard -----
  await page.goto(APP, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2500);
  await shot(page, "01-app-dashboard");

  // Map area focus (scroll to map)
  const map = page.locator(".leaflet-container").first();
  if (await map.count()) {
    await map.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await shot(page, "02-app-map");
  }

  // Charts section
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.45));
  await page.waitForTimeout(500);
  await shot(page, "03-app-charts-feed");

  // Variations panel
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await shot(page, "04-app-variations");

  // Select historic variation if present
  const varBtn = page.locator("button", { hasText: /v1 —/ }).first();
  if (await varBtn.count()) {
    await varBtn.click();
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    await shot(page, "05-app-historic-variation");
    const back = page.locator("button", { hasText: /Back to live/ }).first();
    if (await back.count()) await back.click();
    await page.waitForTimeout(800);
  }

  // Simulate client update
  await page.evaluate(() => window.scrollTo(0, 0));
  const sim = page.locator("button", { hasText: /Simulate client update/ }).first();
  if (await sim.count()) {
    await sim.click();
    await page.waitForTimeout(2000);
    await shot(page, "06-app-after-simulate");
  }

  // Database tables tab
  const dbTab = page.locator("button", { hasText: /Database tables/ }).first();
  await dbTab.click();
  await page.waitForTimeout(1500);
  await shot(page, "07-app-db-tables");

  const addBtn = page.locator("button", { hasText: /^Add row$/ }).first();
  if (await addBtn.count()) {
    await addBtn.click();
    await page.waitForTimeout(800);
    await shot(page, "08-app-db-add-form");
  }

  // ----- Grafana -----
  await page.goto(`${GRAFANA}/login`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1000);

  if (page.url().includes("/login")) {
    await page.fill('input[name="user"]', "admin");
    await page.fill('input[name="password"]', "admin");
    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle", timeout: 30000 }).catch(() => null),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForTimeout(1500);
  }

  // If forced password change, skip by going straight to dashboard
  if (page.url().includes("change-password") || page.url().includes("login")) {
    await page.goto(`${GRAFANA}/d/gis-ops-demo/gis-ops-postgis-trackers?orgId=1`, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
  }

  await page.goto(`${GRAFANA}/?orgId=1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2000);
  await shot(page, "09-grafana-home");

  await page.goto(`${GRAFANA}/d/gis-ops-demo?orgId=1&refresh=10s`, {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  await page.waitForTimeout(4000);
  await shot(page, "10-grafana-ops-dashboard");

  // Scroll lower panels (trackers)
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(1500);
  await shot(page, "11-grafana-ops-trackers");

  await page.evaluate(() => window.scrollTo(0, 1200));
  await page.waitForTimeout(1500);
  await shot(page, "12-grafana-ops-tables-trends");

  await page.goto(`${GRAFANA}/d/bfu3an4vdg0lcb/feature-status?orgId=1`, {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  await page.waitForTimeout(2500);
  await shot(page, "13-grafana-feature-status");

  await page.goto(`${GRAFANA}/connections/datasources`, {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(1500);
  await shot(page, "14-grafana-datasources");

  await browser.close();
  console.log("done →", OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
