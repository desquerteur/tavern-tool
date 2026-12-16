// Signed-in demo-tavern only. Pass ../shots/relentless-endurance as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const endurance = "Relentless Endurance";
const rage = "Relentless Rage";
const fresh = { custom: 2 };
const spent = { ...fresh, [endurance]: 1 };
const region = (dialog, name) => dialog.getByRole("region", { name, exact: true });
const choice = (dialog, name = endurance) => region(dialog, name).getByRole("checkbox", { name, exact: true });
const bonus = dialog => dialog.getByLabel("Situativer Bonus");

async function seed(page, owner, ruleset, scenario) {
  const id = "endure-" + ruleset + "-" + scenario;
  const path = "users/" + owner.localId + "/characters/" + id;
  const revised = ruleset === "5e-2024";
  const species = revised ? "Orc" : "Half-Orc";
  const focus = scenario.startsWith("focus");
  const barbarian = scenario === "rage";
  const usesUsed = barbarian ? { ...fresh, Rage: 1 } : fresh;
  // Only setup uses emulator admin access. Verify writes through the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: barbarian ? "Thara" : "Kora", ruleset, level: 11,
    species: scenario === "wrong" ? (revised ? "Half-Orc" : "Orc") : species,
    background: "Soldier", equipment: [], notes: "Keep these notes.", skillProficiencies: [],
    className: barbarian ? "Barbarian" : "Warlock",
    features: barbarian ? ["Rage", rage] : ["Pact Magic"],
    spells: barbarian ? [] : ["Darkness"], savingThrows: barbarian ? ["str", "con"] : ["wis", "cha"],
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    maxHp: 80, currentHp: 6, tempHp: 5, ac: 14, speed: 30, usesUsed,
    deathSaves: { success: 0, fail: 0 },
    ...(focus && { concentration: "Darkness", spellCasts: { Darkness: 1 } }),
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  const sheet = { page, owner, path, initial, id };
  await check(sheet, 6, 5, usesUsed);
  return sheet;
}

async function check({ page, owner, path, initial, id }, hp, temp, counters, failures = 0) {
  await page.getByRole("button", { name: new RegExp("^Hit Points " + hp + " von 80\\b") }).waitFor();
  const saved = await request(path, owner);
  const uses = Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)]);
  assert.deepEqual(Object.fromEntries(uses), counters, id + ": independent counters");
  const saves = saved.deathSaves.mapValue.fields;
  assert.deepEqual([saved.currentHp, saved.tempHp, saves.success, saves.fail].map(v => Number(v.integerValue)),
    [hp, temp, 0, failures], id + ": HP and death saves");
  for (const key of ["notes", "features", "abilities", "species", "maxHp", "spells"]) {
    assert.deepEqual(saved[key], initial[key], id + ": " + key);
  }
  return saved;
}

async function preview({ page }, amount, offered = true) {
  await page.getByRole("button", { name: /^Hit Points \d+ von/ }).click();
  const dialog = page.getByRole("dialog", { name: "Hit Points ändern" });
  await dialog.getByLabel("Betrag").fill(String(amount));
  if (offered) assert.equal(await choice(dialog).isChecked(), false, "each hit requires a new opt-in");
  else assert.equal(await region(dialog, endurance).count(), 0, "Endurance should not be offered");
  return dialog;
}

async function submit(dialog, action = "Damage") {
  await b(dialog, action).click();
  await dialog.waitFor({ state: "hidden" });
}

async function boundaries(page, owner, ruleset) {
  const wrong = await seed(page, owner, ruleset, "wrong");
  await submit(await preview(wrong, 11, false));
  await check(wrong, 0, 0, fresh);

  const sheet = await seed(page, owner, ruleset, "decline");
  const hit = await preview(sheet, 11);
  await choice(hit).check();
  await hit.getByLabel("Betrag").fill("12");
  assert.equal(await choice(hit).isChecked(), false, "changing the amount clears the choice");
  await submit(hit);
  await check(sheet, 0, 0, fresh);
  const critical = await preview(sheet, 1, false);
  await critical.getByLabel("Kritischer Treffer").check();
  await submit(critical);
  await check(sheet, 0, 0, fresh, 2);

  const massive = await seed(page, owner, ruleset, "massive");
  // Five temporary HP and six real HP: 90 leaves 79 overflow; 91 kills outright.
  await submit(await preview(massive, 90), "Schließen");
  await submit(await preview(massive, 91, false));
  await check(massive, 0, 0, fresh, 3);
}

