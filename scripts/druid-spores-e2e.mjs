import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-druid-spores";
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome" });
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const sleeping = ms => new Promise(resolve => setTimeout(resolve, ms));
const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" },
    body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, `${path}: ${r.status === 200 ? "" : await r.text()}`);
  return (await r.json()).fields;
}
async function persisted(path, a, check) {
  for (let i = 0; i < 30; i++) {
    const data = await request(path, a);
    if (check(data)) return data;
    await sleeping(150);
  }
  assert.fail("Persisted state did not match: " + path);
}
async function account(kind, width) {
  const p = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(30000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  p.on("pageerror", e => console.error("pageerror", e));
  const email = `spores-${kind}-${run}@example.test`;
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  assert.equal(r.status, 200);
  const a = await r.json();
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");
  return [p, a];
}
function druid(a, name, extra = {}) {
  return {
    ownerId: a.localId, name, className: "Druid", subclass: "Circle of the Land", level: 3,
    species: "Elf", background: "Acolyte", abilities: { str: 10, dex: 12, con: 12, int: 10, wis: 14, cha: 10 },
    maxHp: 24, currentHp: 12, tempHp: 0, ac: 11, speed: 30, skillProficiencies: [], savingThrows: ["int", "wis"],
    spells: ["Guidance", "Mending", "Produce Flame", "Healing Word", "Entangle", "Goodberry", "Speak with Animals", "Barkskin"],
    equipment: ["Quarterstaff"], features: [], notes: "Keep these notes", coins: { gp: 17, cp: 0, sp: 0, ep: 0, pp: 0 },
    ...extra,
  };
}
async function shot(p, name) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.screenshot({ timeout: 60000, path: `${out}/${name}.png`, fullPage: true });
}
const row = (p, spell) => p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + spell) }) });
async function importPack(p) {
  await p.goto(base + "/content");
  await p.locator("input[type=file]").setInputFiles(fileURLToPath(new URL("../tests/fixtures/spores-tce.json", import.meta.url)));
  await p.getByText("1 Einträge importiert.", { exact: true }).waitFor();
}
async function getPackId(a) {
  const r = await fetch(`${store}/users/${a.localId}/content`, { headers: { Authorization: "Bearer " + a.idToken } });
  assert.equal(r.status, 200);
  const { documents } = await r.json();
  assert.equal(documents.length, 1);
  assert.equal(documents[0].fields.sporesVersion.integerValue, "1");
  return documents[0].name.split("/").at(-1);
}

async function build(p, a, edition, level) {
  const name = `Spores ${edition} Druid`;
  await p.goto(base + "/builder?level=" + level);
  const next = () => b(p, "Weiter →").click();
  const pick = async (label, action) => {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  };
  await p.getByRole("button", { name: new RegExp("Regeln " + edition) }).click();
  await next();
  await pick("Druid", "Klasse wählen");
  for (const skill of ["Animal Handling", "Nature"]) await b(p, skill).click();
  const spores = b(p, "Circle of Spores · TCE · privater Import");
  await spores.click();
  assert.equal(await spores.getAttribute("aria-pressed"), "true");
  await b(p, "Circle of the Land").waitFor();
  if (edition === 2024) await p.getByRole("radio", { name: "Warden", exact: true }).check();
  await shot(p, `${edition}-builder-class`);
  await next();
  await pick(edition === 2014 ? "Hill Dwarf" : "Elf", "Spezies wählen");
  if (edition === 2024) await chooseElf(p);
  await next();
  await p.getByRole("tab", { name: "Point Buy" }).click();
  await next();
  await pick("Acolyte", "Hintergrund wählen");
  if (edition === 2024) {
    await p.getByLabel("Zauberattribut").selectOption("wis");
    await p.getByLabel("Erster Cantrip").selectOption("Sacred Flame");
    await p.getByLabel("Zweiter Cantrip").selectOption("Thaumaturgy");
    await p.getByLabel("Zauber Grad 1").selectOption("Shield of Faith");
    await b(p.locator(".bld-bonus-row").nth(0), "Intelligence").click();
    await b(p.locator(".bld-bonus-row").nth(1), "Wisdom").click();
  }
  await next();
  await completeEquipment(p);
  await next();
  await p.getByText(/Bonus-Cantrip und immer vorbereitete Zauber.*Chill Touch/).waitFor();
  if (edition === 2014) assert(!(await p.getByText(/Bonus-Cantrip und immer vorbereitete Zauber.*Gentle Repose/).count()));
  const unselected = p.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
  for (let i = 0; i < 10 && await unselected.count(); i++) await unselected.first().click();
  if (edition === 2024) assert.equal(await p.locator(".bld-spell.on").count(), 2, "Warden keeps the base quota");
  await p.locator(".bld-spell-tab").last().click();
  for (let i = 0; i < 20 && await unselected.count(); i++) await unselected.first().click();
  await shot(p, `${edition}-builder-spells`);
  await next();
  await p.locator("#bld-name").fill(name);
  await b(p, "Speichern").click();
  await p.waitForURL("**/sheet/*");
  const id = p.url().split("/").at(-1);
  const data = await request(`users/${a.localId}/characters/${id}`, a);
  assert.equal(data.sporesPackId.stringValue, await getPackId(a));
  assert.equal(data.subclass.stringValue, "Circle of Spores");
  if (edition === 2024) assert(data.features.arrayValue.values.some(n => n.stringValue === "Primal Order: Warden"));
  assert(!data.spells.arrayValue.values.some(n => n.stringValue === "Chill Touch"));
  assert.equal(data.landTerrain, undefined);
  assert.doesNotMatch(JSON.stringify(data), /Synthetic fixture text/);
}

