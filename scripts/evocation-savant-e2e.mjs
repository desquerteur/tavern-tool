import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Signed-in regression against demo-tavern only. Requires Vite at 8080 with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
const strings = v => v?.arrayValue?.values?.map(n => n.stringValue) ?? [];
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" },
    body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, r.status === 200 ? path : await r.text());
  return (await r.json()).fields;
}
async function waitForPrep(path, account, expected) {
  // Firestore notifies the sheet optimistically before the write reaches the emulator.
  const timeout = Date.now() + 5000;
  let actual;
  do {
    actual = strings((await request(path, account)).preparedSpells);
    if (JSON.stringify(actual) === JSON.stringify(expected)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  } while (Date.now() < timeout);
  assert.deepEqual(actual, expected);
}
async function account(kind, width) {
  const p = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(10000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  p.on("pageerror", e => console.error("pageerror", e));
  const email = `savant-${kind}-${run}@example.test`;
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
const pair = { first: "Magic Missile", second: "Scorching Ray" };
const doc = (a, id) => `users/${a.localId}/characters/${id}`;
const fromMap = v => Object.fromEntries(Object.entries(v?.mapValue?.fields ?? {}).map(([k, x]) => [k, x.stringValue]));
const pick = (p, label) => p.getByLabel(label, { exact: true });
const first = p => pick(p, "Unterklassenzauber 1");
const second = p => pick(p, "Unterklassenzauber 2");
const optional = p => pick(p, "Wizard-Stufe 5 (optional)");
const option = (p, name) => p.locator(`option[value="${name}"]`);
const shot = async (p, label) => {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  if (out) await p.screenshot({ path: `${out}/${label}.png`, fullPage: true });
};
function wizard(a, name, extra = {}) {
  return {
    ownerId: a.localId, name, className: "Wizard", subclass: "Evoker", level: 4, ruleset: "5e-2024",
    species: "Elf", background: "Acolyte", abilities: { str: 10, dex: 12, con: 12, int: 16, wis: 10, cha: 10 },
    maxHp: 23, currentHp: 23, tempHp: 0, ac: 11, speed: 30,
    expertise: [], skillProficiencies: [], savingThrows: ["int", "wis"],
    spells: ["Fire Bolt", "Mage Hand", "Light", "Minor Illusion", "Shield", "Mage Armor", "Sleep"],
    preparedSpells: ["Shield"], equipment: ["Spellbook"], features: [], notes: "",
    ...extra,
  };
}
async function build(p, a) {
  await p.goto(base + "/builder?level=5");
  const next = () => b(p, "Weiter →").click();
  const select = async (label, action) => {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  };
  await p.getByRole("button", { name: /Regeln 2024/ }).click();
  await next();
  await select("Wizard", "Klasse wählen");
  for (const skill of ["Arcana", "Investigation"]) await b(p, skill).click();
  await b(p, "Evoker").click();
  await next();
  await select("Elf", "Spezies wählen");
  await chooseElf(p);
  await next();
  await p.getByRole("tab", { name: "Point Buy" }).click();
  await next();
  await select("Acolyte", "Hintergrund wählen");
  await p.getByLabel("Zauberattribut").selectOption("wis");
  await p.getByLabel("Erster Cantrip").selectOption("Sacred Flame");
  await p.getByLabel("Zweiter Cantrip").selectOption("Thaumaturgy");
  await p.getByLabel("Zauber Grad 1").selectOption("Shield of Faith");
  await b(p.locator(".bld-bonus-row").nth(0), "Intelligence").click();
  await b(p.locator(".bld-bonus-row").nth(1), "Wisdom").click();
  await next();
  await completeEquipment(p);
  await next();
  assert(await b(p, "Weiter →").isDisabled());
  assert.equal(await option(first(p), "Fireball").count(), 0);
  assert.equal(await option(first(p), "Fire Bolt").count(), 0);
  assert.equal(await option(first(p), "Shield").count(), 0);
  await first(p).selectOption(pair.first);
  assert.equal(await option(second(p), pair.first).count(), 0);
  await second(p).selectOption(pair.second);
  await optional(p).selectOption("Fireball");
  assert.equal(await option(optional(p), "Ice Storm").count(), 0);
  await shot(p, "builder-1440");
  await next();
  assert(await p.getByText(/Evocation Savant · im Spellbook/).isVisible());
  await p.locator("#bld-name").fill("Fresh Evoker");
  await b(p, "Speichern").click();
  await p.waitForURL("**/sheet/*");
  const id = new URL(p.url()).pathname.split("/").at(-1);
  const stored = await request(doc(a, id), a);
  assert.deepEqual(fromMap(stored.savantSpells), { ...pair, 5: "Fireball" });
  assert.deepEqual(strings(stored.spells), []);
  return id;
}
async function open(p, id, name) {
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await p.getByRole("heading", { name, exact: true }).waitFor();
}
const spellRow = (p, name) => p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + name) }) });
async function prep(p, spell, wantPrepared) {
  await b(p, "Zauber verwalten").click();
  const dialog = p.getByRole("dialog", { name: "Zauber verwalten" });
  await dialog.getByRole("textbox", { name: "Zauber suchen" }).fill(spell);
  const row = dialog.locator(".sh-pick").filter({ hasText: spell });
  assert(await row.getByRole("checkbox").isChecked());
  assert(await row.getByRole("checkbox").isDisabled());
  await b(row, wantPrepared ? "Vorbereiten" : "Vorbereitet").click();
  await b(dialog, "Schließen").click();
  await spellRow(p, spell).waitFor({ state: wantPrepared ? "visible" : "hidden" });
}

