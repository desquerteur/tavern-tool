import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:4173";
const out = process.argv[3] || "../shots/dice-incident";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
try {
  for (const mode of ["stalled", "failed", "late", "normal"]) {
    const mobile = mode !== "normal";
    const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 780 },
      reducedMotion: mobile ? "reduce" : "no-preference", locale: "de-AT" });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    // Exercise the real renderer; only audio readiness is simulated. Never enter a real campaign.
    await page.addInitScript(test => {
      window.audioWaits = 0;
      window.draws = 0;
      for (const key of ["drawElements", "drawArrays"]) {
        const original = WebGL2RenderingContext.prototype[key];
        WebGL2RenderingContext.prototype[key] = function (...args) {
          window.draws++;
          return original.apply(this, args);
        };
      }
      window.Audio = class extends Audio {
        set src(url) {
          window.audioWaits++;
          if (test === "normal") super.src = url;
          if (test === "late") setTimeout(() => this.oncanplaythrough(), 500);
          if (test === "failed") queueMicrotask(() => this.onerror(new Event("error")));
        }
      };
    }, mode);
    await page.goto(base + "/campaigns/demo?tab=initiative");
    await page.locator(".dice-fab").click();
    await page.locator(".dice-roll").click();
    await page.locator(".d3-scene.show canvas").waitFor();
    await page.waitForFunction(() => window.audioWaits > 0 && window.draws > 10, null, {timeout: 6500});
    await page.screenshot({path:out + "/" + mode + "-roll.png"});
    await page.locator(".d3-result").waitFor({timeout:8500});
    assert.equal(await page.locator(".d3-total").innerText(), await page.locator(".dice-result .dice-total").innerText());
    assert.deepEqual(errors, []);
    console.log("Campaign demo:", mode, await page.evaluate(() => [window.draws, window.audioWaits]), "history and result agree.");
    await page.close();
  }
} finally { await browser.close(); }
