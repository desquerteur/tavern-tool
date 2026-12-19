// Local demo-tavern only. Force faces only during the synchronous save click.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

async function verify(width, legacy) {
  const [page, owner] = await account("luck-" + width + "-" + legacy, width);
  const path = "users/" + owner.localId + "/characters/Luck";
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: "Luck", ruleset: legacy ? "5e-2014" : "5e-2024",
    species: legacy ? "Lightfoot Halfling" : "Halfling", className: "Rogue", level: 1,
    abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
    background: "Acolyte", equipment: [], spells: [], features: [], skillProficiencies: [],
    savingThrows: ["dex", "int"], speed: legacy ? 25 : 30, ac: 13, currentHp: 9, maxHp: 9, tempHp: 0,
  });
  const locale = page.locator("select.locale-switch");
  await locale.selectOption("en");
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/Luck?tab=actions");
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  const luck = page.getByRole("checkbox", { name: /Reroll a natural 1/ });
  const brave = page.getByRole("checkbox", { name: /Advantage on the next save/ });
  if (!(await luck.isVisible())) await b(page, "Skills").click();
  const save = page.locator(".sh-saves button.sh-row").filter({ hasText: "WIS" });
  const roll = faces => save.evaluate(async (button, values) => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    const results = [];
    const stop = onRoll(event => results.push(event.result));
    const previous = Math.random;
    try {
      Math.random = () => ((values.shift() ?? 10) - 0.5) / 20;
      button.click();
      return results;
    } finally { Math.random = previous; stop(); }
  }, faces);
  assert.equal((await roll([1]))[0].nat1, true);
  await luck.check();
  await brave.check();
  await shot(page, legacy ? "lucky" : "luck", luck.locator(".."));
  const events = await roll([1, 13, 20]);
  assert.equal(events.length, 1);
  assert.equal(events[0].mode, "adv");
  assert.deepEqual(events[0].rolls.map(d => [d.value, d.kept]), [[1, false], [13, false], [20, true]]);
  assert.equal(events[0].nat20, true);
  assert(!(await brave.isChecked()));
  const [second] = await roll([1, 1]);
  assert.equal(second.mode, "normal");
  assert.equal(second.nat1, true);
  assert.equal(second.rolls.length, 2);
  await locale.selectOption("de");
  assert(await page.getByRole("checkbox", { name: /Halblingsglück/ }).isChecked());
  assert.deepEqual(await request(path, owner), initial);
  await page.close();
}

// Death saves (SRD 5.2.1 Luck / SRD 5.1 Lucky, CC-BY-4.0): a natural 1 on a death save is a d20 test
// the trait may reroll. Campaign "Roll benefits and rerolls" on: automatic by default, the player may decline.
// Off: one-shot manual opt-in. Solo: opt-in. The discarded 1 stays in the roll event for the log.
const deathButton = page => b(page, "Roll death save");
const listen = page => page.evaluate(async () => {
  const { onRoll } = await import("/src/lib/rollEvents.ts");
  window.luckDeathRolls = [];
  onRoll(event => window.luckDeathRolls.push(event));
});
// Faces are forced only while the click runs synchronously; the reroll must be drawn there too.
const forcedDeathSave = async (page, faces) => {
  const left = await deathButton(page).evaluate((button, values) => {
    const previous = Math.random;
    try {
      Math.random = () => ((values.shift() ?? 10) - 0.5) / 20;
      button.click();
      return values.length;
    } finally { Math.random = previous; }
  }, faces);
  assert.equal(left, 0, "every forced face must be drawn inside the click");
  await page.waitForFunction(() => window.luckDeathRolls.length > 0);
  await delay(300); // A duplicate event would arrive here.
  const events = await page.evaluate(() => window.luckDeathRolls.splice(0));
  assert.equal(events.length, 1, "one death save, one roll event");
  assert.equal(events[0].kind, "deathsave");
  return events[0];
};
const dice = result => result.rolls.map(d => [d.value, d.kept]);

