// End-to-end test of the full-screen world map (/world) against the local emulators only (project demo-tavern).
// DM (desktop 1440x900): the five sections, every generator preset → save into a campaign → reload → identical,
// layer presets, an editor dialog inside the viewport, style preset + style pane, own preset, export.
// Player (phone 390x844): bottom sheet, touch targets, no horizontal scroll, sees only maps marked visible.
// Screenshots of every section at both sizes.
//
// Needs (repo root):
//   firebase emulators:start --only firestore,auth --project demo-tavern
//   $env:VITE_USE_EMULATOR = "1"; npx vite --host 127.0.0.1 --port 5186 --strictPort
// Give the emulators about 20 s after "All emulators ready": a first connection to a cold Firestore emulator
// can log "Could not reach Cloud Firestore backend" once, which the console check at the end reports.
// Usage: node scripts/azgaar-e2e.mjs [baseUrl] [outDir]
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://127.0.0.1:5186";
const out = process.argv[3] ?? "shots-azgaar-gui";
const PROJECT = "demo-tavern";
const FS = `http://127.0.0.1:8089/v1/projects/${PROJECT}/databases/(default)/documents`;
const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const run = Date.now().toString(36);
const CID = `azgaar-e2e-${run}`;
const PASSWORD = "LocalOnly-E2E!";
mkdirSync(out, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// Safety: this test must talk to the emulators, never to production.
assert.match(await (await fetch(`${base}/src/lib/firebase.ts`)).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/, "Vite must run with VITE_USE_EMULATOR=1");

const control = readFileSync("src/lib/azgaarControl.ts", "utf8");
const BUTTON_IDS = [...new Set([...control.matchAll(/btn:\s*"([^"]+)"/g)].map((m) => m[1]))];
const LAYER_IDS = [...new Set([...control.matchAll(/layer:\s*"([^"]+)"/g)].map((m) => m[1]))];
const presetsSrc = readFileSync("src/lib/azgaarPresets.ts", "utf8");
const PRESETS = [...presetsSrc.matchAll(/id: "(tt-[a-z-]+)", name: "([^"]+)"[^\n]*\n\s*options: (null|\{ pins: \{ template: "(\w+)")/g)]
  .map((m) => ({ id: m[1], name: m[2], template: m[4] ?? null }));
assert.equal(PRESETS.length, 7, `expected 7 presets in azgaarPresets.ts, parsed ${PRESETS.length}`);

const fsReq = (path, init = {}) =>
  fetch(`${FS}/${path}`, { ...init, headers: { Authorization: "Bearer owner", "Content-Type": "application/json", ...(init.headers ?? {}) } })
    .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j)}`); return j; });
async function account(label) {
  const email = `azgaar-${label}-${run}@example.test`;
  const r = await fetch(`${AUTH}/accounts:signUp?key=demo-key`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD, displayName: `Test ${label}`, returnSecureToken: true }) });
  assert.equal(r.status, 200, "auth emulator sign-up");
  return { email, uid: (await r.json()).localId };
}
async function signIn(page, email) {
  await page.goto(`${base}/login?next=/maps`);
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/maps", { timeout: 30000 });
}

const fmgFrame = (page) => page.frames().find((f) => f.url().includes("/azgaar/"));
async function waitFmg(page, timeout = 180000) {
  await page.waitForFunction(() => {
    const w = document.querySelector("iframe.azg-frame")?.contentWindow;
    return !!(w && w.FMG && w.FMG.mapHistory.length > 0 && !document.querySelector(".azg-busy"));
  }, null, { timeout, polling: 500 });
}
const stats = (page) => fmgFrame(page).evaluate(async () => {
  const F = window.FMG;
  const text = await F.Services.Save.prepareMapData();
  const records = text.split("\r\n");
  // Record 5 is the drawn SVG. Compared in a canonical form: attributes sorted by name, because the generator
  // writes the same attributes in a different order depending on which style was active before. One leftover of
  // upstream's loader is left out: the empty <g id="oceanBands"> keeps the previous style's presentation
  // attributes (it has no children, so nothing is drawn with them).
  const doc = new DOMParser().parseFromString(records[5], "image/svg+xml");
  const canon = (el) => {
    const attrs = el.id === "oceanBands" && !el.children.length ? ' id="oceanBands"'
      : [...el.attributes].map((a) => ` ${a.name}="${a.value}"`).sort().join("");
    const inner = [...el.childNodes].map((n) => (n.nodeType === 1 ? canon(n) : n.nodeType === 3 ? n.nodeValue : "")).join("");
    return `<${el.tagName}${attrs}>${inner}</${el.tagName}>`;
  };
  if (!doc.querySelector("parsererror")) records[5] = canon(doc.documentElement);
  return { seed: F.options.map.seed, burgs: F.pack.burgs.length - 1, states: F.pack.states.length - 1,
    template: F.options.generation.template, style: F.options.map.style.preset,
    width: F.options.map.graph.width, height: F.options.map.graph.height, records, length: text.length };
});
// Record 0 is the header with the save date; everything else must match.
// Record 5 is the drawn SVG (canonical form, see stats). The generator draws rivers, routes, towns and labels
// for the current window size and zoom (level of detail), so it only matches at the same viewport;
// `dataOnly` leaves it out and compares the map data alone.
const SVG_RECORD = 5;
const differing = (a, b, dataOnly = false) => {
  const diff = [];
  for (let i = 1; i < Math.max(a.records.length, b.records.length); i++) {
    if (dataOnly && i === SVG_RECORD) continue;
    if (a.records[i] !== b.records[i]) diff.push(i);
  }
  return diff;
};
// Where two saves differ: record index, offset and a few characters of each, for the log.
const diffDetail = (a, b) => differing(a, b).slice(0, 3).map((i) => {
  const x = a.records[i] ?? "", y = b.records[i] ?? "";
  let at = 0;
  while (at < Math.min(x.length, y.length) && x[at] === y[at]) at++;
  return `#${i}@${at}/${x.length}|${y.length}: «${x.slice(Math.max(0, at - 40), at + 60)}» ≠ «${y.slice(Math.max(0, at - 40), at + 60)}»`;
}).join("  ");
// Upstream's start screen fades out over a freshly generated or loaded map; screenshots wait for it.
const splashGone = (page) => fmgFrame(page).waitForFunction(() => {
  const l = document.getElementById("loading");
  return !l || getComputedStyle(l).display === "none" || Number(getComputedStyle(l).opacity) === 0;
}, null, { timeout: 20000 }).catch(() => {});
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const clearToast = async (page) => { await page.locator(".azg-toast").click({ timeout: 500 }).catch(() => {}); };
const toast = async (page, re, timeout = 180000) => {
  await page.waitForFunction((src) => new RegExp(src).test(document.querySelector(".azg-toast")?.textContent ?? ""), re.source, { timeout, polling: 300 });
  return page.locator(".azg-toast").textContent();
};
const tab = (page, label) => page.locator(".azg-tabs button", { hasText: label });
const panel = (page) => page.locator(".azg-panel");
async function openSection(page, label) {
  if ((await tab(page, label).getAttribute("aria-selected")) !== "true") await tab(page, label).click();
  await panel(page).waitFor({ state: "visible" });
}
const campaignMaps = async () => ((await fsReq(`campaigns/${CID}/maps`)).documents ?? []).filter((d) => d.fields.kind?.stringValue === "azgaar");
const SECTIONS = ["Erstellen", "Ebenen", "Bearbeiten", "Stil", "Kampagne"];
const slug = (s) => s.toLowerCase();

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
let failed = false;
const check = (ok, msg) => { log(ok ? "PASS" : "FAIL", msg); if (!ok) failed = true; };
try {
  const dm = await account("dm");
  const player = await account("player");
  await fsReq(`campaigns/${CID}`, { method: "PATCH", body: JSON.stringify({ fields: {
    name: { stringValue: "Azgaar Testkampagne" }, ownerId: { stringValue: dm.uid },
    members: { arrayValue: { values: [{ stringValue: dm.uid }, { stringValue: player.uid }] } },
    memberNames: { mapValue: { fields: { [dm.uid]: { stringValue: "Test DM" }, [player.uid]: { stringValue: "Test Player" } } } },
    characterRefs: { arrayValue: {} }, createdAt: { integerValue: String(Date.now()) },
  } }) });

  const localOnly = (ctx) => ctx.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "de-AT", acceptDownloads: true });
  await localOnly(ctxA);
  const a = await ctxA.newPage();
  // Uncaught errors and console errors of the page and the generator frame. Expected and left out: requests to
  // other hosts that this test blocks (localOnly), and the refused read of a hidden map (checked below).
  const errors = [];
  const watch = (page, who) => {
    page.on("pageerror", (e) => { errors.push(`${who} pageerror: ${e.message}`); log("pageerror", who, e.message); });
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const t = m.text();
      if (/net::ERR_FAILED|Failed to load resource/.test(t) && !/127\.0\.0\.1/.test(m.location()?.url ?? "")) return;
      if (/permission-denied|insufficient permissions/i.test(t)) return;
      errors.push(`${who} console: ${t.slice(0, 300)}`);
    });
  };
  watch(a, "DM");
  a.on("dialog", (d) => void d.accept());
  await signIn(a, dm.email);
  // English browser on purpose: the embedded generator must still speak German.
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "en-US" });
  await localOnly(ctxB);
  const b = await ctxB.newPage();
  watch(b, "player");
  b.on("dialog", (d) => void d.accept());
  await signIn(b, player.email);

  /* DM, desktop */
  await a.goto(`${base}/world?campaign=${CID}`);
  await waitFmg(a);
  check((await overflowX(a)) === 0, "desktop: no horizontal scroll");
  check((await a.locator(".azg-tabs button").allTextContents()).map((t) => t.replace(/^\W*\d?/, "")).join("|") === SECTIONS.join("|"),
    "five sections in order: Erstellen, Ebenen, Bearbeiten, Stil, Kampagne");
  await a.locator(".azg-vis").waitFor({ state: "visible", timeout: 20000 }); // the DM's campaign has arrived
  const bar = await a.locator(".azg-top").evaluate((el) => [...el.children].map((c) => c.getAttribute("aria-label") || c.textContent.trim()));
  check(bar.join("|") === "Zurück|Seitenleiste einklappen|Name der Karte|Vorlagen|Für Spieler sichtbar|Speichern", `top bar: ${bar.join(" · ")}`);
  const env = await fmgFrame(a).evaluate(({ buttons, layers }) => ({
    embedded: document.documentElement.classList.contains("tt-embedded"),
    menuHidden: getComputedStyle(document.getElementById("optionsContainer")).display === "none",
    bubbleHidden: getComputedStyle(document.getElementById("assistantBubble")).display === "none",
    lang: document.documentElement.lang,
    missingButtons: buttons.filter((id) => !document.getElementById(id)),
    missingLayers: layers.filter((id) => !window.FMG.Layers.has(id)),
    api: ["regenerateMap"].every((k) => typeof window.FMG[k] === "function") && !!window.FMG.Pins && !!window.FMG.Controllers.StylePresetsEditor,
    bridge: typeof window.TavernBridge?.showPane === "function",
  }), { buttons: BUTTON_IDS, layers: LAYER_IDS });
  check(env.embedded && env.menuHidden && env.bubbleHidden, "Azgaar's own tab menu and help bubble are hidden");
  check(env.lang === "de", `generator language is German (${env.lang})`);
  check(env.missingButtons.length === 0, `all ${BUTTON_IDS.length} menu buttons exist ${env.missingButtons.join(",")}`);
  check(env.missingLayers.length === 0, `all ${LAYER_IDS.length} layers exist ${env.missingLayers.join(",")}`);
  check(env.api && env.bridge, "FMG API and TavernBridge available");
  const frameBox = await a.locator("iframe.azg-frame").boundingBox();
  check(frameBox.x >= 340 && frameBox.width >= 1000 && frameBox.y <= 60, `desktop: side panel docked, map takes the rest (${Math.round(frameBox.width)}x${Math.round(frameBox.height)})`);

  await splashGone(a);
  for (const [i, s] of SECTIONS.entries()) {
    await openSection(a, s);
    if (s === "Kampagne") await a.waitForFunction(() => !/werden geladen/.test(document.querySelector(".azg-panel")?.textContent ?? ""), null, { timeout: 20000 });
    await a.waitForTimeout(400);
    await a.screenshot({ path: `${out}/desktop-1440-${i + 1}-${slug(s)}.png` });
  }

  // every preset: generate → save → (later) reload → identical
  const saved = [];
  for (const [i, p] of PRESETS.entries()) {
    await openSection(a, "Erstellen");
    await clearToast(a);
    await a.getByRole("radio", { name: new RegExp(`^${p.name.replace(/[/()]/g, "\\$&")}`) }).click();
    await a.getByRole("button", { name: "Neu generieren" }).click();
    check(/Neue Karte erzeugt/.test(await toast(a, /Neue Karte erzeugt|nicht|Fehler|Zeitüberschreitung/)), `${p.name}: generated`);
    await waitFmg(a);
    const gen = await stats(a);
    if (p.template) check(gen.template === p.template, `${p.name}: template ${gen.template} (expected ${p.template}), ${gen.states} states, ${gen.burgs} burgs, style ${gen.style}`);
    else check(gen.states > 0, `${p.name}: Azgaar defaults, template ${gen.template}, ${gen.states} states`);
    const name = `Test ${p.name}`;
    await a.locator(".azg-name").fill(name);
    if (i === 0) {
      await openSection(a, "Kampagne");
      await a.locator(".azg-switch", { hasText: "Für Spieler sichtbar" }).locator("input").check();
    }
    await clearToast(a);
    await a.locator(".azg-save").click();
    check(/Gespeichert in/.test(await toast(a, /Gespeichert|fehlgeschlagen/)), `${p.name}: saved`);
    const doc = (await campaignMaps()).find((d) => d.fields.name?.stringValue === name);
    check(!!doc && doc.fields.visibleToPlayers?.booleanValue === (i === 0) && doc.fields.createdBy?.stringValue === dm.uid,
      `${p.name}: meta doc written (${i === 0 ? "visible" : "hidden"}, ${doc?.fields.chunkCount?.integerValue} chunk(s), ${Math.round(Number(doc?.fields.sizeBytes?.integerValue) / 1024)} KB gzip)`);
    saved.push({ ...p, mapName: name, mapId: doc?.name.split("/").pop(), before: await stats(a) });
  }
  check((await campaignMaps()).length === PRESETS.length, `${PRESETS.length} maps in the campaign`);

  // own preset from "Erweitert"
  await openSection(a, "Erstellen");
  await a.getByRole("radio", { name: /^Inselreich/ }).click();
  await a.locator(".azg-panel details.azg-more > summary").first().click();
  await a.getByLabel("Staaten", { exact: true }).fill("5");
  await a.getByLabel("Name der Vorlage").fill("Mein Inselbund");
  await clearToast(a);
  await a.getByRole("button", { name: "Sichern" }).click();
  check(/eigene Vorlage/.test(await toast(a, /Vorlage/)), "own preset saved");
  check((await a.getByRole("radio", { name: /★ Mein Inselbund/ }).getAttribute("aria-checked")) === "true", "own preset listed and selected");
  await a.screenshot({ path: `${out}/desktop-1440-1-erstellen-erweitert.png` });
  const presetDocs = (await fsReq(`campaigns/${CID}/presets`)).documents ?? [];
  check(presetDocs.length === 1 && presetDocs[0].fields.options.mapValue.fields.pins.mapValue.fields.statesNumber?.integerValue === "5", "preset doc holds the adjusted pins");
  // seed + map size: the same seed and settings give the same map
  await a.getByLabel(/^Seed/).fill("424242");
  await a.getByLabel("Kartengröße").selectOption("hd");
  await clearToast(a);
  await a.getByRole("button", { name: "Neu generieren" }).click();
  await toast(a, /Neue Karte erzeugt|nicht|Fehler/);
  const seeded1 = await stats(a);
  check(seeded1.seed === "424242" && seeded1.width === 1920 && seeded1.height === 1080 && seeded1.states > 0 && seeded1.states <= 5,
    `seed and size applied: seed ${seeded1.seed}, ${seeded1.width}x${seeded1.height}, ${seeded1.states} states`);
  await clearToast(a);
  await a.getByRole("button", { name: "Neu generieren" }).click();
  await toast(a, /Neue Karte erzeugt|nicht|Fehler/);
  check(differing(seeded1, await stats(a)).length === 0, "same seed + settings → identical map");

  // Ebenen
  await openSection(a, "Ebenen");
  const on = () => fmgFrame(a).evaluate((ids) => ids.filter((id) => window.FMG.Layers.isOn(id)).sort().join(","), LAYER_IDS);
  await a.getByRole("button", { name: "Physisch" }).click();
  await a.waitForTimeout(600);
  check((await on()) === "coordinates,heightmap,ice,lakes,relief,rivers,scaleBar,vignette", `layer preset "Physisch": ${await on()}`);
  check((await a.getByRole("button", { name: "Physisch" }).getAttribute("aria-pressed")) === "true", "active layer preset is highlighted");
  await a.getByRole("button", { name: "DM-Karte" }).click();
  await a.waitForTimeout(600);
  check((await on()).includes("markers") && (await on()).includes("provinces"), "layer preset \"DM-Karte\" shows markers and provinces");
  await a.getByRole("button", { name: "Spielerkarte" }).click();
  await a.waitForTimeout(600);
  check(!(await on()).includes("markers") && (await on()).includes("states"), "layer preset \"Spielerkarte\" hides markers");
  await a.locator(".azg-chip", { hasText: /^Marker$/ }).click();
  await a.waitForTimeout(400);
  check((await on()).includes("markers") && (await a.locator(".azg-chip", { hasText: /^Marker$/ }).getAttribute("aria-pressed")) === "true", "single layer toggle");
  await a.keyboard.press("Escape");
  await fmgFrame(a).evaluate(() => window.FMG.Layers.toggle("markers"));
  await a.waitForTimeout(400);
  check((await a.locator(".azg-chip", { hasText: /^Marker$/ }).getAttribute("aria-pressed")) === "false", "panel follows layer changes made inside the generator");

  // Bearbeiten: an editor dialog opens inside the viewport
  await openSection(a, "Bearbeiten");
  await a.getByRole("button", { name: "Staaten", exact: true }).click();
  await fmgFrame(a).locator("#statesEditor").waitFor({ state: "visible", timeout: 30000 });
  await a.waitForTimeout(600);
  const inside = () => fmgFrame(a).evaluate(() => [...document.querySelectorAll("#dialogs > .dialog-window:not([hidden])")].map((d) => {
    const r = d.getBoundingClientRect();
    return { title: d.querySelector(".dialog-title")?.textContent, ok: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1, r: [r.left, r.top, r.right, r.bottom].map(Math.round) };
  }));
  let dialogs = await inside();
  check(dialogs.length >= 1 && dialogs.every((d) => d.ok), `desktop: editor dialog inside the map area ${JSON.stringify(dialogs)}`);
  // drag it far off screen: the bridge pulls it back
  await fmgFrame(a).evaluate(() => { const d = document.querySelector("#dialogs > .dialog-window:not([hidden])"); d.style.left = "2400px"; d.style.top = "-300px"; });
  await a.waitForTimeout(500);
  dialogs = await inside();
  check(dialogs.every((d) => d.ok), `desktop: a dialog moved off screen is clamped back ${JSON.stringify(dialogs.map((d) => d.r))}`);
  await a.screenshot({ path: `${out}/desktop-1440-3-bearbeiten-dialog.png` });
  await fmgFrame(a).evaluate(() => window.FMG.Dialog.closeAll());

  // Stil
  await openSection(a, "Stil");
  await a.getByRole("radio", { name: "Atlas" }).click();
  await a.waitForFunction(() => !document.querySelector(".azg-busy"), null, { timeout: 60000 });
  await a.waitForTimeout(800);
  check((await fmgFrame(a).evaluate(() => window.FMG.options.map.style.preset)) === "atlas", "style preset applied");
  check((await a.getByRole("radio", { name: "Atlas" }).getAttribute("aria-checked")) === "true", "active style is highlighted");
  await a.locator(".azg-panel details.azg-more > summary").click();
  await a.getByRole("button", { name: "Stil-Editor öffnen" }).click();
  await a.waitForTimeout(800);
  const pane = await fmgFrame(a).evaluate(() => {
    const o = document.getElementById("options"); const r = o.getBoundingClientRect();
    return { open: document.documentElement.classList.contains("tt-pane") && getComputedStyle(o).display !== "none",
      style: getComputedStyle(document.getElementById("styleContent")).display, tabs: getComputedStyle(o.querySelector(".tab")).display,
      inside: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight };
  });
  check(pane.open && pane.style === "block" && pane.tabs === "none" && pane.inside, `style editor opens as a pane without Azgaar's tab row ${JSON.stringify(pane)}`);
  await a.screenshot({ path: `${out}/desktop-1440-4-stil-details.png` });
  await fmgFrame(a).locator("#ttPaneHead button").click();
  check(await fmgFrame(a).evaluate(() => getComputedStyle(document.getElementById("optionsContainer")).display === "none"), "style pane closes");

  // Kampagne: export
  await openSection(a, "Kampagne");
  for (const [label, ext] of [["Bild (PNG)", ".png"], ["Vektor (SVG)", ".svg"]]) {
    const [download] = await Promise.all([a.waitForEvent("download", { timeout: 60000 }), a.getByRole("button", { name: label }).click()]);
    check(download.suggestedFilename().endsWith(ext), `export ${label}: ${download.suggestedFilename()}`);
  }
  const outside = await fmgFrame(a).evaluate(() => [...document.querySelectorAll("a[href]")].filter((x) => /patreon|discord|reddit|ko-fi|paypal/i.test(x.href) && x.getClientRects().length > 0).length);
  check(outside === 0, "no visible Patreon / social links in the generator");
  check((await a.locator(".azg-credit").textContent()).includes("Azgaar's Fantasy Map Generator") && (await a.locator(".azg-credit a[href='/azgaar/LICENSE']").count()) === 1,
    "MIT licence and credit visible in the panel");
  check((await (await fetch(`${base}/azgaar/LICENSE`)).text()).includes("MIT License"), "upstream LICENSE file is served");

  // reload each saved map → identical
  for (const s of saved) {
    await a.goto(`${base}/world?campaign=${CID}&map=${s.mapId}`);
    await waitFmg(a);
    check(/geladen/.test(await toast(a, /geladen|nicht|unvollständig/)), `${s.name}: auto-load after reload`);
    const after = await stats(a);
    const diff = differing(s.before, after);
    check(after.seed === s.before.seed && diff.length === 0 && after.states === s.before.states && after.burgs === s.before.burgs,
      `${s.name}: identical after reload (seed ${after.seed}, ${after.records.length} records, ${Math.round(after.length / 1024)} KB, differing ${diff.length}) ${diffDetail(s.before, after)}`);
    check((await a.locator(".azg-name").inputValue()) === s.mapName, `${s.name}: name restored`);
  }

  // top bar: collapse the side panel, "Vorlagen" brings the preset list back (last on the desktop: resizing the
  // map area changes what the generator draws, see SVG_RECORD)
  await openSection(a, "Ebenen");
  await a.locator(".azg-menu").click();
  await a.waitForTimeout(400);
  const wide = await a.locator("iframe.azg-frame").boundingBox();
  check(wide.x === 0 && wide.width === 1440 && (await a.locator(".azg-panel").isHidden()), "desktop: side panel collapses, map takes the full width");
  await a.screenshot({ path: `${out}/desktop-1440-0-karte-vollbild.png` });
  await a.locator(".azg-top button", { hasText: "Vorlagen" }).click();
  check((await tab(a, "Erstellen").getAttribute("aria-selected")) === "true" && (await a.getByRole("radio", { name: /^Kontinent/ }).isVisible()),
    "top bar \"Vorlagen\" opens the preset list");
  check((await overflowX(a)) === 0, "desktop: still no horizontal scroll");

  /* Player, phone */
  await b.goto(`${base}/world?campaign=${CID}`);
  await waitFmg(b);
  check((await overflowX(b)) === 0, "phone: no horizontal scroll");
  check((await fmgFrame(b).evaluate(() => document.documentElement.lang)) === "de", "phone (English browser): generator still German");
  const geo = await b.evaluate(() => {
    const f = document.querySelector("iframe.azg-frame").getBoundingClientRect(), t = document.querySelector(".azg-tabs").getBoundingClientRect();
    return { frame: [f.left, f.top, f.width, f.height].map(Math.round), tabsBottom: Math.round(window.innerHeight - t.bottom), tabsH: Math.round(t.height), panel: !!document.querySelector(".azg-panel:not([hidden])") };
  });
  check(geo.frame[0] === 0 && geo.frame[2] === 390 && geo.frame[3] >= 700 && geo.tabsBottom === 0 && !geo.panel, `phone: map fills the screen above the tab row ${JSON.stringify(geo)}`);
  await splashGone(b);
  await b.screenshot({ path: `${out}/phone-390-0-karte.png` });
  for (const [i, s] of SECTIONS.entries()) {
    await openSection(b, s);
    if (s === "Kampagne") await b.waitForFunction(() => !/werden geladen/.test(document.querySelector(".azg-panel")?.textContent ?? ""), null, { timeout: 20000 });
    await b.waitForTimeout(400);
    const m = await b.evaluate(() => {
      const p = document.querySelector(".azg-panel");
      const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest("details:not([open]) > :not(summary)"); };
      const controls = [...document.querySelectorAll(".azg-tabs button, .azg-top button, .azg-top input, .azg-panel button, .azg-panel select, .azg-panel input:not([type=checkbox]), .azg-panel summary, .azg-panel label.azg-switch")].filter(visible);
      const small = controls.map((el) => ({ el: (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 24), h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width) })).filter((c) => c.h < 44 || c.w < 44);
      return { small, count: controls.length, panelOverflow: p.scrollWidth - p.clientWidth, pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
        sheetTop: Math.round(p.getBoundingClientRect().top), sheetBottomGap: Math.round(document.querySelector(".azg-tabs").getBoundingClientRect().top - p.getBoundingClientRect().bottom) };
    });
    check(m.small.length === 0, `phone ${s}: ${m.count} touch targets ≥ 44px ${JSON.stringify(m.small)}`);
    check(m.panelOverflow <= 0 && m.pageOverflow === 0 && m.sheetTop >= 200 && Math.abs(m.sheetBottomGap) <= 1, `phone ${s}: bottom sheet above the tab row, no horizontal scroll ${JSON.stringify({ ...m, small: undefined })}`);
    await b.screenshot({ path: `${out}/phone-390-${i + 1}-${slug(s)}.png` });
  }
  // only the visible map is listed; no DM switch
  check((await b.locator(".azg-map").count()) === 1 && (await b.locator(".azg-map strong").textContent()) === saved[0].mapName, "player: only the map marked visible is listed");
  check((await b.locator(".azg-switch", { hasText: "Für Spieler sichtbar" }).count()) === 0 && (await b.locator(".azg-vis").count()) === 0, "player: no visibility switch");
  await clearToast(b);
  await b.locator(".azg-map").click();
  check(/geladen/.test(await toast(b, /geladen|nicht|unvollständig/)), "player: loads the visible map");
  await waitFmg(b);
  const pl = await stats(b);
  const plDiff = differing(saved[0].before, pl, true);
  check(pl.seed === saved[0].before.seed && pl.states === saved[0].before.states && pl.burgs === saved[0].before.burgs && plDiff.length === 0,
    `player: identical map data on the phone (seed ${pl.seed}, ${pl.states} states, ${pl.burgs} burgs, ${pl.records.length - 2} data records, differing ${plDiff.length}; drawn SVG ${pl.records[SVG_RECORD] === saved[0].before.records[SVG_RECORD] ? "identical" : "redrawn for 390 px"})`);
  check((await b.locator(".azg-panel:not([hidden])").count()) === 0, "phone: sheet closes after loading, map is visible");
  // a hidden map is refused by the rules even with a direct link
  await b.goto(`${base}/world?campaign=${CID}&map=${saved[1].mapId}`);
  await waitFmg(b);
  const denied = await toast(b, /geladen|nicht|unvollständig|permission|insufficient/i);
  check(/nicht freigegeben/.test(denied), `player: direct link to a hidden map is refused (${denied})`);
  // editor dialog on the phone: docked, full width
  await openSection(b, "Bearbeiten");
  await b.getByRole("button", { name: "Staaten", exact: true }).click();
  await fmgFrame(b).locator("#statesEditor").waitFor({ state: "visible", timeout: 30000 });
  await b.waitForTimeout(800);
  const docked = await fmgFrame(b).evaluate(() => { const r = document.querySelector("#dialogs > .dialog-window:not([hidden])").getBoundingClientRect();
    return { r: [r.left, r.top, r.width, r.height].map(Math.round), vw: window.innerWidth, vh: window.innerHeight, overflow: document.documentElement.scrollWidth - window.innerWidth }; });
  check(docked.r[0] === 0 && docked.r[1] === 0 && docked.r[2] === docked.vw && docked.r[3] <= docked.vh && docked.overflow <= 0, `phone: editor dialog docked to the top, full width ${JSON.stringify(docked)}`);
  check((await b.locator(".azg-panel:not([hidden])").count()) === 0 && (await overflowX(b)) === 0, "phone: sheet closed for the editor, still no horizontal scroll");
  await b.screenshot({ path: `${out}/phone-390-3-bearbeiten-dialog.png` });
  await fmgFrame(b).evaluate(() => window.FMG.Dialog.closeAll());
  await openSection(b, "Stil");
  await b.locator(".azg-panel details.azg-more > summary").click();
  await b.getByRole("button", { name: "Stil-Editor öffnen" }).click();
  await b.waitForTimeout(800);
  await b.screenshot({ path: `${out}/phone-390-4-stil-details.png` });
  await fmgFrame(b).locator("#ttPaneHead button").click();

  // DM hides the visible map → the player no longer sees it
  await a.goto(`${base}/world?campaign=${CID}&map=${saved[0].mapId}`);
  await waitFmg(a);
  await toast(a, /geladen/);
  await clearToast(a);
  check((await a.locator(".azg-vis").getAttribute("aria-checked")) === "true", "top bar switch shows the loaded map as visible");
  await a.locator(".azg-vis").click();
  check(/verborgen/.test(await toast(a, /verborgen|nicht geändert/)) && (await a.locator(".azg-vis").getAttribute("aria-checked")) === "false", "DM hides the map with the top bar switch");
  await splashGone(a);
  await a.screenshot({ path: `${out}/desktop-1440-0-topbar-verborgen.png` });
  await b.goto(`${base}/world?campaign=${CID}`);
  await waitFmg(b);
  await openSection(b, "Kampagne");
  await b.waitForFunction(() => !/werden geladen/.test(document.querySelector(".azg-panel")?.textContent ?? ""), null, { timeout: 20000 });
  check((await b.locator(".azg-map").count()) === 0, "player: hidden map is no longer listed");
  await b.screenshot({ path: `${out}/phone-390-5-kampagne-verborgen.png` });
  check(errors.length === 0, `no console errors or uncaught exceptions (${errors.length}) ${errors.slice(0, 8).join(" || ")}`);
} catch (e) {
  failed = true;
  log("ERROR", e.stack ?? e);
} finally {
  await browser.close();
}
log(failed ? "RESULT: FAIL" : "RESULT: PASS");
process.exit(failed ? 1 : 0);
