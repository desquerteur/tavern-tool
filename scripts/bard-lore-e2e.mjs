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
const discovery = ["Guidance", "Fireball"];
const secret = ["Eldritch Blast", "Find Steed"];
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
async function account(kind, width) {
  const p = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(10000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  p.on("pageerror", e => console.error("pageerror", e));
  const email = `lore-${kind}-${run}@example.test`;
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
function bard(a, name, extra = {}) {
  return {
    ownerId: a.localId, name, className: "Bard", subclass: "College of Lore", level: 6,
    species: "Elf", background: "Acolyte", abilities: { str: 10, dex: 12, con: 12, int: 10, wis: 10, cha: 14 },
    maxHp: 38, currentHp: 30, tempHp: 0, ac: 11, speed: 30,
    expertise: ["History", "Performance"], skillProficiencies: ["History", "Performance", "Persuasion"], savingThrows: ["dex", "cha"],
    spells: ["Vicious Mockery", "Mage Hand", "Minor Illusion", "Bane", "Charm Person", "Cure Wounds", "Detect Magic", "Disguise Self", "Faerie Fire", "Healing Word", "Heroism"],
    equipment: ["Leather Armor"], features: [], notes: "Keep these notes",
    ...extra,
  };
}
async function shot(p, label) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  if (out) await p.screenshot({ path: `${out}/${label}.png`, fullPage: true });
}
const doc = (a, id) => `users/${a.localId}/characters/${id}`;
const row = (p, name) => p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + name) }) });
async function open(p, id, name) {
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await p.getByRole("heading", { name, exact: true }).waitFor();
}
const picks = p => [p.getByLabel("Zauber 1", { exact: true }), p.getByLabel("Zauber 2", { exact: true })];
async function choose(p, names) {
  const [first, second] = picks(p);
  assert.equal(await first.locator('option[value="Polymorph"]').count(), 0);
  await first.selectOption(names[0]);
  assert.equal(await second.locator("option").evaluateAll((opts, label) => opts.filter(o => o.value === label).length, names[0]), 0);
  await second.selectOption(names[1]);
}
async function build(p, a, edition, names) {
  const name = `College of Lore ${edition}`;
  await p.goto(base + "/builder?level=6");
  const next = () => b(p, "Weiter →").click();
  const pick = async (label, action) => {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  };
  await p.getByRole("button", { name: new RegExp("Regeln " + edition) }).click();
  await next();
  await pick("Bard", "Klasse wählen");
  for (const skill of ["Performance", "History", "Persuasion"]) await b(p, skill).click();
  await b(p, "College of Lore").click();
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
  assert(await b(p, "Weiter →").isDisabled());
  await p.locator(".bld-spell-main").filter({ has: p.getByText("Mage Hand", { exact: true }) }).click();
  assert.equal(await picks(p)[0].locator('option[value="Mage Hand"]').count(), 0);
  if (edition === 2024) assert.equal(await picks(p)[0].locator('option[value="Eldritch Blast"]').count(), 0);
  await choose(p, names);
  await shot(p, `${edition}-builder`);
  await next();
  await p.locator("#bld-name").fill(name);
  await b(p, "Speichern").click();
  await p.waitForURL("**/sheet/*");
  const id = p.url().split("/").at(-1);
  const data = await request(doc(a, id), a);
  assert.deepEqual(strings(data.loreSpells), names);
  assert.deepEqual(strings(data.spells), ["Mage Hand"]);
  await p.goto(base + "/builder/" + id);
  await p.locator(".bld-step").filter({ hasText: "Zauber" }).click();
  assert(await picks(p)[0].isDisabled());
  assert.equal(await picks(p)[0].inputValue(), names[0]);
}
async function advance(p, onSpells) {
  await b(p, "Level Up").click();
  await keepStartingClass(p);
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(d, "Weiter").click();
  await b(d, "Weiter").click();
  await onSpells(d);
  const available = d.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
  for (let i = 0; i < 15 && await available.count(); i++) await available.first().click();
  await b(d, "Weiter").click();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
}