try {
  const [desktop, dm] = await account("desktop", 1440);
  const [mobile, player] = await account("mobile", 390);
  const fresh = await build(desktop, dm);
  await open(desktop, fresh, "Fresh Evoker");
  assert.equal(await spellRow(desktop, "Fireball").count(), 0);
  await prep(desktop, "Fireball", true);
  await waitForPrep(doc(dm, fresh), dm, ["Fireball"]);
  await open(desktop, fresh, "Fresh Evoker");
  await spellRow(desktop, "Fireball").waitFor();
  await prep(desktop, "Fireball", false);
  await waitForPrep(doc(dm, fresh), dm, []);
  console.log("PASS: high-level builder and persisted normal preparation (1440px)");

  const cid = "savant-" + run;
  const camp = { ownerId: dm.localId, members: [dm.localId], memberNames: {}, name: "Savant QA", level: 5, createdAt: run };
  await request("campaigns/" + cid, dm, camp);
  await request("campaigns/" + cid, dm, { ...camp, members: [dm.localId, player.localId] });
  const cidWizard = "locked-" + run;
  const locked = wizard(player, "Locked Evoker", { campaignId: cid, savantSpells: pair });
  await request(doc(player, cidWizard), player, locked);
  await open(mobile, cidWizard, locked.name);
  await b(mobile, "Level Up").click();
  await keepStartingClass(mobile);
  const dialog = mobile.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(dialog, "Weiter").click();
  await b(dialog, "Weiter").click();
  await optional(dialog).selectOption("Fireball");
  assert.equal(await first(dialog).count(), 0);
  assert.equal(await option(optional(dialog), "Magic Missile").count(), 0);
  assert.equal(await dialog.locator(".bld-spell-main").filter({ hasText: "Fireball" }).count(), 0);
  const available = dialog.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
  for (let i = 0; i < 2; i++) await available.first().click();
  await shot(mobile, "level-up-390");
  await b(dialog, "Weiter").click();
  assert(await dialog.getByText(/Evocation Savant · im Spellbook: Fireball/).isVisible());
  await b(dialog, "Aufsteigen").click();
  await dialog.waitFor({ state: "hidden" });
  const stored = await request(doc(player, cidWizard), player);
  assert.equal(Number(stored.level.integerValue), 5);
  assert.deepEqual(fromMap(stored.savantSpells), { ...pair, 5: "Fireball" });
  assert.equal(strings(stored.spells).length, locked.spells.length + 2);
  assert.deepEqual(strings(stored.preparedSpells), ["Shield"]);
  await prep(mobile, "Fireball", true);
  await waitForPrep(doc(player, cidWizard), player, ["Shield", "Fireball"]);
  await shot(mobile, "prepared-390");
  console.log("PASS: DM-controlled level + 1 adds exactly one separate Savant spell and allows ordinary preparation (390px)");

  const queued = "queued-" + run;
  await request(doc(player, queued), player, wizard(player, "Pending Evoker", { subclass: "", campaignId: cid }));
  await request(doc(player, queued) + "?updateMask.fieldPaths=pendingEdit", player, { pendingEdit: {
    changes: { subclass: "Evoker", savantSpells: pair }, by: player.localId, byName: "QA Player", at: run,
  } });
  await desktop.goto(base + "/sheet/" + player.localId + "/" + queued);
  await b(desktop, "Freigeben").click();
  await b(desktop, "Freigeben").waitFor({ state: "hidden" });
  const reviewed = await request(doc(player, queued), player);
  assert.deepEqual(fromMap(reviewed.savantSpells), pair);
  assert(!reviewed.pendingEdit);
  console.log("PASS: signed-in DM transaction approves the reviewed Evoker pair");
} finally {
  await browser.close();
}
