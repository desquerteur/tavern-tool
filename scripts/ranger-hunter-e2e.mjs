import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-ranger-hunter";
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
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  p.on("pageerror", e => console.error("pageerror", e));
  const email = `hunter-${kind}-${run}@example.test`;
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

const short = p => p.getByRole("dialog", { name: "Kurze Rast", exact: true });
const long = p => p.getByRole("dialog", { name: "Lange Rast · Hunter", exact: true });
const prey = "Hunter's Prey";
const defense = "Defensive Tactics";
const option = (data, key) => data.hunterChoices?.mapValue?.fields?.[key]?.stringValue;
const val = (data, key) => Number(data[key]?.integerValue);
function ranger(a, name, extra = {}) {
  return {
    ownerId: a.localId, name, className: "Ranger", subclass: "Hunter", level: 7, ruleset: "5e-2024",
    species: "Orc", background: "Guide", abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 14, cha: 10 },
    maxHp: 52, currentHp: 24, tempHp: 3, ac: 14, speed: 30, skillProficiencies: ["Perception", "Nature", "Survival"],
    savingThrows: ["str", "dex"], expertise: ["Nature"], spells: ["Alarm", "Cure Wounds", "Entangle", "Fog Cloud", "Aid"],
    equipment: ["Longbow"], features: [], notes: "Retain play state", slotsUsed: { 1: 1 },
    hunterChoices: { prey: "Colossus Slayer", defense: "Escape the Horde" }, ...extra,
  };
}
async function shot(p, name) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.screenshot({ path: out + "/" + name + ".png", fullPage: true });
}
async function sheet(p, path, name) {
  await p.goto(base + path + "?tab=features");
  await p.getByRole("heading", { name, exact: true }).waitFor();
}
async function build(p, a) {
  const name = "New Revised Hunter";
  await p.goto(base + "/builder?level=3");
  const next = () => b(p, "Weiter →").click();
  const pick = async (label, action) => {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  };
  await p.getByRole("button", { name: /Regeln 2024/ }).click();
  await next();
  await pick("Ranger", "Klasse wählen");
  for (const skill of ["Animal Handling", "Nature", "Perception"]) await b(p, skill).first().click();
  await p.locator(".warrior-styles .lu-row").getByText("Defense", { exact: true }).click();
  await b(p, "Hunter").click();
  assert(await b(p, "Weiter →").isDisabled());
  const select = p.getByLabel(prey);
  assert.equal(await select.locator("option").allTextContents().then(n => n.join(",")), "Bitte wählen,Colossus Slayer,Horde Breaker");
  await select.selectOption("Colossus Slayer");
  await shot(p, "2024-builder-mobile");
  await next();
  await pick("Elf", "Spezies wählen");
  await chooseElf(p);
  await next();
  await p.getByRole("tab", { name: "Point Buy" }).click();
  await next();
  await pick("Acolyte", "Hintergrund wählen");
  await p.getByLabel("Zauberattribut").selectOption("wis");
  await p.getByLabel("Erster Cantrip").selectOption("Sacred Flame");
  await p.getByLabel("Zweiter Cantrip").selectOption("Thaumaturgy");
  await p.getByLabel("Zauber Grad 1").selectOption("Shield of Faith");
  await b(p.locator(".bld-bonus-row").nth(0), "Intelligence").click();
  await b(p.locator(".bld-bonus-row").nth(1), "Wisdom").click();
  await next();
  await completeEquipment(p);
  await next();
  await p.locator(".bld-spell-tab").last().click();
  const available = p.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
  for (let i = 0; i < 10 && await available.count(); i++) await available.first().click();
  await next();
  await p.locator("#bld-name").fill(name);
  await b(p, "Speichern").click();
  await p.waitForURL("**/sheet/*");
  const id = p.url().split("/").at(-1);
  assert.equal(option(await request("users/" + a.localId + "/characters/" + id, a), "prey"), "Colossus Slayer");
  return id;
}

