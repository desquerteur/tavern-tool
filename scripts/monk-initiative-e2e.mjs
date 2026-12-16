// Signed-in demo-tavern only. Pass ../shots/monk-initiative as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const action = "Monk-Initiative";
const self = "Perfect Self";
const metabolism = "Uncanny Metabolism";
const focus = "Perfect Focus";
const counter = (page, sheet) => page.getByRole("spinbutton", { name: sheet.pool + " übrig", exact: true });

async function seed(owner, id, { level, spent, legacy = false, rogue = 0, hp = 10 }) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const pool = legacy ? "Ki Points" : "Focus Points";
  const monk = { features: ["Martial Arts"], spells: [],
    ...(level >= 3 && { subclass: legacy ? "Way of the Open Hand" : "Warrior of the Open Hand" }) };
  // Only the progressed fixture is seeded as admin. Both tabs and all reads use the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + rogue, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
    maxHp: 52, currentHp: hp, tempHp: 0, ac: 16, speed: 30, skillProficiencies: [],
    usesUsed: { custom: 2, ...(level >= 2 && { [pool]: spent }) },
    ...(rogue ? {
      className: "Rogue", savingThrows: ["dex", "int"], features: ["Sneak Attack"], spells: [],
      ...(rogue >= 3 && { subclass: "Thief" }),
      progression: {
        order: ["Rogue", "Monk"], levels: { Rogue: rogue, Monk: level }, last: "Monk", secondary: { Monk: monk },
      },
    } : { ...monk, className: "Monk", savingThrows: ["str", "dex"] }),
  });
  return { path, owner, initial, id, pool, level };
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function persisted(page, sheet, spent, hp, used = false) {
  const expected = { custom: 2, ...(spent !== undefined && { [sheet.pool]: spent }), ...(used && { [metabolism]: 1 }) };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const uses = Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)]));
    if (i < 50 && !isDeepStrictEqual(uses, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(uses, expected, sheet.id);
    assert.equal(Number(saved.currentHp.integerValue), hp, sheet.id);
    for (const key of ["progression", "features", "subclass", "spells", "tempHp", "maxHp"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    break;
  }
  // The committed document can arrive before the sheet snapshot.
  if (sheet.level > 8) {
    const input = counter(page, sheet);
    const left = String(sheet.level - spent);
    for (let i = 0; i < 50 && await input.inputValue() !== left; i++) await delay(100);
    assert.equal(await input.inputValue(), left, sheet.id);
  } else {
    for (let n = 1; n <= sheet.level; n++) {
      await b(page, sheet.pool + " " + n + (n <= spent ? " verbraucht" : " frei")).waitFor();
    }
  }
}

async function picker(page, stat = false) {
  if (stat) await page.locator("button.sh-stat").filter({ hasText: "Initiative" }).click();
  else await b(page, action).click();
  const dialog = page.getByRole("dialog", { name: action, exact: true });
  await dialog.waitFor();
  return dialog;
}

async function choose(dialog, button) {
  await b(dialog, button).click();
  await dialog.waitFor({ state: "hidden" });
}

async function adjust(page, sheet, remaining) {
  const input = counter(page, sheet);
  await input.fill(String(remaining));
  await input.press("Enter");
}

async function gates(page, owner) {
  for (const [id, legacy, level] of [["total-twenty", true, 19], ["total-two", false, 1]]) {
    await open(page, await seed(owner, id, { legacy, level, rogue: 1, spent: level }));
    assert.equal(await b(page, action).count(), 0, id);
  }
  await open(page, await seed(owner, "total-fifteen", { level: 14, rogue: 1, spent: 14 }));
  const low = await picker(page);
  assert.equal(await b(low, focus).count(), 0);
  assert(await b(low, metabolism).isEnabled());
  await choose(low, "Schließen");
}

async function legacy(page, sheet) {
  await open(page, sheet);
  const one = await picker(page);
  assert(await b(one, self).isDisabled());
  for (const name of [metabolism, focus]) assert.equal(await b(one, name).count(), 0);
  await choose(one, "Schließen");
  await adjust(page, sheet, 0);
  await persisted(page, sheet, 20, 10);
  const empty = await picker(page, true);
  await shot(page, "perfect-self", empty);
  await choose(empty, self);
  await persisted(page, sheet, 16, 10);
  await page.reload();
  const restored = await picker(page);
  assert(await b(restored, self).isDisabled());
  await choose(restored, "Schließen");
}

async function raceAndRest(page, sheet) {
  await open(page, sheet);
  const other = await login(sheet.owner.email, 1440);
  await open(other, sheet);
  for (const tab of [page, other]) await tab.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.monkRolls = [];
    onRoll(event => window.monkRolls.push(event));
  });
  const stale = await picker(other);
  const winner = await picker(page);
  assert.match(await winner.innerText(), /1d6\s*\+\s*2\b/i);
  // Hold a real transaction after its read. The retry must not heal or spend twice.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await other.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([other.waitForRequest(commit, { timeout: 10000 }), b(stale, metabolism).click()]);
    await choose(winner, metabolism);
  } finally {
    release();
  }
  const toast = page.locator(".sh-toast").filter({ hasText: metabolism });
  const heal = Number(await toast.locator(".sh-toast-total").innerText());
  const rolls = await page.evaluate(() => window.monkRolls);
  assert.deepEqual(rolls.map(event => event.kind), ["hp"]);
  assert.deepEqual(rolls[0].result.rolls.map(d => d.sides), [6]);
  assert.equal(heal, rolls[0].result.rolls[0].value + 2);
  assert(Number.isInteger(heal) && heal >= 3 && heal <= 8, "Monk 2, not total level 10: " + heal);
  await b(toast, "Schließen").click();
  await stale.getByRole("alert").waitFor();
  assert.deepEqual(await other.evaluate(() => window.monkRolls), []);
  assert.equal(await other.locator(".sh-toast").count(), 0);
  await other.close();
  await persisted(page, sheet, 0, 10 + heal, true);
  await b(page, "Focus Points 1 frei").click();
  await persisted(page, sheet, 1, 10 + heal, true);
  await b(page, "☾ Kurze Rast").click();
  await choose(page.getByRole("dialog", { name: "Kurze Rast", exact: true }), "Rast beenden");
  await persisted(page, sheet, 0, 10 + heal, true);
  await b(page, "Focus Points 1 frei").click();
  await persisted(page, sheet, 1, 10 + heal, true);
  const locked = await picker(page);
  assert(await b(locked, metabolism).isDisabled());
  await choose(locked, "Schließen");
  await b(page, "☀ Lange Rast").click();
  await persisted(page, sheet, undefined, 52);
  const full = await picker(page);
  assert(await b(full, metabolism).isDisabled());
  await choose(full, "Schließen");
  await b(page, "Focus Points 1 frei").click();
  await persisted(page, sheet, 1, 52);
  const renewed = await picker(page);
  assert(await b(renewed, metabolism).isEnabled());
  await choose(renewed, "Schließen");
}

