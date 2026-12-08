// End-to-end test of the self-hosted Azgaar map: save to a campaign (Firestore emulator), reload, auto-load,
// compare, and load as a second account (player). Also screenshots + overflow at 390x844 and 1440x900.
// Needs: firebase emulators:start --only firestore,auth --project dnd-tavern-tool
//        VITE_USE_EMULATOR=1 npx vite --port 5186 --strictPort
// Usage: node scripts/azgaar-e2e.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:5186";
const out = process.argv[3] ?? "shots-azgaar";
const PROJECT = "dnd-tavern-tool";
const FS = `http://127.0.0.1:8089/v1/projects/${PROJECT}/databases/(default)/documents`;
const CID = "azgaar-test";
mkdirSync(out, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const fsReq = (path, init = {}) =>
  fetch(`${FS}/${path}`, { ...init, headers: { Authorization: "Bearer owner", "Content-Type": "application/json", ...(init.headers ?? {}) } })
    .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j)}`); return j; });

async function signIn(page, email, name) {
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "Anmelden" }).first().click()]);
  await popup.waitForLoadState();
  await popup.getByText(/add new account/i).click();
  await popup.locator("#email-input").fill(email);
  await popup.locator("#display-name-input").fill(name);
  await popup.locator("#sign-in").click();
  await page.waitForFunction(() => !document.querySelector(".login-btn"), null, { timeout: 20000 });
  return page.evaluate(() => new Promise((res, rej) => {
    const r = indexedDB.open("firebaseLocalStorageDb");
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const all = r.result.transaction("firebaseLocalStorage").objectStore("firebaseLocalStorage").getAll();
      all.onsuccess = () => res(all.result.find((x) => x.value?.uid)?.value.uid);
    };
  }));
}

const fmgFrame = (page) => page.frames().find((f) => f.url().includes("/azgaar/"));
async function waitFmg(page, timeout = 120000) {
  await page.waitForFunction(() => {
    const w = document.querySelector("iframe.azg-frame")?.contentWindow;
    return !!(w && w.FMG && w.FMG.mapHistory.length > 0);
  }, null, { timeout, polling: 500 });
}
const stats = (page) => fmgFrame(page).evaluate(async () => {
  const F = window.FMG;
  const text = await F.Services.Save.prepareMapData();
  return { seed: F.options.map.seed, burgs: F.pack.burgs.length - 1, states: F.pack.states.length - 1,
    cultures: F.pack.cultures.length - 1, religions: F.pack.religions.length - 1, mapName: F.options.map.lore.name,
    records: text.split("\r\n"), length: text.length };
});
function compare(a, b) {
  const diff = [];
  const n = Math.max(a.records.length, b.records.length);
  for (let i = 0; i < n; i++) if (a.records[i] !== b.records[i]) diff.push(i);
  return diff;
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const browser = await chromium.launch({ channel: "chrome" });
let failed = false;
const check = (ok, msg) => { log(ok ? "PASS" : "FAIL", msg); if (!ok) failed = true; };
try {
  // DM
  const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const a = await ctxA.newPage();
  a.on("pageerror", (e) => log("pageerror A", e.message));
  await a.goto(`${base}/maps`);
  const uidA = await signIn(a, "dm@example.com", "Test DM");
  log("DM uid", uidA);

  // second account (player)
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const b = await ctxB.newPage();
  b.on("pageerror", (e) => log("pageerror B", e.message));
  await b.goto(`${base}/maps`);
  const uidB = await signIn(b, "player@example.com", "Test Player");
  log("Player uid", uidB);

  await fsReq(`campaigns/${CID}`, { method: "PATCH", body: JSON.stringify({ fields: {
    name: { stringValue: "Azgaar Testkampagne" }, ownerId: { stringValue: uidA },
    members: { arrayValue: { values: [{ stringValue: uidA }, { stringValue: uidB }] } },
    memberNames: { mapValue: { fields: { [uidA]: { stringValue: "Test DM" }, [uidB]: { stringValue: "Test Player" } } } },
    createdAt: { integerValue: String(Date.now()) },
  } }) });

  // generate, save into the campaign as DM, visible to players
  await waitFmg(a);
  await a.screenshot({ path: `${out}/desktop_maps.png` });
  const before = await stats(a);
  log("before", { seed: before.seed, burgs: before.burgs, states: before.states, length: before.length });
  await a.locator(".azg-name").fill("Testwelt");
  await a.locator(".azg-field select").selectOption(CID);
  await a.getByLabel("Für Spieler sichtbar").check();
  const t0 = Date.now();
  await a.locator(".azg-save").click();
  await a.waitForSelector(".azg-status.ok, .azg-status.error", { timeout: 60000 });
  const status = await a.locator(".azg-status").textContent();
  check(/Gespeichert/.test(status), `save: ${status} (${Date.now() - t0} ms)`);
  const list = await fsReq(`campaigns/${CID}/maps`);
  const metaDoc = list.documents?.find((d) => d.fields.kind?.stringValue === "azgaar");
  const mapId = metaDoc?.name.split("/").pop();
  const f = metaDoc?.fields ?? {};
  log("meta", { mapId, chunkCount: f.chunkCount?.integerValue, sizeBytes: f.sizeBytes?.integerValue,
    textBytes: f.textBytes?.integerValue, previewKB: Math.round((f.previewDataUrl?.stringValue.length ?? 0) / 1024),
    createdBy: f.createdBy?.stringValue === uidA, visibleToPlayers: f.visibleToPlayers?.booleanValue });
  check(!!mapId && f.createdBy?.stringValue === uidA && f.visibleToPlayers?.booleanValue === true, "meta doc fields");
  check((f.previewDataUrl?.stringValue ?? "").startsWith("data:image/jpeg") && f.previewDataUrl.stringValue.length < 100_000, "preview JPEG < 100 KB");
  await fsReq(`campaigns/${CID}?updateMask.fieldPaths=activeMapId`, { method: "PATCH", body: JSON.stringify({ fields: { activeMapId: { stringValue: mapId } } }) });

  // DM: reload, open the campaign's active map -> auto-load
  for (const [who, page, before0] of [["DM", a, before], ["Player", b, before]]) {
    await page.goto(`${base}/campaigns/${CID}`);
    await page.getByRole("button", { name: "Weltkarte öffnen" }).first().click({ timeout: 30000 });
    await waitFmg(page);
    await page.waitForSelector(".azg-status", { timeout: 90000 });
    const st = await page.locator(".azg-status").textContent();
    check(/geladen/.test(st), `${who} auto-load: ${st}`);
    const after = await stats(page);
    const diff = compare(before0, after);
    log(`${who} after`, { seed: after.seed, burgs: after.burgs, states: after.states, length: after.length, differingRecords: diff });
    check(after.seed === before0.seed && after.burgs === before0.burgs && after.states === before0.states
      && after.cultures === before0.cultures && after.religions === before0.religions, `${who}: same seed and counts`);
    await page.waitForTimeout(3500); // Azgaar's splash fades out over 3 s
    await page.screenshot({ path: `${out}/${who === "DM" ? "desktop" : "phone"}_campaign_loaded.png` });
    log(`${who} overflowX`, await overflow(page));
  }

  // player cannot see a hidden map: DM hides it, player reload fails to read chunks
  // phone layout on /maps (player) + toolbar expanded
  await b.goto(`${base}/maps`);
  await waitFmg(b);
  await b.waitForTimeout(3500);
  const ovB = await overflow(b);
  await b.screenshot({ path: `${out}/phone_maps.png` });
  await b.locator(".azg-more").click();
  await b.screenshot({ path: `${out}/phone_maps_open.png` });
  check(ovB === 0 && (await overflow(b)) === 0, `phone overflowX ${ovB}`);
  await a.goto(`${base}/maps`);
  await waitFmg(a);
  check((await overflow(a)) === 0, "desktop overflowX 0");

  // player saves to the campaign: hidden, own map
  await b.locator(".azg-field select").selectOption(CID);
  check((await b.getByLabel("Für Spieler sichtbar").count()) === 0, "player sees no visibility checkbox");
  await b.locator(".azg-name").fill("Spielerkarte");
  await b.locator(".azg-save").click();
  await b.waitForSelector(".azg-status.ok, .azg-status.error", { timeout: 60000 });
  check(/Gespeichert/.test(await b.locator(".azg-status").textContent()), `player save: ${await b.locator(".azg-status").textContent()}`);

  // presets: save in "Meine Karten" as DM, apply -> regenerated map
  await a.getByRole("button", { name: "Vorlagen" }).click();
  await a.getByLabel("Name der Vorlage").fill("Testvorlage");
  await a.getByRole("button", { name: "Einstellungen als Vorlage speichern" }).click();
  await a.waitForSelector(".azg-status.ok", { timeout: 20000 });
  await a.getByLabel("Vorlage", { exact: true }).selectOption({ label: "Testvorlage" });
  const seedBefore = (await stats(a)).seed;
  await a.getByRole("button", { name: "Vorlage anwenden" }).click();
  await a.waitForTimeout(1500);
  await waitFmg(a);
  const seedAfter = (await stats(a)).seed;
  check(seedAfter !== seedBefore, `preset applied, new map ${seedBefore} -> ${seedAfter}`);
  await a.waitForTimeout(3500);
  await a.screenshot({ path: `${out}/desktop_presets.png` });
} catch (e) {
  failed = true;
  log("ERROR", e.stack ?? e);
} finally {
  await browser.close();
}
log(failed ? "RESULT: FAIL" : "RESULT: PASS");
process.exit(failed ? 1 : 0);