try {
  const [mobile, player] = await account("player", 390);
  const [desktop, dm] = await account("dm", 1440);
  await build(mobile, player, 2014, secret);
  await build(desktop, dm, 2024, discovery);
  console.log("PASS: Builder both editions, edit preserves selected pair");

  const old = "old-" + run;
  const ordinary = bard(player, "Old Lore Bard", { ruleset: "5e-2014", level: 8 });
  await request(doc(player, old), player, ordinary);
  await open(mobile, old, ordinary.name);
  await b(mobile, "Additional Magical Secrets wählen").click();
  await choose(mobile, secret);
  await shot(mobile, "2014-sheet-repair");
  await b(mobile, "Auswahl speichern").click();
  await mobile.getByText("Additional Magical Secrets:", { exact: true }).waitFor();
  await mobile.reload();
  await b(row(mobile, "Eldritch Blast"), "Wirken").waitFor();
  let stored = await request(doc(player, old), player);
  assert.deepEqual(strings(stored.spells), ordinary.spells);
  assert.deepEqual(strings(stored.loreSpells), secret);

  const legacy = "legacy-" + run;
  await request(doc(player, legacy), player, bard(player, "Legacy Lore Bard", { level: 5, ruleset: "5e-2014" }));
  await open(mobile, legacy, "Legacy Lore Bard");
  await advance(mobile, d => choose(d, secret));
  stored = await request(doc(player, legacy), player);
  assert.equal(stored.level.integerValue, "6");
  assert.deepEqual(strings(stored.loreSpells), secret);

  const revised = "revised-" + run;
  await request(doc(player, revised), player, bard(player, "Revised Lore Bard", { level: 5 }));
  await open(mobile, revised, "Revised Lore Bard");
  await advance(mobile, d => choose(d, discovery));
  stored = await request(doc(player, revised), player);
  assert.equal(stored.level.integerValue, "6");
  assert.deepEqual(strings(stored.loreSpells), discovery);
  await mobile.locator(".sh-line").filter({ hasText: "Bard 6" }).waitFor();
  await advance(mobile, async d => {
    const [first, second] = picks(d);
    await first.selectOption("Polymorph");
    assert(await second.isDisabled());
    await shot(mobile, "2024-level-up-choice");
  });
  stored = await request(doc(player, revised), player);
  assert.equal(stored.level.integerValue, "7");
  assert.deepEqual(strings(stored.loreSpells), ["Polymorph", "Fireball"]);
  assert(!strings(stored.spells).includes("Polymorph"));
  await mobile.reload();
  await b(row(mobile, "Polymorph"), "Cast").waitFor();
  assert.equal(await row(mobile, "Guidance").count(), 0);
  const copyInput = bard(player, "Revised Lore Bard", {
    id: revised, level: 7, spells: strings(stored.spells), loreSpells: strings(stored.loreSpells),
  });
  const copied = await mobile.evaluate(async character => {
    const { copyCharacter } = await import("/src/lib/campaigns.ts");
    const { auth } = await import("/src/lib/firebase.ts");
    return (await copyCharacter(auth.currentUser.uid, character)).id;
  }, copyInput);
  assert.deepEqual(strings((await request(doc(player, copied), player)).loreSpells), ["Polymorph", "Fireball"]);
  console.log("PASS: old sheet repair, separate spell counts, Bard 5 → 6 → 7, one replacement, reload and copy");

  const cid = "lore-" + run;
  const camp = { ownerId: dm.localId, members: [dm.localId], memberNames: {}, name: "Lore e2e", level: 6, createdAt: run };
  await request("campaigns/" + cid, dm, camp);
  await request("campaigns/" + cid, dm, { ...camp, members: [dm.localId, player.localId] });
  const queued = "queued-" + run;
  await request(doc(player, queued), player, bard(player, "Pending Lore", { className: "Fighter", subclass: "", campaignId: cid }));
  await request(doc(player, queued) + "?updateMask.fieldPaths=pendingEdit", player, { pendingEdit: {
    changes: { className: "Bard", subclass: "College of Lore", loreSpells: discovery }, by: player.localId, byName: "QA Player", at: run,
  } });
  await desktop.goto(base + "/sheet/" + player.localId + "/" + queued);
  await b(desktop, "Freigeben").click();
  await b(desktop, "Freigeben").waitFor({ state: "hidden" });
  stored = await request(doc(player, queued), player);
  assert.deepEqual(strings(stored.loreSpells), discovery);
  assert(!stored.pendingEdit);
  console.log("PASS: signed-in DM transaction approves reviewed Bonus Lore choices");
} finally {
  await browser.close();
}
