// Checks the dice overlay: rolls from the /dice tray and screenshots mid-roll and the result.
// Usage: node scripts/dice3d-shots.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:4173";
const out = process.argv[3] ?? "shots-dice3d";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

async function run(name, opts, anim, reduced = false) {
  const ctx = await browser.newContext({ ...opts, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(m.text()); });
  await page.goto(base + "/dice", { waitUntil: "networkidle" });
  if (anim) await page.evaluate((a) => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: a, sound: false })), anim);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("details.dice-expr summary").first().click();
  await page.getByLabel("Würfelausdruck").first().fill(process.env.EXPR ?? "4d6kh3+2d20kh1+1d8+1d100+3");
  await page.locator("details.dice-expr form button").first().click();
  await page.waitForTimeout(anim === "short" ? 250 : 700);
  await page.screenshot({ path: `${out}/${name}_mid.png` });
  await page.waitForSelector(".d3-result", { timeout: 9000 }).catch(() => logs.push("no result card"));
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.screenshot({ path: `${out}/${name}_result.png` });
  const canvas = await page.evaluate(() => !!document.querySelector("#dice3d-scene canvas"));
  await page.mouse.click(10, 10);
  await page.waitForTimeout(200);
  const closed = await page.evaluate(() => !document.querySelector(".d3-result"));
  console.log(`${name}: overflowX=${ov}px canvas=${canvas} closedOnTap=${closed} ${logs.slice(0, 5).join(" | ")}`);
  await ctx.close();
}

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desk = { viewport: { width: 1440, height: 900 } };
await run("phone_on", phone, "on");
await run("phone_short", phone, "short");
await run("phone_reduced", phone, null, true);
await run("desktop_on", desk, "on");
await browser.close();