async function persisted(path, owner, initial, expected, id) {
  const read = async () => {
    const saved = await request(path, owner);
    const saves = saved.deathSaves?.mapValue?.fields ?? {};
    return [Number(saved.currentHp.integerValue), Number(saves.success?.integerValue ?? 0),
      Number(saves.fail?.integerValue ?? 0)];
  };
  for (let i = 0; ; i++) {
    const actual = await read();
    if (isDeepStrictEqual(actual, expected)) break;
    if (i >= 50) assert.deepEqual(actual, expected, id + ": [hp, success, fail]");
    await delay(100);
  }
  await delay(600);
  assert.deepEqual(await read(), expected, id + " after settling");
  const saved = await request(path, owner);
  for (const key of ["maxHp", "tempHp", "abilities", "exhaustion", "species", "ruleset", "level", "inspiration"]) {
    assert.deepEqual(saved[key], initial[key], id + ": " + key);
  }
}

async function dying(page, owner, id, { legacy, campaignId, exhaustion = 0, success = 0, fail = 0 }) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, ...(campaignId && { campaignId }), name: id, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: legacy ? "Lightfoot Halfling" : "Halfling", className: "Rogue", level: 3,
    abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
    background: "Acolyte", equipment: [], spells: [], features: [], skillProficiencies: [],
    savingThrows: ["dex", "int"], speed: legacy ? 25 : 30, ac: 13, currentHp: 0, maxHp: 21, tempHp: 0,
    exhaustion, inspiration: false, deathSaves: { success, fail }, notes: "",
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  await deathButton(page).waitFor();
  const any = page.getByRole("checkbox", { name: /Reroll a natural 1/ });
  if (!(await any.isVisible())) await b(page, "Skills").click();
  await any.waitFor();
  const hint = await page.locator(".sh-focus-check").filter({ has: any }).locator("small").first().innerText();
  assert.doesNotMatch(hint, /Excludes[^.]*death saves/i, "Luck must cover death saves now");
  await listen(page);
  return { path, initial };
}

async function campaign(owner, id, ruleset, rolls) {
  await request("campaigns/" + id, { idToken: "owner" }, {
    name: "Luck party", ownerId: "demo-dm", members: ["demo-dm", owner.localId], memberNames: {}, level: 3,
    characterRefs: [], settings: { ruleset, deathSavesPrivate: false,
      automation: { defaultOn: true, overrides: rolls ? {} : { rolls: false } } },
  });
  return id;
}

