// Loopback production preview or the released site, signed out and read-only.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:8080").origin;
const output = process.argv[3] ?? "shots-bilingual";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const locale of ["de", "en"]) {
    const page = await browser.newPage({ locale, reducedMotion: "reduce", serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    page.setDefaultTimeout(15000);
    for (const route of ["login", "sheet/demo", "characters", "builder", "campaigns", "dice", "initiative", "maps", "rules", "content", "about", "sheet/demo-caster"]) {
      await page.goto(origin + "/" + route);
      await page.locator("main h1,main h2,main .sh-page .sh-grid,main .bld-page button,main .rules-page select").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator("html").getAttribute("lang"), locale);
      for (const width of route === "characters" ? [320, 336, 360, 380, 390, 416, 900, 1200, 1251, 1440] : [390, 1440]) {
        await page.setViewportSize({ width, height: width < 900 ? 844 : 960 });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const layout = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          hamburger: document.querySelector(".hamburger").getBoundingClientRect().width,
          edge: Math.ceil(document.querySelector(".userbox").getBoundingClientRect().right),
        }));
        const context = [locale, route, width, JSON.stringify(layout)].join(" ");
        assert.equal(layout.overflow, 0, context);
        assert.ok(layout.edge <= width && (width >= 900 || layout.hamburger >= 44), context);
        if (route === "sheet/demo" && width === 1440) {
          const inventory = page.locator(".sh-item-name");
          await inventory.filter({ hasText: locale === "de" ? "Kettenpanzer" : "Chain Mail" }).first().waitFor();
          assert.ok((await inventory.allTextContents()).includes(locale === "de" ? "8 Wurfspeere" : "8 Javelins"));
        }
        if (width === 390 || width === 1440) {
          await page.screenshot({ path: join(output, [route.replace("/", "-"), locale, width].join("-") + ".png") });
        }
      }
      console.log(locale, route, "layout passed");
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally { await browser.close(); }
