// Signed-in demo-tavern only. Pass ../shots/barbarian-rage as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const rage = "Rage";
const persistent = "Persistent Rage";
const start = "Rage beginnen";
const restore = "Alle Nutzungen zurückgewinnen";
const action = (page, name) => b(page, name + " einsetzen");
const dialog = (page, name) => page.getByRole("dialog", { name, exact: true });
const flag = page => page.locator(".sh-flag.conc");

async function seed(owner, id, { level, spent, legacy = false, monk = false, concentration = "" }) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const barbarian = { features: ["Rage"], spells: [],
    ...(level >= 3 && { subclass: "Path of the Berserker" }) };
  // Only seed as admin. Check every action against the actual signed-in document.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + (monk ? 2 : 0), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "Keep these notes.",
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
    maxHp: 52, currentHp: 40, tempHp: 3, ac: 14, speed: 30, skillProficiencies: [], concentration,
    usesUsed: { custom: 2, ...(spent !== undefined && { Rage: spent }), ...(monk && { "Focus Points": 1 }) },
    ...(monk ? {
      className: "Monk", features: ["Martial Arts"], spells: [], savingThrows: ["str", "dex"],
      progression: { order: ["Monk", "Barbarian"], levels: { Monk: 2, Barbarian: level },
        last: "Barbarian", secondary: { Barbarian: barbarian } },
    } : { ...barbarian, className: "Barbarian", savingThrows: ["str", "con"] }),
  });
  return { owner, path, initial, id };
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function check(page, sheet, counters, concentration = "", hp = 40) {
  const expected = { custom: 2, ...counters };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const uses = Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)]));
    if (i < 50 && !isDeepStrictEqual(uses, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(uses, expected, sheet.id);
    assert.equal(saved.concentration.stringValue, concentration, sheet.id);
    assert.equal(Number(saved.currentHp.integerValue), hp, sheet.id);
    for (const key of ["notes", "progression", "features", "subclass", "spells", "maxHp"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    break;
  }
  if (concentration) await flag(page).filter({ hasText: concentration }).waitFor();
  else await flag(page).waitFor({ state: "detached" });
  for (const [name, spent] of Object.entries(counters)) {
    await b(page, name + (spent ? " " + spent + " verbraucht" : " 1 frei")).waitFor();
  }
}

async function pick(page, name = rage) {
  await action(page, name).click();
  const panel = dialog(page, name);
  await panel.waitFor();
  return panel;
}

async function choose(panel, label) {
  await b(panel, label).click();
  await panel.waitFor({ state: "hidden" });
}

async function shortRest(page) {
  await b(page, "☾ Kurze Rast").click();
  await choose(dialog(page, "Kurze Rast"), "Rast beenden");
}

async function initiative(page) {
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.rageRolls = [];
    onRoll(event => window.rageRolls.push(event));
  });
  await page.locator("button.sh-stat").filter({ hasText: "Initiative" }).click();
  const events = await page.evaluate(() => window.rageRolls);
  assert.deepEqual(events.map(event => event.kind), ["initiative"]);
  const dice = events[0].result.rolls;
  assert.deepEqual(dice.map(d => d.sides), [20, 20], "Feral Instinct");
  assert.deepEqual(dice.filter(d => d.kept).map(d => d.value), [Math.max(...dice.map(d => d.value))]);
}

async function legacy(page, owner) {
  const finite = await seed(owner, "legacy-finite", { legacy: true, level: 15, spent: 4, concentration: "Bless" });
  await open(page, finite);
  assert.equal(await action(page, persistent).count(), 0);
  const panel = await pick(page);
  assert.match(await panel.innerText(), /Bless/);
  await shot(page, "legacy-rage", panel);
  await choose(panel, "Abbrechen");
  await check(page, finite, { Rage: 4 }, "Bless");
  await choose(await pick(page), start);
  await check(page, finite, { Rage: 5 });
  assert(await action(page, rage).isDisabled());
  await shortRest(page);
  await check(page, finite, { Rage: 5 });
  await b(page, "☀ Lange Rast").click();
  await check(page, finite, {}, "", 52);
  await b(page, "Rage 1 frei").waitFor();

  const unlimited = await seed(owner, "legacy-unlimited", { legacy: true, level: 20, concentration: "Bless" });
  await open(page, unlimited);
  assert.equal(await page.getByRole("button", { name: /^Rage \d/ }).count(), 0);
  for (let i = 0; i < 2; i++) {
    await choose(await pick(page), start);
    await check(page, unlimited, {});
  }
}

