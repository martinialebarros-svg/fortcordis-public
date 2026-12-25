import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "frontend", "package.json"));
const { chromium } = require("playwright-core");

const instance = JSON.parse(readFileSync(process.env.VERIFY_INSTANCE, "utf8"));
const origin = process.env.VERIFY_UI_URL;
const evidenceDir = instance.evidence_dir;
const screenshot = `${evidenceDir}/login-ui.png`;

const browser = await chromium.launch(
  process.env.VERIFICATION_CHROME
    ? { executablePath: process.env.VERIFICATION_CHROME }
    : { channel: process.env.VERIFICATION_CHROME_CHANNEL || "chrome" },
);
const context = await browser.newContext();
const page = await context.newPage();
page.setDefaultTimeout(120_000);
const report = { ok: false, origin, steps: [] };
try {
  await context.route((url) => url.hostname !== "127.0.0.1" && url.hostname !== "localhost", (route) => route.abort());
  await page.goto(origin);
  await page.locator("#email").fill(instance.email);
  await page.locator("#password").fill(instance.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => url.pathname === "/dashboard");
  await page.getByRole("link", { name: "Agenda" }).waitFor();
  await page.screenshot({ path: screenshot, fullPage: false });
  report.steps.push({ id: "login-ui", landed: "/dashboard", saw: "Agenda" });
  report.ok = true;
  report.screenshot = screenshot;
} finally {
  writeFileSync(`${evidenceDir}/login-ui.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
if (!report.ok) process.exit(1);
console.log(JSON.stringify({ ok: true, evidence: `${evidenceDir}/login-ui.json` }));
