// Signed-in demo-tavern only. Pass ../shots/tireless as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const actionButton = page => b(page, "Tireless einsetzen");
const row = page => page.locator(".sh-use").filter({ has: actionButton(page) });
const pip = (page, n, spent) => b(page, "Tireless " + n + (spent ? " verbraucht" : " frei"));
const dialog = (page, name = "Tireless") => page.getByRole("dialog", { name, exact: true });

async function open(page, owner, id, { legacy = false, ranger = 10, secondary = false, hp = 42, temp = 0, wis = 16 } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  // Even an imported feature label must not bypass the edition or class-level gate.
  const track = { features: ["Favored Enemy", "Tireless"], spells: ["Alarm"] };
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: ranger + (secondary ? 2 : 0), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "Keep on both rests",
    abilities: { str: 10, dex: 16, con: 14, int: 10, wis, cha: 10 },
    maxHp: 52, currentHp: hp, tempHp: temp, exhaustion: 3, ac: 15, speed: 30, skillProficiencies: [],
    usesUsed: { custom: 2, "Favored Enemy": 1 }, slotsUsed: { 1: 1 },
    ...(secondary ? {
      className: "Rogue", savingThrows: ["dex", "int"], features: ["Sneak Attack"], spells: [],
      progression: {
        order: ["Rogue", "Ranger"], levels: { Rogue: 2, Ranger: ranger }, last: "Ranger",
        secondary: { Ranger: { ...track, subclass: "Hunter", skill: "Animal Handling",
          hunterChoices: { prey: "Colossus Slayer", defense: "Escape the Horde" } } },
      },
    } : { ...track, className: "Ranger", savingThrows: ["str", "dex"] }),
  });
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
  return { path, owner, initial, id, hp };
}

async function persisted(sheet, temp, spent, exhaustion = 3, long = false) {
  const uses = long ? { custom: 2 } : { custom: 2, "Favored Enemy": 1, ...(spent && { Tireless: spent }) };
  const expected = { temp, uses, exhaustion, hp: long ? 52 : sheet.hp };
  for (let i = 0; ; i++) {
    // All reads and all gameplay writes run as the player, never the fixture admin.
    const saved = await request(sheet.path, sheet.owner);
    const actual = {
      temp: Number(saved.tempHp.integerValue), hp: Number(saved.currentHp.integerValue),
      exhaustion: Number(saved.exhaustion.integerValue),
      uses: Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)])),
    };
    if (i < 50 && !isDeepStrictEqual(actual, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id);
    for (const key of ["progression", "features", "spells", "abilities", "maxHp", "notes"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    if (!long) assert.deepEqual(saved.slotsUsed, sheet.initial.slotsUsed);
    return;
  }
}

async function shortRest(page) {
  await b(page, "☾ Kurze Rast").click();
  const rest = dialog(page, "Kurze Rast");
  await b(rest, "Rast beenden").click();
  await rest.waitFor({ state: "hidden" });
}

async function roll(page, modifier) {
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.tirelessRolls = [];
    window.stopTireless = onRoll(event => window.tirelessRolls.push(event));
  });
  await actionButton(page).click();
  await page.waitForFunction(() => window.tirelessRolls.length > 0);
  const rolls = await page.evaluate(() => {
    window.stopTireless();
    return window.tirelessRolls;
  });
  assert.deepEqual(rolls.map(event => event.kind), ["hp"]);
  const dice = rolls[0].result.rolls;
  assert.deepEqual(dice.map(d => d.sides), [8]);
  const expected = Math.max(1, dice[0].value + modifier);
  assert.equal(rolls[0].result.total, expected);
  return expected;
}

async function gates(page, owner) {
  for (const [id, options] of [["legacy-ranger", { legacy: true }], ["total-eleven", { secondary: true, ranger: 9 }]]) {
    const sheet = await open(page, owner, id, options);
    assert.equal(await actionButton(page).count(), 0, id);
    assert.equal(await pip(page, 1, false).count(), 0, id);
    await shortRest(page);
    await persisted(sheet, 0, 0);
  }
  await open(page, owner, "downed-ranger", { hp: 0 });
  await pip(page, 1, false).waitFor();
  assert(await actionButton(page).isDisabled());
}

async function automatic(page, owner) {
  const sheet = await open(page, owner, "ranger-ten", { wis: 8, hp: 52 });
  await pip(page, 1, false).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), 1);
  const amount = await roll(page, -1);
  await persisted(sheet, amount, 1);
  assert.equal(await dialog(page).count(), 0);
  await page.reload();
  await pip(page, 1, true).waitFor();
  await page.getByText("+" + amount + " temp", { exact: true }).waitFor();
  assert(await actionButton(page).isDisabled());
  await shortRest(page);
  await persisted(sheet, amount, 1, 2);
  assert(await actionButton(page).isDisabled());
}

async function secondaryHunter(page, owner) {
  const sheet = await open(page, owner, "secondary-ranger", { secondary: true, ranger: 11, temp: 24 });
  await pip(page, 3, false).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), 3);
  await shot(page, "tireless-action", row(page));
  const choice = dialog(page);
  async function offer(spent, current) {
    const amount = await roll(page, 3);
    assert.equal(await choice.getByTestId("tireless-amount").innerText(), String(amount));
    // The roll must already be paid for, even on cancel, stale replacement, or reload.
    await persisted(sheet, current, spent);
    return amount;
  }
  await offer(1, 24);
  await shot(page, "tireless-choice", choice);
  await b(choice, "Behalten").click();
  await choice.waitFor({ state: "hidden" });
  await persisted(sheet, 24, 1);

  const replacement = await offer(2, 24);
  await b(choice, "Ersetzen").click();
  await choice.waitFor({ state: "hidden" });
  await persisted(sheet, replacement, 2);

  await offer(3, replacement);
  await request(sheet.path + "?updateMask.fieldPaths=tempHp", owner, { tempHp: 31 });
  await b(choice, "Ersetzen").click();
  await choice.getByRole("alert").waitFor();
  await persisted(sheet, 31, 3);
  await page.reload();
  await pip(page, 3, true).waitFor();
  await page.getByText("+31 temp", { exact: true }).waitFor();
  assert(await actionButton(page).isDisabled());
  await shortRest(page);
  await persisted(sheet, 31, 3, 2);
  assert(await actionButton(page).isDisabled());
  await b(page, "☀ Lange Rast").click();
  const rest = dialog(page, "Lange Rast · Hunter");
  await b(rest, "Lange Rast abschließen").click();
  await rest.waitFor({ state: "hidden" });
  await persisted(sheet, 0, 0, 1, true);
  await pip(page, 1, false).waitFor();
  assert(await actionButton(page).isEnabled());
}

try {
  const [desktop, owner] = await account("tireless", 1440);
  await gates(desktop, owner);
  await automatic(desktop, owner);
  const [mobile, other] = await account("tireless-mobile", 390);
  await secondaryHunter(mobile, other);
  assert.deepEqual(errors, []);
  console.log("Tireless passed: gates, d8 + Wisdom, auto, keep, replace, stale, reload and both rests including secondary Hunter.");
} finally {
  await browser.close();
}
