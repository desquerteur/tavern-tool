// Signed-in demo-tavern only. Pass ../shots/hit-point-change as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const hpButton = (page, hp) => page.getByRole("button", { name: new RegExp("^Hit Points " + hp + " von 12\\b") });
const stabilize = "Stabilisieren";
const setTemp = "Temp-HP setzen";

async function seed(owner, ruleset) {
  const id = "hp-" + ruleset;
  const path = "users/" + owner.localId + "/characters/" + id;
  // Privileged setup only. Check every write as the signed-in player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: 1, ruleset,
    className: "Fighter", species: "Human", background: "Soldier",
    savingThrows: ["str", "con"], features: ["Second Wind"], spells: [],
    equipment: [], notes: "Keep these notes.", skillProficiencies: ["Athletics"],
    abilities: { str: 16, dex: 12, con: 14, int: 8, wis: 16, cha: 10 },
    maxHp: 12, currentHp: 6, tempHp: 5, ac: 14, speed: 30,
    deathSaves: { success: 0, fail: 0 }, inspiration: true, exhaustion: 1,
    usesUsed: { "Second Wind": 1 }, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
  });
  return { path, owner, initial, id, url: base + "/sheet/" + id + "?tab=actions" };
}

async function check(page, sheet, hp, temp, success = 0, fail = 0) {
  const expected = [hp, temp, success, fail];
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const saves = saved.deathSaves.mapValue.fields;
    const actual = [saved.currentHp, saved.tempHp, saves.success, saves.fail].map(v => Number(v.integerValue));
    if (i < 50 && actual.some((value, index) => value !== expected[index])) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id + ": HP, temporary HP, successes, failures");
    for (const key of Object.keys(sheet.initial)) {
      if (!["currentHp", "tempHp", "deathSaves", "updatedAt"].includes(key)) {
        assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
      }
    }
    break;
  }
  await hpButton(page, hp).waitFor();
  assert.equal(await page.locator(".sh-death .ok.on").count(), success);
  assert.equal(await page.locator(".sh-death .bad.on").count(), fail);
  assert.equal(await b(page, "Death Save würfeln").count(), Number(!hp && success < 3 && fail < 3));
}

async function edit(page) {
  await page.getByRole("button", { name: /^Hit Points \d+ von/ }).click();
  const dialog = page.getByRole("dialog", { name: "Hit Points ändern" });
  await dialog.waitFor();
  return dialog;
}

async function change(page, sheet, action, amount, expected, critical = false) {
  const dialog = await edit(page);
  if (action !== stabilize) {
    await dialog.getByLabel(action === setTemp ? "Temporary Hit Points" : "Betrag").fill(String(amount));
  }
  if (critical) {
    await dialog.getByRole("checkbox", { name: "Kritischer Treffer" }).check();
    if (sheet.id === "hp-5e-2024") await shot(page, "critical", dialog);
  }
  if (action === "HP setzen" && amount > 0) {
    assert(!await b(dialog, "Heal").isVisible() || await b(dialog, "Heal").isDisabled(), "ordinary healing cannot undo death");
    assert(!await b(dialog, stabilize).isVisible());
  }
  await b(dialog, action).click();
  await dialog.waitFor({ state: "hidden" });
  await check(page, sheet, ...expected);
}

async function competingHit(page, sheet) {
  const other = await login(sheet.owner.email, page.viewportSize().width);
  try {
    await other.goto(sheet.url);
    await hpButton(other, 0).waitFor();
    const stale = await edit(other);
    await stale.getByLabel("Betrag").fill("1");
    await page.bringToFront();
    // Only the failure count changes. Comparing HP and temporary HP alone would miss this.
    await change(page, sheet, "Damage", 1, [0, 0, 0, 1]);
    await other.bringToFront();
    await other.locator(".sh-death .bad.on").waitFor();
    const submit = b(stale, "Damage");
    if (await submit.isEnabled()) await submit.click();
    await stale.getByRole("alert").waitFor();
    await check(page, sheet, 0, 0, 0, 1);
  } finally {
    await other.close();
  }
}

async function exercise(page, sheet) {
  await page.goto(sheet.url);
  await check(page, sheet, 6, 5);
  const apply = (...args) => change(page, sheet, ...args);
  await apply("Damage", 2, [6, 3]);
  await apply("Damage", 5, [4, 0]);
  await apply(setTemp, 2, [4, 2]);
  // 17 - 2 temporary - 4 current = 11 remaining. Crossing zero is not a failure.
  await apply("Damage", 17, [0, 0]);
  await competingHit(page, sheet);
  await apply(stabilize, null, [0, 0, 3, 0]);
  await page.reload();
  await check(page, sheet, 0, 0, 3, 0);
  await apply(setTemp, 4, [0, 4, 3, 0]);
  // Even fully absorbed damage at zero breaks stability. A critical hit costs two saves.
  await apply("Damage", 1, [0, 3, 0, 2], true);
  await apply("Heal", 2, [2, 3]);
  await apply("Heal", 20, [12, 3]);
  await apply(setTemp, 0, [12, 0]);
  await apply("HP setzen", 0, [0, 0]);
  await apply("Damage", 12, [0, 0, 0, 3]);
  await apply("HP setzen", 6, [6, 0]);
  await apply("Damage", 18, [0, 0, 0, 3]);
  await page.reload();
  await check(page, sheet, 0, 0, 0, 3);
  await apply("HP setzen", 6, [6, 0]);
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("hp-" + width, width);
    for (const ruleset of ["5e-2014", "5e-2024"]) await exercise(page, await seed(owner, ruleset));
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Hit points passed: both editions and widths, absorption, stale saves, stability, critical hits, healing, instant death, correction and reload.");
} finally {
  await browser.close();
}
