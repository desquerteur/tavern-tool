import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Signed-in e2e: SRD starting equipment in the builder (2024 Fighter option A, 2014 Wizard (a)/(b)) and 2024
// Weapon Mastery (builder choice, attacks with mastery, level-up adding a kind, Long Rest swap in a DM campaign).
// Requires the isolated demo-tavern emulators (auth 9099, firestore 8089) and Vite on 8080 with VITE_USE_EMULATOR=1.
// Never point it at production. Usage: node scripts/equipment-mastery-e2e.mjs <screenshot-dir>
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-equipment";
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const field = v => typeof v === "number" ? (Number.isInteger(v) ? { integerValue: v } : { doubleValue: v }) : typeof v === "boolean" ? { booleanValue: v } : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
const plain = f => "stringValue" in f ? f.stringValue : "integerValue" in f ? Number(f.integerValue) : "doubleValue" in f ? f.doubleValue : "booleanValue" in f ? f.booleanValue
  : "arrayValue" in f ? (f.arrayValue.values ?? []).map(plain) : "mapValue" in f ? Object.fromEntries(Object.entries(f.mapValue.fields ?? {}).map(([k, x]) => [k, plain(x)])) : null;
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" }, body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, `${path}: ${r.status === 200 ? "" : await r.text()}`);
  return plain({ mapValue: { fields: (await r.json()).fields } });
}
async function persisted(path, a, check) {
  for (let i = 0; i < 40; i++) { const d = await request(path, a); if (check(d)) return d; await sleep(150); }
  assert.fail("Persisted state did not match: " + path);
}
async function signUp(kind) {
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `equip-${kind}-${run}@example.test`, password, returnSecureToken: true }) });
  assert.equal(r.status, 200);
  return r.json();
}
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
async function page(a, kind, width) {
  const p = await browser.newPage({ viewport: { width, height: width <= 390 ? 844 : 900 }, deviceScaleFactor: width <= 390 ? 2 : 1, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(12000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  p.errors = [];
  p.on("pageerror", e => { p.errors.push(String(e)); console.error("pageerror", e); });
  p.on("dialog", d => d.accept());
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(`equip-${kind}-${run}@example.test`);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL(url => url.pathname === "/characters");
  return p;
}
async function shot(p, name, full = true) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, name + ": horizontal overflow");
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full });
}
const pick = async (p, label, action) => {
  await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
  await b(p, action).click();
};
const next = p => b(p, "Weiter →").click();
const attackRow = (p, name) => p.locator(".sh-attack").filter({ has: p.locator("strong", { hasText: new RegExp(`^${name}$`) }) });
const masteryChip = (scope, name) => scope.locator("button.bld-chip").filter({ hasText: new RegExp(`^${name} `) });
async function instrumentRolls(p) {
  await p.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.e2eEvents = [];
    window.stopE2e?.();
    window.stopE2e = onRoll(event => window.e2eEvents.push(event));
  });
}
async function rollOnce(p, button) {
  await p.evaluate(() => { window.e2eEvents = []; });
  await button.click();
  await p.waitForFunction(() => window.e2eEvents.length > 0);
  return (await p.evaluate(() => window.e2eEvents))[0];
}