try {
  const [mobile, player] = await account("mobile", 390);
  const [desk, dm] = await account("desktop", 1440);
  await importPack(mobile);
  await importPack(desk);
  await build(mobile, player, 2014, 2);
  await build(desk, dm, 2024, 3);

  const revised = `users/${dm.localId}/characters/choose-${run}`;
  await request(revised, dm, druid(dm, "Choose Spores", { ruleset: "5e-2024", subclass: "", level: 3 }));
  await desk.goto(base + "/sheet/choose-" + run + "?tab=spells");
  await b(desk, "Unterklasse wählen").click();
  const dialog = desk.getByRole("dialog", { name: "Stufenaufstieg" });
  const choice = dialog.getByRole("button", { name: /Circle of Spores.*TCE/ });
  await choice.click();
  const feature = dialog.locator(".lu-feats li").filter({ hasText: "Halo of Spores" });
  assert.match(await feature.innerText(), /3/);
  await shot(desk, "2024-guided-subclass-desktop");
  await b(dialog, "Circle of Spores wählen").click();
  await b(dialog, "Weiter").click();
  await b(dialog, "Weiter").click();
  await b(dialog, "Übernehmen").click();
  await dialog.waitFor({ state: "hidden" });
  const stored = await persisted(revised, dm, d => d.sporesPackId?.stringValue);
  assert.equal(stored.subclass.stringValue, "Circle of Spores");
  assert.doesNotMatch(JSON.stringify(stored), /Synthetic fixture text/);
  await row(desk, "Chill Touch").waitFor();
  await row(desk, "Gentle Repose").waitFor();

  const advance = `users/${dm.localId}/characters/advance-${run}`;
  await request(advance, dm, druid(dm, "Advance Spores", {
    ruleset: "5e-2024", subclass: "Circle of Spores", sporesPackId: stored.sporesPackId.stringValue, level: 4,
    spells: ["Guidance", "Mending", "Produce Flame", "Healing Word", "Entangle", "Goodberry", "Speak with Animals",
      "Barkskin", "Moonbeam", "Spike Growth", "Cure Wounds", "Thunderwave"],
  }));
  await desk.goto(base + "/sheet/advance-" + run + "?tab=spells");
  await row(desk, "Chill Touch").waitFor();
  assert.equal(await row(desk, "Animate Dead").count(), 0);
  await b(desk, "Level Up").click();
  await keepStartingClass(desk);
  await dialog.getByRole("button", { name: /Was ist neu/ }).click();
  await dialog.getByText(/Sporen-Zauber ohne Auswahlkosten: .*Animate Dead/).waitFor();
  await b(dialog, "Aufsteigen").click();
  await dialog.waitFor({ state: "hidden" });
  await row(desk, "Animate Dead").waitFor();
  const advanced = await request(advance, dm);
  assert.equal(advanced.level.integerValue, "5");
  assert(!advanced.spells.arrayValue.values.some(n => n.stringValue === "Animate Dead"));

  const later = `users/${player.localId}/characters/later-${run}`;
  const cid = "spores-" + run;
  const camp = `campaigns/${cid}`;
  const cfg = allowHomebrew => ({
    ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Imports",
    level: 14, settings: { allowHomebrew }, createdAt: run,
  });
  const playerPack = await getPackId(player);
  await request(camp, dm, cfg(true));
  await request(later, player, druid(player, "Later Spores", {
    campaignId: cid, ruleset: "5e-2024", subclass: "Circle of Spores", sporesPackId: playerPack, level: 14,
    spells: ["Guidance", "Mending", "Produce Flame", "Blight", "Healing Word", "Entangle"],
  }));
  await mobile.goto(base + "/sheet/later-" + run + "?tab=spells");
  await row(mobile, "Contagion").waitFor();
  assert.equal(await row(mobile, "Blight").count(), 1);
  await mobile.getByRole("tab", { name: /Merkmale/ }).click();
  await mobile.locator("summary").filter({ hasText: "Fungal Body" }).click();
  await mobile.getByText(/Synthetic fixture text 6/).waitFor();
  await shot(mobile, "spores-sheet-level14-mobile");
  await request(camp, dm, cfg(false));
  await mobile.getByText(/TCE-Import in diesem Bogen nicht verfügbar/).waitFor();
  await mobile.getByRole("tab", { name: "Zauber", exact: true }).click();
  await row(mobile, "Blight").waitFor();
  assert.equal(await row(mobile, "Contagion").count(), 0);
  const after = await request(later, player);
  assert.equal(after.sporesPackId.stringValue, playerPack);
  assert(after.spells.arrayValue.values.some(v => v.stringValue === "Blight"));
  await request(camp, dm, cfg(true));
  await row(mobile, "Contagion").waitFor();
  const deleted = await fetch(`${store}/users/${player.localId}/content/${playerPack}`, {
    method: "DELETE", headers: { Authorization: "Bearer " + player.idToken },
  });
  assert.equal(deleted.status, 200);
  await row(mobile, "Contagion").waitFor({ state: "hidden" });
  await row(mobile, "Blight").waitFor();
  console.log("OK: private import, both Builder editions, guided choice and advancement, sheet unlocks, revocation and deletion");
} finally {
  await browser.close();
}
