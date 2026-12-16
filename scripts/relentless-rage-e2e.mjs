// Signed-in demo-tavern only. Pass ../shots/relentless-rage as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const feature = "Relentless Rage";
const region = dialog => dialog.getByRole("region", { name: feature, exact: true });
const beforeRest = { custom: 2, Rage: 2 };

async function seed(page, owner, ruleset, level, mixed = true) {
  const maxHp = mixed ? 60 : 17;
  const id = "relentless-" + ruleset + "-" + level + (mixed ? "-mixed" : "");
  const path = "users/" + owner.localId + "/characters/" + id;
  const barbarian = { features: ["Rage", ...(level >= 11 ? [feature] : [])], spells: [], subclass: "Path of the Berserker" };
  // Only setup uses emulator admin access. Verify writes through the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + Number(mixed), ruleset,
    species: "Elf", background: "Soldier", equipment: [], notes: "Keep these notes.",
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
    maxHp, currentHp: 6, tempHp: 5, ac: 14, speed: 30, skillProficiencies: [],
    deathSaves: { success: 0, fail: 0 }, usesUsed: beforeRest, savingThrows: ["str", "con"],
    ...(mixed ? {
      className: "Fighter", features: ["Second Wind"], spells: [],
      progression: { order: ["Fighter", "Barbarian"], levels: { Fighter: 1, Barbarian: level },
        last: "Barbarian", secondary: { Barbarian: barbarian } },
    } : { ...barbarian, className: "Barbarian" }),
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  const sheet = { page, owner, path, initial, id, maxHp };
  await check(sheet, 6, 5, beforeRest);
  return sheet;
}

async function check({ page, path, owner, id, initial, maxHp }, hp, temp, counters, failures = 0) {
  await page.getByRole("button", { name: new RegExp("^Hit Points " + hp + " von " + maxHp + "\\b") }).waitFor();
  const saved = await request(path, owner);
  const uses = Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)]));
  assert.deepEqual(uses, counters, id + ": attempts and independent resources");
  const saves = saved.deathSaves.mapValue.fields;
  assert.deepEqual([saved.currentHp, saved.tempHp, saves.success, saves.fail].map(v => Number(v.integerValue)),
    [hp, temp, 0, failures], id + ": HP and death saves");
  for (const key of ["notes", "features", "progression", "maxHp", "abilities"]) {
    assert.deepEqual(saved[key], initial[key], id + ": " + key);
  }
}

async function preview({ page }, amount) {
  await page.getByRole("button", { name: /^Hit Points \d+ von/ }).click();
  const dialog = page.getByRole("dialog", { name: "Hit Points ändern" });
  await dialog.getByLabel("Betrag").fill(String(amount));
  return dialog;
}

async function submit(dialog, action = "Damage") {
  await b(dialog, action).click();
  await dialog.waitFor({ state: "hidden" });
}

async function attempt(sheet, amount, dc, bonus) {
  const dialog = await preview(sheet, amount);
  const panel = region(dialog);
  const choice = panel.getByRole("checkbox", { name: feature, exact: true });
  assert.equal(await choice.isChecked(), false, "Rage must be confirmed for each hit");
  if (bonus !== undefined) {
    await choice.check();
    await panel.getByLabel("Situativer Bonus").fill(String(bonus));
    assert.match(await panel.innerText(), new RegExp("SG " + dc + "\\b"));
  }
  return dialog;
}

async function excluded(sheet, amount, why) {
  const dialog = await preview(sheet, amount);
  assert.equal(await region(dialog).count(), 0, why);
  await submit(dialog);
}

async function exercise(page, owner, ruleset) {
  const revised = ruleset === "5e-2024";
  const low = await seed(page, owner, ruleset, 10);
  await excluded(low, 11, "total level 11 is not Barbarian 11");
  await check(low, 0, 0, beforeRest);

  const sheet = await seed(page, owner, ruleset, 11);
  await excluded(sheet, 5, "fully absorbed");
  await check(sheet, 6, 0, beforeRest);
  const success = await attempt(sheet, 6);
  const choice = region(success).getByRole("checkbox", { name: feature, exact: true });
  await choice.check();
  await success.getByLabel("Betrag").fill("7");
  assert.equal(await choice.isChecked(), false, "changing damage must clear the confirmation");
  await success.getByLabel("Betrag").fill("6");
  await choice.check();
  assert.match(await region(success).innerText(), /SG 10\b/);
  await shot(page, sheet.id, success);
  await region(success).getByLabel("Situativer Bonus").fill("99");
  await submit(success);
  const survived = revised ? 22 : 1; // Barbarian 11, not character level 12.
  await check(sheet, survived, 0, { ...beforeRest, [feature]: 1 });
  await page.reload();
  await submit(await attempt(sheet, survived, 15, -99));
  await check(sheet, 0, 0, { ...beforeRest, [feature]: 2 });
  await submit(await preview(sheet, 6), "Heal");

  // Only the counter changes. An HP-only transaction guard would accept this stale DC.
  const stale = await attempt(sheet, 6, 20, 99);
  const updated = { ...beforeRest, [feature]: 3 };
  await request(sheet.path + "?updateMask.fieldPaths=usesUsed", owner, { usesUsed: updated });
  await b(stale, "Damage").click();
  await stale.getByRole("alert").waitFor();
  await check(sheet, 6, 0, updated);
  await submit(stale, "Schließen");

  await b(page, "☾ Kurze Rast").click();
  await submit(page.getByRole("dialog", { name: "Kurze Rast" }), "Rast beenden");
  const rested = { custom: 2, Rage: revised ? 1 : 2, [feature]: 0 };
  await check(sheet, 6, 0, rested);
  await submit(await attempt(sheet, 6)); // Decline the save.
  await check(sheet, 0, 0, rested);
  await submit(await preview(sheet, 6), "Heal");
  await submit(await attempt(sheet, 6, 10, 99));
  await check(sheet, survived, 0, { ...rested, [feature]: 1 });
  await b(page, "☀ Lange Rast").click();
  await check(sheet, 60, 0, { custom: 2 });
  await excluded(sheet, 120, "massive damage at the exact instant-death threshold");
  await check(sheet, 0, 0, { custom: 2 }, 3);

  if (revised) {
    const capped = await seed(page, owner, ruleset, 11, false);
    await submit(await attempt(capped, 11, 10, 99));
    await check(capped, 17, 0, { ...beforeRest, [feature]: 1 });
  }
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("relentless-" + width, width);
    await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
    for (const ruleset of ["5e-2014", "5e-2024"]) await exercise(page, owner, ruleset);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Relentless Rage passed: both editions and widths, multiclass gate, exclusions, opt-in, HP cap, rising DC, stale counter and both rests.");
} finally {
  await browser.close();
}
