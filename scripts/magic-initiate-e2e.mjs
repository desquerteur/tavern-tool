import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-magic-initiate";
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
  p.setDefaultTimeout(10000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  p.on("pageerror", e => console.error("pageerror", e));
  p.on("console", event => { if (event.type() === "error") console.error("browser", event.text()); });
  const email = `initiate-${kind}-${run}@example.test`;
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
  await p.waitForURL(url => url.pathname === "/characters");
  return [p, a];
}
async function shot(p, name) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: true });
}
const feat = p => p.getByRole("region", { name: "Magic Initiate", exact: true });
const row = (p, name, fromFeat = false) => p.locator(fromFeat ? ".sh-spell[data-spell-source=magic-initiate]" : ".sh-spell").filter({
  has: p.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + name) }),
});
const doc = (account, id) => `users/${account.localId}/characters/${id}`;
const map = (d, key) => d[key]?.mapValue?.fields ?? {};
const uses = d => Number(map(d, "usesUsed")["Magic Initiate"]?.integerValue ?? 0);
const choose = async (p, { ability, cantrip1, cantrip2, spell }) => {
  await p.getByLabel("Zauberattribut").selectOption(ability);
  await p.getByLabel("Erster Cantrip").selectOption(cantrip1);
  await p.getByLabel("Zweiter Cantrip").locator("option:disabled").filter({ hasText: cantrip1 }).waitFor({ state: "attached" });
  await p.getByLabel("Zweiter Cantrip").selectOption(cantrip2);
  await p.getByLabel("Zauber Grad 1").selectOption(spell);
};
const open = async (p, id, name) => {
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await p.getByRole("heading", { name, exact: true }).waitFor();
};
const cleric = { ability: "cha", cantrip1: "Sacred Flame", cantrip2: "Light", spell: "Bless" };
const wizard = { ability: "wis", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" };

async function build(p, a) {
  const name = "Initiate Fighter";
  await p.goto(base + "/builder?level=1");
  const next = () => b(p, "Weiter →").click();
  const pick = async (label, action) => {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  };
  await p.getByRole("button", { name: /Regeln 2024/ }).click().catch(async e => {
    console.error(p.url(), await p.locator("body").innerText());
    throw e;
  });
  await next();
  await pick("Fighter", "Klasse wählen");
  await p.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  for (const skill of ["Athletics", "Perception"]) await b(p, skill).click();
  await next();
  await pick("Elf", "Spezies wählen");
  await chooseElf(p);
  await next();
  await p.getByRole("tab", { name: "Point Buy" }).click();
  await next();
  await pick("Acolyte", "Hintergrund wählen");
  assert(await b(p, "Weiter →").isDisabled());
  assert.equal(await p.getByLabel("Erster Cantrip").getByRole("option", { name: "Fire Bolt" }).count(), 0);
  await choose(p, cleric);
  await b(p.locator(".bld-bonus-row").nth(0), "Charisma").click();
  await b(p.locator(".bld-bonus-row").nth(1), "Wisdom").click();
  await shot(p, "390-background");
  await next();
  await completeEquipment(p);
  await next();
  await p.locator("#bld-name").fill(name);
  await b(p, "Speichern").click();
  await p.waitForURL("**/sheet/*");
  const id = new URL(p.url()).pathname.split("/").at(-1);
  await open(p, id, name);
  await feat(p).waitFor();
  const stored = await request(doc(a, id), a);
  assert(stored.features.arrayValue.values.some(f => f.stringValue === "Defense (Fighting Style)"));
  assert.deepEqual(stored.spells.arrayValue?.values ?? [], []);
  assert.equal(map(stored, "magicInitiate").ability.stringValue, "cha");
  return id;
}

async function free(p, spell) {
  await b(row(p, spell, true), "Cast").click();
  const modal = p.getByRole("dialog", { name: spell + " wirken" });
  await modal.getByRole("button", { name: /Magic Initiate.*ohne Slot/ }).click();
  await modal.waitFor({ state: "hidden" });
}

try {
  const [mobile, player] = await account("mobile", 390);
  const mobileId = await build(mobile, player);
  const path = doc(player, mobileId);
  assert.equal(await row(mobile, "Bless", true).locator(".sh-roll").count(), 0);
  assert.match(await row(mobile, "Sacred Flame", true).locator(".sh-dc").innerText(), /DC 10/);
  await shot(mobile, "390-noncaster");
  await free(mobile, "Bless");
  const cast = await persisted(path, player, d => uses(d) === 1);
  assert.equal(cast.concentration.stringValue, "Bless");
  assert.deepEqual(map(cast, "slotsUsed"), {});
  await b(mobile, "☾ Kurze Rast").click();
  await b(mobile.getByRole("dialog", { name: "Kurze Rast" }), "Rast beenden").click();
  await mobile.reload();
  await feat(mobile).getByText(/Slot-freie Nutzung verbraucht/).waitFor();
  assert(await b(row(mobile, "Bless", true), "Cast").isDisabled());

  await b(mobile, "Level Up").click();
  await keepStartingClass(mobile);
  const level = mobile.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(level, "Weiter").click();
  await level.getByLabel("Erster Cantrip").selectOption("Guidance");
  assert(await level.getByLabel("Zauber Grad 1").isDisabled());
  await b(level, "Weiter").click();
  await b(level, "Aufsteigen").click();
  await level.waitFor({ state: "hidden" });
  await persisted(path, player, d => uses(d) === 1 && map(d, "magicInitiate").cantrip1.stringValue === "Guidance");
  await b(mobile, "☀ Lange Rast").click();
  // A Weapon Mastery class confirms its Long Rest in the mastery dialog (keeping its weapon kinds).
  await b(mobile.getByRole("dialog", { name: "Lange Rast · Weapon Mastery" }), "Lange Rast abschließen").click();
  await feat(mobile).getByText(/1× ohne Slot verfügbar/).waitFor();
  await persisted(path, player, d => uses(d) === 0);
  console.log("PASS 390px: noncaster Builder, persisted free cast, short/long rests, guided level-up replacement");

  const [desktop, owner] = await account("desktop", 1440);
  const oldId = "old-sage-" + run;
  const old = {
    ownerId: owner.localId, name: "Old Sage Wizard", className: "Wizard", species: "Elf", background: "Sage", level: 1,
    abilities: { str: 10, dex: 12, con: 12, int: 18, wis: 10, cha: 10 },
    maxHp: 8, currentHp: 8, ac: 11, speed: 30, skillProficiencies: [], savingThrows: [],
    spells: ["Fire Bolt", "Light", "Shield", "Mage Armor"], preparedSpells: ["Mage Armor"],
    equipment: [], features: [], notes: "Keep",
  };
  const oldPath = doc(owner, oldId);
  await request(oldPath, owner, old);
  await open(desktop, oldId, old.name);
  await b(desktop, "Magic Initiate wählen").click();
  await choose(desktop, wizard);
  await shot(desktop, "1440-repair");
  await b(desktop, "Magic Initiate speichern").click();
  await feat(desktop).getByText(/Spell Attack \+2/).waitFor();
  assert.equal(await row(desktop, "Fire Bolt").count(), 2);
  assert.equal(await row(desktop, "Fire Bolt", true).locator(".sh-roll").first().innerText(), "+2");
  assert.equal(await row(desktop, "Fire Bolt").filter({ hasNot: desktop.getByText("Feat-Cantrip", { exact: false }) }).locator(".sh-roll").first().innerText(), "+6");
  assert.equal(await row(desktop, "Shield").count(), 1);
  await free(desktop, "Shield");
  await b(row(desktop, "Shield", true), "Cast").click();
  const saved = await persisted(oldPath, owner, d => map(d, "slotsUsed")["1"]?.integerValue === "1");
  assert.equal(uses(saved), 1);
  assert.equal(map(saved, "spellCasts").Shield.integerValue, "2");
  assert.deepEqual(saved.spells.arrayValue.values.map(v => v.stringValue), old.spells);
  assert.deepEqual(saved.preparedSpells.arrayValue.values.map(v => v.stringValue), old.preparedSpells);
  await shot(desktop, "1440-caster");

  const legacyId = "legacy-acolyte-" + run;
  await request(doc(owner, legacyId), owner, { ...old, name: "Legacy Acolyte", background: "Acolyte", ruleset: "5e-2014" });
  await open(desktop, legacyId, "Legacy Acolyte");
  assert.equal(await b(desktop, "Magic Initiate wählen").count(), 0);
  assert.equal(await feat(desktop).count(), 0);
  console.log("PASS 1440px: old sheet completion, source-specific mod, separate preparation, slot & free casting, 2014 unchanged");
} finally {
  await browser.close();
}