async function deathSaves(width) {
  const [page, owner] = await account("luck-death-" + width, width);
  await page.locator("select.locale-switch").selectOption("en");
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  const auto = page.getByRole("checkbox", { name: /Reroll a natural 1 once/ });
  const manual = page.getByRole("checkbox", { name: /next roll only/ });

  if (width === 390) {
    // 1. SRD 5.2.1 Luck, campaign roll benefits on: the natural 1 becomes a 20 and the character regains 1 HP.
    const on = await campaign(owner, "luck-on-" + owner.localId, "5e-2024", true);
    let sheet = await dying(page, owner, "luck-auto", { campaignId: on, success: 1, fail: 1 });
    await page.getByRole("checkbox", { name: /Reroll a natural 1 once/, checked: true }).waitFor();
    assert.equal(await manual.count(), 0, "campaign automation offers the automatic reroll");
    let event = await forcedDeathSave(page, [1, 20]);
    assert.equal(event.result.mode, "normal");
    assert.deepEqual(dice(event.result), [[1, false], [20, true]], "the discarded 1 stays in the roll");
    assert.equal(event.result.nat20, true);
    assert.equal(event.result.nat1, false);
    assert.equal(event.result.total, 20);
    assert.equal(event.campaignId, on, "public death saves still reach the campaign log");
    await page.locator(".sh-toast").filter({ hasText: /Luck · 1 → 20/ }).waitFor();
    await persisted(sheet.path, owner, sheet.initial, [1, 0, 0], "luck-auto");
    await page.locator(".sh-death").waitFor({ state: "detached" });
    assert(await auto.isChecked(), "automatic Luck is not used up");
    await shot(page, "luck-death-auto", auto.locator(".."));

    // 2. The player declines the automatic reroll: a natural 1 is two failures and no die is redrawn.
    sheet = await dying(page, owner, "luck-declined", { campaignId: on });
    await page.getByRole("checkbox", { name: /Reroll a natural 1 once/, checked: true }).waitFor();
    await auto.uncheck();
    event = await forcedDeathSave(page, [1]);
    assert.deepEqual(dice(event.result), [[1, true]]);
    assert.equal(event.result.nat1, true);
    assert.equal(await page.locator(".sh-toast").filter({ hasText: /1 → / }).count(), 0);
    await persisted(sheet.path, owner, sheet.initial, [0, 0, 2], "luck-declined");
    assert.equal(await page.locator(".sh-death .bad.on").count(), 2);

    // 3. Solo stays opt-in: unchecked by default, a natural 1 counts twice.
    sheet = await dying(page, owner, "luck-solo", {});
    assert.equal(await auto.isChecked(), false, "solo Luck is opt-in");
    event = await forcedDeathSave(page, [1]);
    assert.deepEqual(dice(event.result), [[1, true]]);
    await persisted(sheet.path, owner, sheet.initial, [0, 0, 2], "luck-solo");
  } else {
    // 4. SRD 5.1 Lucky, campaign roll benefits off: nothing happens without the player's one-shot opt-in.
    const off = await campaign(owner, "lucky-off-" + owner.localId, "5e-2014", false);
    let sheet = await dying(page, owner, "lucky-manual", { legacy: true, campaignId: off });
    await manual.waitFor();
    assert.equal(await manual.isChecked(), false, "manual Lucky is never preselected");
    let event = await forcedDeathSave(page, [1]);
    assert.deepEqual(dice(event.result), [[1, true]], "disabled automation must not reroll");
    assert.equal(event.result.nat1, true);
    await persisted(sheet.path, owner, sheet.initial, [0, 0, 2], "lucky-manual first");
    await manual.check();
    await shot(page, "lucky-death-manual", manual.locator(".."));
    event = await forcedDeathSave(page, [1, 20]);
    assert.deepEqual(dice(event.result), [[1, false], [20, true]]);
    assert.equal(event.result.nat20, true);
    await page.locator(".sh-toast").filter({ hasText: /Lucky · 1 → 20/ }).waitFor();
    await persisted(sheet.path, owner, sheet.initial, [1, 0, 0], "lucky-manual revived");
    assert.equal(await manual.isChecked(), false, "the manual opt-in is used up by that roll");

    // 5. Disadvantage (SRD 5.1 exhaustion 3): only the 1 is rerolled; the lower die still counts.
    sheet = await dying(page, owner, "lucky-dis", { legacy: true, campaignId: off, exhaustion: 3, success: 1 });
    await manual.check();
    event = await forcedDeathSave(page, [1, 15, 20]);
    assert.equal(event.result.mode, "dis");
    assert.deepEqual(dice(event.result), [[1, false], [15, true], [20, false]]);
    assert.equal(event.result.nat20, false);
    assert.equal(event.result.total, 15);
    await persisted(sheet.path, owner, sheet.initial, [0, 2, 0], "lucky-dis");
    await page.reload();
    await deathButton(page).waitFor();
    assert.equal(await page.locator(".sh-death .ok.on").count(), 2);
  }
  await page.close();
}

try {
  await verify(390, false);
  await verify(1440, true);
  await deathSaves(390);
  await deathSaves(1440);
  assert.deepEqual(errors, []);
  console.log("Halfling passed: Luck/Lucky on sheet d20 tests and death saves (campaign auto, declined, solo, manual one-shot, disadvantage).");
} finally { await browser.close(); }
