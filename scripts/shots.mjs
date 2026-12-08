// Screenshot every main screen at phone (390x844) and desktop (1440x900) and report horizontal overflow.
// Usage: node scripts/shots.mjs [baseUrl] [outDir] [paths...]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:4173";
const out = process.argv[3] ?? "shots";
const paths = process.argv.slice(4).length ? process.argv.slice(4) : ["/characters", "/builder", "/campaigns", "/dice", "/initiative", "/maps", "/rules", "/content"];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
for (const [name, vp] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: name === "phone" ? 2 : 1, isMobile: name === "phone", hasTouch: name === "phone" });
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: "networkidle" }).catch(() => {});
    await page.waitForTimeout(500);
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const file = `${out}/${name}${p.replace(/[\/?&=]/g, "_") || "_root"}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(`${name} ${p} overflowX=${ov}px -> ${file}`);
  }
  await page.close();
}
await browser.close();

