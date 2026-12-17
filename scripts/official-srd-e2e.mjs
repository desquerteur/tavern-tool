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
  for (const locale of ["de", "en"]) for (const width of [390, 1440]) {
    const context = await browser.newContext({
      locale: locale === "de" ? "de-AT" : "en-US",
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
      const de = locale === "de";
      const other = de ? "en" : "de";
      const label = (german, english) => de ? german : english;
      const combo = name => page.getByRole("combobox", { name, exact: true });
      const language = lang => combo(lang === "de" ? "Sprache" : "Language");
      const ruleset = lang => combo(lang === "de" ? "Regelwerk" : "Ruleset");
      const button = name => page.getByRole("button", { name, exact: true });
      const checkLocale = async lang => {
        await language(lang).waitFor();
        assert.equal(await language(lang).inputValue(), lang);
        assert.equal(await page.locator("html").getAttribute("lang"), lang);
      };
      const switchLocale = async (from, to, edition, tab) => {
        const url = page.url();
        await language(from).selectOption(to);
        await checkLocale(to);
        await page.getByRole("button", { name: tab, exact: true, pressed: true }).waitFor();
        assert.equal(await ruleset(to).inputValue(), edition);
        assert.equal(page.url(), url, "Changing language must not reset the view");
      };
      const checkPdf = async (region, year, number, lang = locale) => {
        const name = new RegExp((lang === "de" ? "Seite " : "Page ") + number + " ");
        const link = region.getByRole("link", { name });
        const file = year === 2024
          ? (lang === "de" ? "DE_SRD_CC_v5.2.1.pdf" : "SRD_CC_v5.2.1.pdf")
          : (lang === "de" ? "SRD_CC_v5.1_DE.pdf" : "SRD_CC_v5.1.pdf");
        assert.ok((await link.getAttribute("href")).endsWith("/" + file + "#page=" + number), file + " page " + number);
      };
      const capture = async (name, fullPage = false) => {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
        await page.screenshot({ path: join(output, [name, locale, width].join("-") + ".png"), fullPage });
      };

      await page.goto(origin + "/rules");
      await checkLocale(locale);
      const book = page.getByRole("region", { name: label("SRD-Volltext", "SRD full text") });
      await book.getByText(label("Die Spielregeln", "Playing the Game"), { exact: true }).waitFor();
      assert.equal(books.length, 0);
      const inspiration = label("Heldische Inspiration", "Heroic Inspiration");
      await book.getByRole("searchbox").fill(inspiration);
      await book.getByText(label("5 Seiten", "4 pages"), { exact: true }).waitFor();
      await checkPdf(book, 2024, 8);
      assert.equal(books.length, 1);
      assert.match(books[0], /pages-5e-2024/);
      await capture("book");
      await ruleset(locale).selectOption("5e-2014");
      await book.locator('a[href*="SRD_CC_v5.1"]').first().waitFor();
      await book.getByRole("searchbox").fill(inspiration);
      await book.getByText(label("Keine Treffer.", "No results.")).waitFor();
      await book.getByRole("searchbox").fill(label("Tiergestalt", "Wild Shape"));
      await checkPdf(book, 2014, label(15, 19));
      assert.equal(books.length, 2);
      assert.match(books[1], /pages-5e-2014/);

      await button(label("Gegenstände", "Items")).click();
      const items = page.getByRole("region", { name: label("SRD-Gegenstände", "SRD items") });
      const entries = label(" Einträge · SRD ", " entries · SRD ");
      await items.getByText("431" + entries + "5.1").waitFor();
      await items.getByLabel(label("Kategorie", "Category")).selectOption("magic");
      await items.getByText("240" + entries + "5.1").waitFor();
      await ruleset(locale).selectOption("5e-2024");
      await items.getByText("430" + entries + "5.2.1").waitFor();
      const gauntlets = label("Panzerhandschuhe der Ogerkraft", "Gauntlets of Ogre Power");
      await items.getByRole("searchbox").fill(gauntlets);
      await items.getByText(gauntlets, { exact: true }).click();
      await items.locator("details[open] p[lang=" + locale + "]").filter({ hasText: "19" }).waitFor();
      await capture("catalog");

      await button(label("Zauber", "Spells")).click();
      const spellFilter = lang => page.getByRole("searchbox", { name: lang === "de" ? "SRD-Einträge filtern" : "Filter SRD entries" });
      // The English rule key is searchable in both languages; the label and open description must change.
      await spellFilter(locale).fill("Fireball");
      await page.getByText(label("Feuerball", "Fireball"), { exact: true }).click();
      const spellBody = lang => page.locator("details[open] p").filter({ hasText: lang === "de" ? "8W6 Feuerschaden" : "8d6 Fire damage" });
      await spellBody(locale).waitFor();
      await switchLocale(locale, other, "5e-2024", label("Spells", "Zauber"));
      assert.equal(await spellFilter(other).inputValue(), "Fireball");
      await page.getByText(label("Fireball", "Feuerball"), { exact: true }).waitFor();
      await spellBody(other).waitFor();
      await switchLocale(other, locale, "5e-2024", label("Zauber", "Spells"));
      await spellBody(locale).waitFor();
      assert.equal(datasetRequests.length, 0, "Monsters must not load in another tab");

      await button(label("Monster", "Monsters")).click();
      const monsters = lang => page.getByRole("region", { name: lang === "de" ? "Offizielles Monster-Nachschlagewerk" : "Official monster reference" });
      const section = monsters(locale);
      const search = section.getByRole("searchbox");
      const checkStatus = async (count, version, lang = locale) => {
        const noun = lang === "de" ? "Monster" : count === 1 ? "monster" : "monsters";
        const status = monsters(lang).getByRole("status");
        await status.filter({ hasText: count + " " + noun + " · SRD " + version }).waitFor();
        assert.equal(await status.innerText(), count + " " + noun + " · SRD " + version);
      };
      const requestedYears = () => datasetRequests.map(url => /5e-(20[12]4)/.exec(url)[1]);
      await checkStatus(330, "5.2.1");
      assert.deepEqual(requestedYears(), ["2024"]);
      assert.equal(await section.locator("details").count(), 25);
      await section.getByRole("button", { name: label("Mehr anzeigen", "Show more") }).click();
      assert.equal(await section.locator("details").count(), 50);
      await search.fill("not-a-real-creature");
      await section.getByText(label("Keine Monster gefunden.", "No monsters found.")).waitFor();
      await search.fill("ABOLETH");
      await checkStatus(1, "5.2.1");
      await section.getByText("Aboleth", { exact: true }).click();
      await section.getByText(label(/TP 150.*20W10/, /HP 150.*20d10/)).waitFor();
      await checkPdf(section, 2024, label(300, 258));
      await capture("official-srd-2024", true);

      await ruleset(locale).selectOption("5e-2014");
      await checkStatus(317, "5.1");
      await search.fill("aboleth");
      await checkStatus(1, "5.1");
      await section.getByText("Aboleth", { exact: true }).click();
      const checkAboleth = async lang => {
        const region = monsters(lang);
        await region.getByText(lang === "de" ? /Trefferpunkte 135.*18W10/ : /Hit Points 135.*18d10/).waitFor();
        await checkPdf(region, 2014, lang === "de" ? 292 : 261, lang);
      };
      await checkAboleth(locale);
      await capture("official-srd-2014", true);
      assert.deepEqual(requestedYears(), ["2024", "2014"]);

      await switchLocale(locale, other, "5e-2014", label("Monsters", "Monster"));
      await checkStatus(1, "5.1", other);
      assert.equal(await monsters(other).getByRole("searchbox").inputValue(), "aboleth");
      await checkAboleth(other);
      assert.deepEqual(requestedYears(), ["2024", "2014", "2014"]);
      if (other === "en") {
        const english = monsters("en");
        const query = english.getByRole("searchbox");
        for (const [name, variant] of [["Swarm of Ravens", false], ["Giant Rat", true]]) {
          await query.fill(name);
          await english.getByText(name, { exact: true }).click();
          const block = await english.locator("details[open]").filter({ hasText: name }).innerText();
          assert.doesNotMatch(block, /Variant: Insect Swarms/);
          assert.equal(block.includes("Variant: Diseased Giant Rats"), variant);
        }
      }
      await monsters(other).getByRole("link", { name: label("CC BY 4.0 and sources", "CC BY 4.0 und Quellen") }).click();
      await page.getByRole("heading", { name: "System Reference Document 5.2.1 (EN)", exact: true }).waitFor();
      const germanNotice = label("System Reference Document ", "Systemreferenzdokument ") + "5.2.1 (DE)";
      await page.getByRole("heading", { name: germanNotice, exact: true }).waitFor();
      await page.reload();
      await checkLocale(other);
      assert.deepEqual(errors, []);
      console.log("Official SRD reference passed: " + locale + " at " + width + "px");
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