try {
  const [mobile, player] = await account("player", 390);
  const [desk, dm] = await account("dm", 1440);
  const doc = (id, actor = player) => "users/" + actor.localId + "/characters/" + id;
  const built = await build(mobile, player);
  await sheet(mobile, "/sheet/" + built, "New Revised Hunter");
  await mobile.locator("summary").filter({ hasText: prey }).click();
  await mobile.getByText("Colossus Slayer:", { exact: true }).waitFor();
  await mobile.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.hunterRolls = [];
    onRoll(event => window.hunterRolls.push(event));
  });
  await b(mobile, "Schaden · 1d8").click();
  await mobile.waitForFunction(() => window.hunterRolls.length > 0);
  assert.equal(await mobile.evaluate(() => window.hunterRolls[0].result.expression), "1d8");
  await b(mobile, "☾ Kurze Rast").click();
  await short(mobile).getByLabel(prey).selectOption("Horde Breaker");
  await b(short(mobile), "Schließen").click();
  assert.equal(option(await request(doc(built), player), "prey"), "Colossus Slayer");
  await b(mobile, "☾ Kurze Rast").click();
  await short(mobile).getByLabel(prey).selectOption("Horde Breaker");
  await shot(mobile, "2024-short-rest-mobile");
  await b(short(mobile), "Rast beenden").click();
  await short(mobile).waitFor({ state: "hidden" });
  await persisted(doc(built), player, data => option(data, "prey") === "Horde Breaker" && data.hunterRestAt?.timestampValue);
  await mobile.reload();
  await mobile.locator("summary").filter({ hasText: prey }).click();
  await mobile.getByText("Horde Breaker:", { exact: true }).waitFor();
  assert.equal(await b(mobile, "Schaden · 1d8").count(), 0);

  const old = "hunter-old-" + run;
  const oldData = ranger(dm, "Legacy Hunter", { level: 14, ruleset: "5e-2014", hunterChoices: { prey: "Giant Killer" },
    spells: ["Alarm", "Cure Wounds", "Fog Cloud", "Goodberry", "Darkvision", "Pass without Trace", "Plant Growth", "Freedom of Movement"] });
  // Firestore emulator's admin-only fixture path represents a pre-feature sheet.
  await request(doc(old, dm), { idToken: "owner" }, oldData);
  await sheet(desk, "/sheet/" + old, oldData.name);
  await b(desk, "Hunter-Optionen wählen").click();
  const repair = desk.getByRole("dialog", { name: "Hunter-Optionen", exact: true });
  assert.equal(await repair.getByLabel(prey).count(), 0);
  await repair.getByLabel(defense).selectOption("Steel Will");
  await repair.getByLabel("Multiattack", { exact: true }).selectOption("Whirlwind Attack");
  await shot(desk, "2014-repair-desktop");
  await b(repair, "Auswahl speichern").click();
  await repair.waitFor({ state: "hidden" });
  await b(desk, "☾ Kurze Rast").click();
  assert.equal(await short(desk).getByLabel(prey).count(), 0);
  await b(short(desk), "Rast beenden").click();
  await b(desk, "Level Up").click();
  await keepStartingClass(desk);
  const wizard = desk.getByRole("dialog", { name: "Stufenaufstieg", exact: true });
  const onward = b(wizard, "Weiter");
  await onward.click();
  const tier = wizard.getByLabel("Superior Hunter's Defense");
  assert(await onward.isDisabled());
  await tier.selectOption("Uncanny Dodge");
  await shot(desk, "2014-level15-desktop");
  await onward.click();
  for (let i = 0; i < 10 && await onward.isVisible(); i++) {
    if (await onward.isDisabled()) await wizard.locator(".bld-spell:not(.on) .bld-spell-main:enabled").first().click();
    else await onward.click();
  }
  await b(wizard, "Aufsteigen").click();
  await wizard.waitFor({ state: "hidden" });
  const advanced = await persisted(doc(old, dm), dm, data => val(data, "level") === 15 && option(data, "superiorDefense") === "Uncanny Dodge");
  assert.equal(option(advanced, "prey"), "Giant Killer");
  assert.equal(option(advanced, "defense"), "Steel Will");
  assert.equal(option(advanced, "multiattack"), "Whirlwind Attack");
  assert.equal(advanced.hunterRestAt, undefined);

  const locked = "hunter-locked-" + run;
  const campaign = "hunter-camp-" + run;
  await request("campaigns/" + campaign, dm, { ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Rest Test",
    level: 7, createdAt: run, settings: { rest: { variant: "standard", playersMayRest: false, longRestHp: "half" } } });
  await request(doc(locked), player, ranger(player, "Campaign Hunter", { campaignId: campaign, usesUsed: { "Adrenaline Rush": 2, "Favored Enemy": 1 } }));
  await sheet(mobile, "/sheet/" + locked, "Campaign Hunter");
  assert(await b(mobile, "☾ Kurze Rast").isDisabled());
  assert(await b(mobile, "☀ Lange Rast").isDisabled());
  await sheet(desk, "/sheet/" + player.localId + "/" + locked, "Campaign Hunter");
  await b(desk, "☾ Kurze Rast").click();
  await short(desk).getByLabel(defense).selectOption("Multiattack Defense");
  await b(short(desk), "Rast beenden").click();
  await short(desk).waitFor({ state: "hidden" });
  const shortState = await persisted(doc(locked), player, data => option(data, "defense") === "Multiattack Defense");
  assert.equal(shortState.usesUsed.mapValue.fields["Adrenaline Rush"].integerValue, "0");
  assert.equal(shortState.usesUsed.mapValue.fields["Favored Enemy"].integerValue, "1");
  await b(desk, "☀ Lange Rast").click();
  await long(desk).getByLabel(prey).selectOption("Horde Breaker");
  await long(desk).getByLabel(defense).selectOption("Escape the Horde");
  await shot(desk, "2024-dm-long-rest-desktop");
  await b(long(desk), "Lange Rast abschließen").click();
  await long(desk).waitFor({ state: "hidden" });
  const longState = await persisted(doc(locked), player, data => option(data, "prey") === "Horde Breaker" && option(data, "defense") === "Escape the Horde");
  assert.equal(val(longState, "currentHp"), 50);
  assert.equal(val(longState, "tempHp"), 0);
  assert.equal(longState.slotsUsed.mapValue.fields?.["1"], undefined);
  assert.equal(longState.notes.stringValue, "Retain play state");
  await mobile.reload();
  await mobile.locator("summary").filter({ hasText: prey }).click();
  await mobile.getByText("Horde Breaker:", { exact: true }).waitFor();
  assert(await b(mobile, "☀ Lange Rast").isDisabled());
  console.log("Hunter regression passed: 390px / 1440px with local sign-in and persisted Firestore state.");
} finally {
  await browser.close();
}
