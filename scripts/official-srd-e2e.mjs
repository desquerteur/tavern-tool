// Start a local Vite dev/preview server first. No remote requests or sign-in.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:4189").origin;
assert.ok(new URL(origin).hostname === "127.0.0.1", "Use a loopback server");
const output = process.argv[3] ?? "shots-official-srd";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 960 },
      isMobile: width === 390,
      hasTouch: width === 390,
      reducedMotion: "reduce",
    });
    try {
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(12_000);
      const datasetRequests = [];
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (req) => {
        if (/monsters-5e-(20[12]4)[.-]/.test(req.url())) datasetRequests.push(req.url());
      });
      const books = [];
      page.on("request", req => {
        if (/pages-5e-/.test(req.url())) books.push(req.url());
      });
      await page.goto(origin + "/rules");
      const book = page.getByRole("region", { name: "SRD-Volltext" });
      await book.getByText("Playing the Game", { exact: true }).waitFor();
      assert.equal(books.length, 0);
      await book.getByRole("searchbox").fill("Heroic Inspiration");
      await book.getByText("4 Seiten", { exact: true }).waitFor();
      assert.match(await book.getByRole("link", { name: /Seite 8 / }).getAttribute("href"), /5\.2\.1\.pdf#page=8$/);
      assert.equal(books.length, 1);
      assert.match(books[0], /pages-5e-2024/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await page.screenshot({path: join(output, "book-" + width + ".png")});
      await page.getByLabel("Regelwerk", { exact: true }).selectOption("5e-2014");
      await book.getByRole("searchbox").fill("Heroic Inspiration");
      await book.getByText("Keine Treffer.").waitFor();
      await book.getByRole("searchbox").fill("Wild Shape");
      await book.getByRole("link", { name: /Seite 19 / }).waitFor();
      assert.equal(books.length, 2);
      await page.getByRole("button", { name: "Gegenstände", exact: true }).click();
      const items = page.getByRole("region", { name: "SRD-Gegenstände" });
      await items.getByText("431 Einträge · SRD 5.1").waitFor();
      await items.getByLabel("Kategorie").selectOption("magic");
      await items.getByText("240 Einträge · SRD 5.1").waitFor();
      await page.getByLabel("Regelwerk", { exact: true }).selectOption("5e-2024");
      await items.getByText("430 Einträge · SRD 5.2.1").waitFor();
      await items.getByRole("searchbox").fill("Gauntlets of Ogre Power");
      await items.getByText("Gauntlets of Ogre Power", { exact: true }).click();
      await items.locator("details[open] p").filter({ hasText: "19" }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await page.screenshot({path: join(output, "catalog-" + width + ".png")});
      await page.getByRole("button", { name: "Zauber", exact: true }).click();
      await page.getByRole("searchbox", { name: "SRD-Einträge filtern" }).waitFor();
      assert.equal(datasetRequests.length, 0, "Monsters must not load in another tab");

      const tab = page.getByRole("button", { name: "Monster", exact: true });
      await tab.click();
      const section = page.getByRole("region", { name: "Offizielles Monster-Nachschlagewerk" });
      const search = section.getByRole("searchbox");
      const checkStatus = (name) => section.getByRole("status").filter({ hasText: name }).waitFor();
      await checkStatus("330 Monster · SRD 5.2.1");
      assert.deepEqual(datasetRequests.map((url) => /5e-(20[12]4)/.exec(url)[1]), ["2024"]);
      assert.equal(await section.locator("details").count(), 25);
      await section.getByRole("button", { name: "Mehr anzeigen" }).click();
      assert.equal(await section.locator("details").count(), 50);
      await search.fill("not-a-real-creature");
      await section.getByText("Keine Monster gefunden.").waitFor();
      await search.fill("ABOLETH");
      await checkStatus("1 Monster · SRD 5.2.1");
      await section.getByText("Aboleth", { exact: true }).click();
      await section.getByText(/HP 150.*20d10/).waitFor();
      assert.match(await section.getByRole("link", { name: /Seite 258/ }).getAttribute("href"), /5\.2\.1\.pdf#page=258$/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await page.screenshot({path: join(output, "official-srd-2024-" + width + ".png"), fullPage: true});

      await page.getByLabel("Regelwerk", { exact: true }).selectOption("5e-2014");
      await checkStatus("317 Monster · SRD 5.1");
      await search.fill("aboleth");
      await checkStatus("1 Monster · SRD 5.1");
      await section.getByText("Aboleth", { exact: true }).click();
      await section.getByText(/Hit Points 135.*18d10/).waitFor();
      assert.match(await section.getByRole("link", { name: /Seite 261/ }).getAttribute("href"), /5\.1\.pdf#page=261$/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await page.screenshot({path: join(output, "official-srd-2014-" + width + ".png"), fullPage: true});
      assert.deepEqual(datasetRequests.map((url) => /5e-(20[12]4)/.exec(url)[1]), ["2024", "2014"]);

      await section.getByRole("link", { name: "CC BY 4.0 und Quellen" }).click();
      await page.getByRole("heading", { name: "System Reference Document 5.2.1", exact: true }).waitFor();
      assert.deepEqual(errors, []);
      console.log("Official SRD reference passed at " + width + "px");
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