async function revised(page, sheet) {
  await open(page, sheet);
  const three = await picker(page, true);
  assert.equal(await b(three, self).count(), 0);
  assert(await b(three, metabolism).isEnabled());
  assert.equal(await b(three, focus).innerText(), "+1 Focus Point");
  await shot(page, "perfect-focus", three);
  await choose(three, focus);
  await persisted(page, sheet, 11, 51); // Three to four, not three plus four.
  const four = await picker(page);
  assert(await b(four, focus).isDisabled());
  await choose(four, metabolism);
  await persisted(page, sheet, 0, 52, true); // One missing HP caps the heal.
  await page.reload();
  await adjust(page, sheet, 0);
  await persisted(page, sheet, 15, 52, true);
  const empty = await picker(page);
  assert(await b(empty, metabolism).isDisabled());
  await choose(empty, focus);
  await persisted(page, sheet, 11, 52, true);
}

try {
  const [desktop, owner] = await account("monk", 1440);
  await gates(desktop, owner);
  await legacy(desktop, await seed(owner, "legacy-monk", { legacy: true, level: 20, spent: 19 }));
  await raceAndRest(desktop, await seed(owner, "monk-two", { level: 2, rogue: 8, spent: 2 }));
  const [mobile, other] = await account("monk-mobile", 390);
  await revised(mobile, await seed(other, "monk-fifteen", { level: 15, rogue: 1, spent: 12, hp: 51 }));
  assert.deepEqual(errors, []);
  console.log("Monk initiative passed: both editions, class gates, stat and action, healing, race, rests and Perfect Focus.");
} finally {
  await browser.close();
}