try {
  // ---------------- 390 px: 2024 Fighter, option A + Soldier A, three masteries ----------------
  const player = await signUp("player");
  const m = await page(player, "player", 390);
  await m.goto(base + "/builder?level=1");
  await m.getByRole("button", { name: /Regeln 2024/ }).click();
  await next(m);
  await pick(m, "Fighter", "Klasse wählen");
  await m.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  for (const skill of ["Perception", "Survival"]) await b(m, skill).click();
  await next(m);
  await pick(m, "Elf", "Spezies wählen");
  await chooseElf(m, "Insight");
  await next(m);
  await next(m); // Standard Array: STR 15, DEX 14, CON 13 …
  await pick(m, "Soldier", "Hintergrund wählen");
  await b(m.locator(".bld-bonus-row").nth(0), "Strength").click();
  await b(m.locator(".bld-bonus-row").nth(1), "Constitution").click();
  await next(m);
  const classEquip = m.locator('[data-testid="class-equipment"]');
  await classEquip.getByText("Option A", { exact: true }).waitFor();
  assert.deepEqual(await classEquip.locator(".bld-pack strong").allInnerTexts(), ["Option A", "Option B", "Option C: 155 GP"]);
  assert.match(await classEquip.locator(".bld-pack").first().innerText(), /Chain Mail, Greatsword, Flail, 8 × Javelin, Dungeoneer’s Pack, 4 GP/);
  const bgEquip = m.locator('[data-testid="background-equipment"]');
  await bgEquip.getByLabel("Gaming Set").selectOption("dice");
  const result = m.locator('[data-testid="equipment-result"]');
  await result.getByText(/Chain Mail ✓/).waitFor();
  assert.match(await result.innerText(), /8 × Javelin ✓[\s\S]*Spear ✓[\s\S]*Shortbow ✓[\s\S]*Dice[\s\S]*18 GP/);
  assert.match(await result.innerText(), /Armor Class: 16/);
  await shot(m, "390-builder-equipment-2024");
  const wm = m.locator('[data-testid="weapon-mastery"]');
  assert.equal(await wm.locator(".bld-count").innerText(), "0/3");
  for (const w of ["Greatsword", "Flail", "Javelin"]) await masteryChip(wm, w).click();
  assert(await masteryChip(wm, "Longsword").isDisabled(), "no fourth kind at Fighter 1");
  await wm.scrollIntoViewIfNeeded();
  await shot(m, "390-builder-weapon-mastery");
  await next(m);
  await m.locator("#bld-name").fill("Mastery Fighter");
  await m.getByText("Alles bereit").waitFor();
  await b(m, "Speichern").click();
  await m.waitForURL("**/sheet/*");
  const fighterId = new URL(m.url()).pathname.split("/").at(-1);
  await m.getByRole("heading", { name: "Mastery Fighter", exact: true }).waitFor();
  const fighterPath = `users/${player.localId}/characters/${fighterId}`;
  const saved = await request(fighterPath, player);
  assert(saved.features.includes("Defense (Fighting Style)"));
  assert.deepEqual(saved.weaponMasteries, ["greatsword", "flail", "javelin"]);
  assert.equal(saved.coins.gp, 18);
  assert.equal(saved.ac, 16);
  assert.deepEqual(saved.items.filter(i => i.equipped).map(i => i.srd), ["chain-mail", "greatsword", "flail", "javelin", "spear", "shortbow"]);
  assert.deepEqual(saved.equipment, []);
  assert.equal(await m.locator(".sh-ac .sh-shield strong").innerText(), "16");
  await m.getByRole("tab", { name: "Aktionen", exact: true }).click();
  await instrumentRolls(m);
  const sword = attackRow(m, "Greatsword");
  assert.match(await sword.innerText(), /Mastery: Graze/);
  assert.match(await attackRow(m, "Flail").innerText(), /Mastery: Sap/);
  assert.equal(await attackRow(m, "Spear").locator(".sh-mastery").count(), 0, "no mastery for an unchosen kind");
  const graze = await rollOnce(m, sword.getByRole("button", { name: /Graze \(verfehlt\): 3 Slashing/ }));
  assert.equal(graze.result.total, 3);
  const hit = await rollOnce(m, sword.locator("button.sh-roll:not(.dmg)"));
  assert.equal(hit.result.modifier, 5, "STR 17 (+3) + proficiency 2");
  await sword.scrollIntoViewIfNeeded();
  await shot(m, "390-attack-with-mastery");
  assert.deepEqual(m.errors, []);
  console.log("PASS 390px 2024: Fighter option A + Soldier A as equipped items, AC 16, 18 GP, three masteries, Graze 3 on a miss");

  // ---------------- 390 px: 2014 Wizard with (a)/(b) choices + Acolyte ----------------
  await m.goto(base + "/builder?level=1");
  await m.getByRole("button", { name: /Regeln 2014/ }).click();
  await next(m);
  await pick(m, "Wizard", "Klasse wählen");
  for (const skill of ["Arcana", "History"]) await b(m, skill).click();
  await next(m);
  await pick(m, "Hill Dwarf", "Spezies wählen");
  await next(m);
  await next(m);
  await pick(m, "Acolyte", "Hintergrund wählen");
  await next(m);
  const wiz = m.locator('[data-testid="class-equipment"]');
  await wiz.getByRole("radio", { name: "(b) Dagger" }).click();
  await wiz.getByRole("radio", { name: "(b) Arcane Focus nach Wahl" }).click();
  await wiz.getByLabel("Arcane Focus").selectOption("arcane-focus-orb");
  await wiz.getByRole("radio", { name: /\(b\) Explorer's Pack/ }).click();
  await m.locator('[data-testid="background-equipment"]').getByLabel("Holy Symbol").selectOption("holy-symbol-amulet");
  assert.equal(await m.locator('[data-testid="weapon-mastery"]').count(), 0, "SRD 5.1 has no Weapon Mastery");
  const wizResult = m.locator('[data-testid="equipment-result"]');
  assert.match(await wizResult.innerText(), /Dagger ✓[\s\S]*Arcane Focus \(orb\)[\s\S]*Explorer's Pack[\s\S]*Spellbook[\s\S]*5 sticks of incense \(Freitext\)[\s\S]*15 GP/);
  await shot(m, "390-builder-equipment-2014");
  // The starting-wealth alternative drops the background's equipment (SRD 5.1).
  await wiz.locator(".bld-pack").filter({ hasText: "Startgold" }).click();
  await m.getByText("Mit Startgold entfällt laut SRD 5.1").waitFor();
  assert.match(await wiz.locator(".bld-pack.selected").innerText(), /Startgold: 100 GP[\s\S]*4d4 × 10 würfeln/);
  await shot(m, "390-builder-starting-wealth-2014");
  await wiz.locator(".bld-pack").filter({ hasText: "Startausrüstung" }).click();
  await next(m);
  for (const tabButton of await m.locator(".bld-spell-tab").all()) {
    await tabButton.click();
    const free = m.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
    for (let i = 0; i < 12 && await free.count(); i++) await free.first().click();
  }
  await next(m);
  await m.locator("#bld-name").fill("Legacy Wizard");
  await b(m, "Speichern").click();
  await m.waitForURL("**/sheet/*");
  const wizardId = new URL(m.url()).pathname.split("/").at(-1);
  await m.getByRole("heading", { name: "Legacy Wizard", exact: true }).waitFor();
  const w14 = await request(`users/${player.localId}/characters/${wizardId}`, player);
  assert.equal(w14.ruleset, "5e-2014");
  assert.equal(w14.weaponMasteries, undefined);
  assert.deepEqual(w14.items.map(i => i.srd).sort(), ["arcane-focus-orb", "book", "clothes-common", "dagger", "explorers-pack", "holy-symbol-amulet", "pouch", "spellbook"]);
  assert.deepEqual(w14.equipment, ["5 sticks of incense", "Vestments"]);
  assert.equal(w14.coins.gp, 15);
  await m.getByRole("tab", { name: "Aktionen", exact: true }).click();
  await attackRow(m, "Dagger").waitFor();
  assert.equal(await m.getByText(/Mastery/).count(), 0);
  assert.deepEqual(m.errors, []);
  console.log("PASS 390px 2014: Wizard (b) Dagger / (b) Arcane Focus (orb) / (b) Explorer's Pack + Acolyte, no Weapon Mastery");

  // ---------------- 1440 px: DM campaign, level-up adds a kind, Long Rest swap ----------------
  const dm = await signUp("dm");
  const cid = "equip-camp-" + run;
  await request("campaigns/" + cid, dm, { ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: cid, level: 4,
    createdAt: run, settings: { ruleset: "5e-2024" } });
  const vetId = "vet-" + run;
  const vetPath = `users/${player.localId}/characters/${vetId}`;
  await request(vetPath, player, {
    ownerId: player.localId, name: "Veteran", ruleset: "5e-2024", className: "Fighter", subclass: "Champion", campaignId: cid, level: 3, species: "Human", background: "Soldier",
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 8 }, maxHp: 28, currentHp: 20, tempHp: 0, ac: 16, speed: 30,
    skillProficiencies: ["Athletics"], savingThrows: ["str", "con"], spells: [], equipment: [], features: [], notes: "",
    items: saved.items, weaponMasteries: ["greatsword", "flail", "javelin"], updatedAt: run,
  });
  const d = await page(player, "player", 1440);
  await d.goto(base + "/sheet/" + vetId);
  await d.getByRole("heading", { name: "Veteran", exact: true }).waitFor();
  await b(d, "Level Up").click();
  await keepStartingClass(d);
  const lu = d.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(lu, "Weiter").click(); // Hit Points (average)
  await lu.locator(".lu-ab").filter({ hasText: "STR" }).click();
  await b(lu, "Weiter").click();
  const luWm = lu.locator('[data-testid="weapon-mastery"]');
  assert.equal(await luWm.locator(".bld-count").innerText(), "3/4");
  assert(await masteryChip(luWm, "Greatsword").isDisabled(), "existing kinds stay");
  assert(await b(lu, "Weiter").isDisabled());
  await masteryChip(luWm, "Longbow").click();
  await shot(d, "1440-levelup-weapon-mastery", false);
  await b(lu, "Weiter").click();
  await lu.getByText("Weapon Mastery: Longbow").waitFor();
  await b(lu, "Aufsteigen").click();
  await lu.waitFor({ state: "hidden" });
  await persisted(vetPath, player, x => x.level === 4 && x.weaponMasteries?.join() === "greatsword,flail,javelin,longbow");
  console.log("PASS 1440px: guided level-up 3 → 4 in a DM campaign adds the fourth weapon kind");

  await b(d, "☀ Lange Rast").click();
  const rest = d.getByRole("dialog", { name: "Lange Rast · Weapon Mastery" });
  const restWm = rest.locator('[data-testid="weapon-mastery"]');
  await masteryChip(restWm, "Flail").click();
  await masteryChip(restWm, "Maul").click();
  await masteryChip(restWm, "Javelin").click();
  assert(await masteryChip(restWm, "Glaive").isDisabled(), "Fighter changes one kind per Long Rest");
  await masteryChip(restWm, "Javelin").click();
  await shot(d, "1440-long-rest-weapon-mastery", false);
  await b(rest, "Lange Rast abschließen").click();
  await rest.waitFor({ state: "hidden" });
  const rested = await persisted(vetPath, player, x => [...(x.weaponMasteries ?? [])].sort().join() === "greatsword,javelin,longbow,maul");
  assert.equal(rested.currentHp, rested.maxHp, "the Long Rest itself was applied");
  await d.getByRole("tab", { name: "Aktionen", exact: true }).click().catch(() => {});
  await d.locator('[data-testid="mastery-panel"]').getByText("Maul · Topple").waitFor();
  assert.equal(await attackRow(d, "Flail").locator(".sh-mastery").count(), 0, "Flail no longer chosen");
  await shot(d, "1440-sheet-mastery");
  assert.deepEqual(d.errors, []);
  console.log("PASS 1440px: Long Rest in a DM campaign swaps one kind (Flail → Maul) in the same write as the rest");
} finally {
  await browser.close();
}