async function resource(page, owner, ruleset) {
  const sheet = await seed(page, owner, ruleset, "rests");
  await submit(await preview(sheet, 10, false), "Schließen");
  const hit = await preview(sheet, 11);
  await choice(hit).check();
  await shot(page, sheet.id, hit);
  await submit(hit);
  await check(sheet, 1, 0, spent);
  await page.reload();
  await check(sheet, 1, 0, spent);
  await submit(await preview(sheet, 1, false), "Schließen");
  await b(page, "☾ Kurze Rast").click();
  await submit(page.getByRole("dialog", { name: "Kurze Rast" }), "Rast beenden");
  await check(sheet, 1, 0, spent);
  await submit(await preview(sheet, 1, false), "Schließen");
  await b(page, "☀ Lange Rast").click();
  await check(sheet, 80, 0, fresh);

  // Another device spends only the trait after the post-rest preview opens.
  const stale = await preview(sheet, 80);
  await choice(stale).check();
  await request(sheet.path + "?updateMask.fieldPaths=usesUsed", owner, { usesUsed: spent });
  await b(stale, "Damage").click();
  await stale.getByRole("alert").waitFor();
  await check(sheet, 80, 0, spent);
  await submit(stale, "Schließen");
}

async function concentration(page, owner, ruleset, success) {
  const sheet = await seed(page, owner, ruleset, success ? "focus-keep" : "focus-lose");
  const hit = await preview(sheet, 26);
  assert.equal(await bonus(hit).count(), 0, "without Endurance, zero HP ends concentration");
  await choice(hit).check();
  assert.match(await region(hit, "Konzentration").innerText(), /SG 13\b/, "DC uses all damage before temp HP");
  if (success) await shot(page, sheet.id, hit);
  await bonus(hit).fill(success ? "99" : "-99");
  await submit(hit);
  const saved = await check(sheet, 1, 0, spent);
  assert.equal(saved.concentration.stringValue, success ? "Darkness" : "");
  assert.deepEqual(saved.spellCasts, sheet.initial.spellCasts);
}

async function alternatives(page, owner) {
  const sheet = await seed(page, owner, "5e-2024", "rage");
  const hit = await preview(sheet, 11);
  const trait = choice(hit);
  const attempt = choice(hit, rage);
  assert.equal(await attempt.isChecked(), false);
  await trait.check();
  await attempt.check();
  assert.equal(await trait.isChecked(), false);
  await bonus(hit).waitFor();
  await trait.check();
  assert.equal(await attempt.isChecked(), false);
  assert.equal(await bonus(hit).count(), 0);
  await shot(page, sheet.id, hit);
  await submit(hit);
  await check(sheet, 1, 0, { ...spent, Rage: 1 });
  const next = await preview(sheet, 1, false);
  await choice(next, rage).check();
  await bonus(next).fill("99");
  await submit(next);
  await check(sheet, 22, 0, { ...spent, Rage: 1, [rage]: 1 });
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("endurance-" + width, width);
    await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
    for (const ruleset of ["5e-2014", "5e-2024"]) {
      await boundaries(page, owner, ruleset);
      await resource(page, owner, ruleset);
      await concentration(page, owner, ruleset, true);
      await concentration(page, owner, ruleset, false);
    }
    await alternatives(page, owner);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Relentless Endurance passed: both editions and widths, species gates, damage boundaries, choice, reload, rests, stale use, concentration and Rage.");
} finally {
  await browser.close();
}