async function revised(page, owner) {
  const sheet = await seed(owner, "revised", { level: 15, spent: 3, concentration: "Bless" });
  await open(page, sheet);
  await choose(await pick(page, persistent), "Abbrechen");
  await check(page, sheet, { Rage: 3 }, "Bless");
  await initiative(page);
  const panel = dialog(page, persistent);
  await shot(page, "persistent-rage", panel);
  await choose(panel, restore);
  const used = { "Persistent Rage": 1 };
  await check(page, sheet, { Rage: 0, ...used }, "Bless");
  await page.reload();
  const entry = await pick(page);
  await shot(page, "rage", entry);
  await choose(entry, start);
  await check(page, sheet, { Rage: 1, ...used });
  await choose(await pick(page), start);
  await check(page, sheet, { Rage: 2, ...used });
  await shortRest(page);
  await check(page, sheet, { Rage: 1, ...used });
  await b(page, "Rage 2 frei").waitFor();
  assert(await action(page, persistent).isDisabled());
  await b(page, "☀ Lange Rast").click();
  await check(page, sheet, {}, "", 52);
  await b(page, "Persistent Rage 1 frei").waitFor();
  assert(await action(page, persistent).isDisabled(), "nothing to restore");
  await choose(await pick(page), start);
  await check(page, sheet, { Rage: 1 }, "", 52);
  await choose(await pick(page, persistent), restore);
  await check(page, sheet, { Rage: 0, ...used }, "", 52);
}

async function mixed(page, owner) {
  await open(page, await seed(owner, "below-gate", { level: 14, monk: true, spent: 1 }));
  assert.equal(await action(page, persistent).count(), 0, "total level 16 is not Barbarian 15");
  const sheet = await seed(owner, "dual-initiative", { level: 15, monk: true, spent: 5 });
  await open(page, sheet);
  assert(await action(page, rage).isDisabled(), "Barbarian 15, not total level 17");
  await initiative(page);
  const monk = dialog(page, "Monk-Initiative");
  await monk.waitFor();
  assert(await b(monk, "Uncanny Metabolism").isEnabled());
  assert.equal(await dialog(page, persistent).count(), 0);
  await choose(monk, "Schließen");
  await choose(dialog(page, persistent), restore);
  await check(page, sheet, { Rage: 0, "Persistent Rage": 1, "Focus Points": 1 });
}

async function race(page, owner) {
  const sheet = await seed(owner, "race", { level: 1, spent: 0, concentration: "Bless" });
  await open(page, sheet);
  const changed = await pick(page);
  await request(sheet.path + "?updateMask.fieldPaths=concentration", owner, { concentration: "Invisibility" });
  await flag(page).filter({ hasText: "Invisibility" }).waitFor();
  await b(changed, start).click();
  await changed.getByRole("alert").waitFor();
  await check(page, sheet, { Rage: 0 }, "Invisibility");
  await choose(changed, "Abbrechen");
  const other = await login(owner.email, 1440);
  await open(other, sheet);
  const stale = await pick(other);
  const winner = await pick(page);
  // Force a real transaction retry while a second use would still be legal.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await other.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([other.waitForRequest(commit, { timeout: 10000 }), b(stale, start).click()]);
    await choose(winner, start);
  } finally {
    release();
  }
  await stale.getByRole("alert").waitFor();
  await other.close();
  await check(page, sheet, { Rage: 1 });
  await b(page, "Rage 2 frei").waitFor();
}

try {
  const [desktop, owner] = await account("rage", 1440);
  await legacy(desktop, owner);
  await race(desktop, owner);
  const [mobile, other] = await account("rage-mobile", 390);
  await revised(mobile, other);
  await mixed(mobile, other);
  assert.deepEqual(errors, []);
  console.log("Rage passed: both editions, unlimited uses, concentration, stale preview, race, rests and dual initiative.");
} finally {
  await browser.close();
}
