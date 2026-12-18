// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import { chooseElf } from "./builder-elf.mjs";
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome" });
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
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
async function account() {
  const context = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  p.setDefaultTimeout(10000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  p.context().on("weberror", e => errors.push(e.error().message));
  const email = `metamagic-owner-${run}@example.test`;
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

const errors = [];
const dialog = p => p.getByRole("dialog", { name: "Stufenaufstieg" });
import { mkdirSync } from "node:fs";
const out = process.argv[2] ?? "../shots/metamagic";
mkdirSync(out, { recursive: true });
const selectClass = (p, name) => p.locator(".lu-row").filter({ has: p.getByText(name, { exact: true }) });

const quick = "Quickened Spell";
const twin = "Twinned Spell";
const seek = "Seeking Spell";
const cantrips = ["Fire Bolt", "Light", "Mage Hand", "Ray of Frost"];
const first = ["Charm Person", "Magic Missile", "Shield", "Sleep"];
const strings = value => value.arrayValue.values.map(v => v.stringValue);
function checkPicks(track, picks) {
  const tags = strings(track.features).filter(f => f.endsWith(" (Metamagic)"));
  assert.deepEqual(tags.sort(), picks.map(name => name + " (Metamagic)").sort());
}
async function shot(p, label, anchor) {
  await anchor.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  assert(await anchor.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ": panel overflow");
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ": page overflow");
  await p.screenshot({ path: out + "/" + p.viewportSize().width + "-" + label + ".png" });
}
async function pick(root, name, action) {
  await root.locator(".bld-choice-head").getByText(name, { exact: true }).click();
  await b(root, action).click();
}
async function spells(root, names) {
  for (const name of names) {
    await root.locator(".bld-spell-main").getByText(name, { exact: true }).click();
  }
}
async function chooseTwo(choice, next, second) {
  await choice.waitFor();
  assert(await next.isDisabled());
  await b(choice, quick).click();
  assert(await next.isDisabled(), "one option must not complete the step");
  await b(choice, second).click();
  assert(await next.isEnabled());
}
async function build(p, read) {
  const next = b(p, "Weiter →");
  const save = b(p, "Speichern");
  const step = name => p.locator(".bld-step").filter({ hasText: name }).click();
  await p.goto(base + "/builder?level=2");
  await p.getByRole("button", { name: /Regeln 2024/ }).click();
  await next.click();
  await pick(p, "Sorcerer", "Klasse wählen");
  for (const skill of ["Arcana", "Deception"]) await b(p, skill).click();
  await next.click();
  await pick(p, "Elf", "Spezies wählen");
  await chooseElf(p);
  await next.click();
  await next.click(); // Standard array
  await pick(p, "Soldier", "Hintergrund wählen");
  await b(p.locator(".bld-bonus-row").nth(0), "Strength").click();
  await b(p.locator(".bld-bonus-row").nth(1), "Constitution").click();
  await next.click();
  await completeEquipment(p);
  await next.click();
  await spells(p, cantrips);
  await p.locator(".bld-spell-tab").nth(1).click();
  await spells(p, first);
  const choice = p.getByTestId("metamagic-choice");
  await chooseTwo(choice, next, seek);
  await b(choice, seek).click();
  await step("Fertig");
  await p.locator("#bld-name").fill("Rin");
  assert(await save.isDisabled(), "direct step navigation cannot bypass a missing pick");
  await step("Zauber");
  await b(choice, seek).click();
  await shot(p, "builder", choice);
  await next.click();
  await save.click();
  await p.waitForURL("**/sheet/*");
  const id = new URL(p.url()).pathname.split("/").at(-1);
  const check = async name => {
    const saved = await read(id);
    assert.equal(saved.name.stringValue, name);
    assert.equal(saved.ruleset.stringValue, "5e-2024");
    assert.equal(saved.className.stringValue, "Sorcerer");
    assert.equal(Number(saved.level.integerValue), 2);
    checkPicks(saved, [quick, seek]);
    assert.deepEqual(strings(saved.spells).sort(), [...cantrips, ...first].sort());
  };
  await check("Rin");
  await p.goto(base + "/builder/" + id);
  await step("Zauber");
  for (const option of [quick, seek]) assert.equal(await b(choice, option).getAttribute("aria-pressed"), "true");
  await step("Fertig");
  const summary = await p.getByTestId("builder-metamagic").innerText();
  assert(summary.includes(quick) && summary.includes(seek));
  await p.locator("#bld-name").fill("Rin II");
  await save.click();
  await p.waitForURL(base + "/sheet/" + id);
  await check("Rin II");
  return id;
}
async function advance(p, mode) {
  await b(p, "Level Up").click();
  await selectClass(p, "Sorcerer").click();
  const d = dialog(p);
  const next = b(d, "Weiter");
  await next.click(); // Fixed HP
  if (mode === "replace") {
    await pick(d, "Draconic Sorcery", "Draconic Sorcery wählen");
    await next.click();
  }
  const choice = d.getByTestId("metamagic-choice");
  if (mode === "enter") {
    assert.equal(await choice.count(), 0);
  } else if (mode === "replace") {
    assert.equal(await b(choice, seek).getAttribute("aria-pressed"), "true");
    await b(choice, seek).click();
    assert(await next.isDisabled());
    assert(await b(choice, quick).isDisabled(), "cannot replace two previous picks");
    await b(choice, twin).click();
    assert(await next.isEnabled());
    await shot(p, mode, choice);
  } else {
    await chooseTwo(choice, next, twin);
    if (mode === "legacy") {
      for (const name of [seek, "Transmuted Spell"]) assert.equal(await b(choice, name).count(), 0);
    }
    await shot(p, mode, choice);
  }
  await next.click();
  if (mode === "enter") {
    await b(d, "Cantrips").click();
    await spells(d, cantrips);
    await b(d, "Grad 1").click();
    await spells(d, first.slice(0, 2));
  } else {
    await b(d, mode === "secondary" ? "Grad 1" : "Grad 2").click();
    for (let i = 0; i < (mode === "legacy" ? 1 : 2); i++)
      await d.locator(".bld-spell:not(.on) .bld-spell-main:enabled").first().click();
  }
  await next.click();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
}
async function spend(p, read, id, label, level) {
  const play = p.getByTestId("metamagic-play");
  const quicken = play.getByRole("button", { name: /Quickened Spell/ });
  const grade = play.getByLabel("Twinned Spell: gewirkter Zaubergrad");
  await play.getByText(level + "/" + level + " Sorcery Points").waitFor();
  if (label === "legacy") {
    await grade.selectOption("2");
    await b(play, twin + ": 2 SP ausgeben").waitFor();
  } else {
    assert.equal(await grade.count(), 0);
    assert.equal(await play.getByText(seek, { exact: true }).count(), 0);
  }
  const before = await read(id);
  await quicken.click();
  const left = play.getByText((level - 2) + "/" + level + " Sorcery Points");
  await left.waitFor();
  await p.reload();
  await left.waitFor();
  assert(await quicken.isDisabled());
  assert.equal(await b(play, twin + ": 1 SP ausgeben").isEnabled(), level === 3);
  const saved = await read(id);
  assert.equal(Number(saved.usesUsed.mapValue.fields["Sorcery Points"].integerValue), 2);
  assert.deepEqual(saved.slotsUsed, before.slotsUsed);
  await shot(p, label + "-spent", play);
}

try {
  const [p, user] = await account();
  const path = id => "users/" + user.localId + "/characters/" + id;
  const read = id => request(path(id), user);
  const common = {
    ownerId: user.localId, name: "Rin", species: "Human",
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    maxHp: 16, currentHp: 12, tempHp: 0, ac: 12, speed: 30,
    skillProficiencies: [], equipment: [], notes: "Keep",
  };
  try {
    await p.setViewportSize({ width: 390, height: 844 });
    await request(path("legacy"), user, {
      ...common, className: "Sorcerer", level: 2, ruleset: "5e-2014", background: "Acolyte",
      subclass: "Draconic Bloodline", savingThrows: ["con", "cha"], features: ["Font of Magic"],
      spells: [...cantrips, ...first.slice(0, 3)],
    });
    await p.goto(base + "/sheet/legacy?tab=actions");
    await advance(p, "legacy");
    const legacy = await read("legacy");
    assert.equal(Number(legacy.level.integerValue), 3);
    assert(strings(legacy.features).includes("Font of Magic"));
    checkPicks(legacy, [quick, twin]);
    await spend(p, read, "legacy", "legacy", 3);
    console.log("PASS 390 legacy Sorcerer 2→3, options, variable cost and persisted point spending");

    await p.setViewportSize({ width: 1440, height: 900 });
    const id = await build(p, read);
    await p.goto(base + "/sheet/" + id + "?tab=actions");
    await advance(p, "replace");
    const revised = await read(id);
    assert.equal(Number(revised.level.integerValue), 3);
    checkPicks(revised, [quick, twin]);
    await spend(p, read, id, "revised", 3);
    console.log("PASS 1440 revised builder, edit, one swap at Sorcerer 3 and fixed costs");

    await request(path("mixed"), user, {
      ...common, className: "Fighter", level: 1, ruleset: "5e-2024", background: "Soldier",
      savingThrows: ["str", "con"], spells: [], features: ["Second Wind"],
      weaponMasteries: ["greatsword", "flail", "javelin"],
    });
    await p.goto(base + "/sheet/mixed?tab=actions");
    await advance(p, "enter");
    await advance(p, "secondary");
    const mixed = await read("mixed");
    assert.deepEqual(strings(mixed.features), ["Second Wind"]);
    assert.equal(Number(mixed.level.integerValue), 3);
    checkPicks(mixed.progression.mapValue.fields.secondary.mapValue.fields.Sorcerer.mapValue.fields, [quick, twin]);
    await spend(p, read, "mixed", "secondary", 2);
    console.log("PASS Fighter 1 / Sorcerer 2: isolated choices, class-level point limit");
    assert.deepEqual(errors, []);
  } catch (e) {
    await p.screenshot({ path: out + "/failed.png" });
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1600));
    throw e;
  }
} finally {
  await browser.close();
}
