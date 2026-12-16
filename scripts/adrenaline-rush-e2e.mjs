// Signed-in demo-tavern only. Pass ../shots/adrenaline-rush as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const rush = "Adrenaline Rush";
const fresh = { custom: 2, "Relentless Endurance": 1 };
const action = page => b(page, rush + " einsetzen");
const row = page => page.locator(".sh-use").filter({ has: action(page) });
const pip = (page, n, spent) => b(page, rush + " " + n + (spent ? " verbraucht" : " frei"));

async function open(page, owner, id, { species = "Orc", legacy = false, mixed = false, hp = 8, temp = 0 } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  // Only fixture creation uses admin access. All gameplay, concurrent edits and reads use the player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, species, ruleset: legacy ? "5e-2014" : "5e-2024",
    background: "Sage", className: "Warlock", level: mixed ? 5 : 2, savingThrows: ["wis", "cha"],
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    features: legacy || species !== "Orc" ? ["Pact Magic", rush] : ["Pact Magic"],
    equipment: [], skillProficiencies: [], spells: ["Light", "Armor of Agathys"], notes: "Keep",
    maxHp: 18, currentHp: hp, tempHp: temp, speed: 30, exhaustion: mixed ? 1 : 0, ac: 12, usesUsed: fresh,
    ...(mixed && { progression: {
      order: ["Warlock", "Sorcerer"], levels: { Warlock: 2, Sorcerer: 3 }, last: "Sorcerer",
      secondary: { Sorcerer: { subclass: "Draconic Sorcery", features: ["Font of Magic"], spells: ["Fire Bolt"] } },
    } }),
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
  return { page, owner, id, path, initial };
}

async function check({ page, owner, path, id, initial }, temp, uses, hp = 8) {
  const saved = await request(path, owner);
  const counters = Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)]);
  assert.deepEqual(Object.fromEntries(counters), uses, id + ": independent counters");
  assert.equal(Number(saved.currentHp.integerValue), hp, id + ": current HP");
  assert.equal(Number(saved.tempHp.integerValue), temp, id + ": temporary HP");
  if (temp) await page.getByText("+" + temp + " temp", { exact: true }).waitFor();
  for (const key of ["maxHp", "speed", "species", "features", "progression", "notes", "spells"]) {
    assert.deepEqual(saved[key], initial[key], id + ": " + key);
  }
}

async function preview(page) {
  await action(page).click();
  const dialog = page.getByRole("dialog", { name: rush, exact: true });
  await dialog.waitFor();
  return dialog;
}

async function choose(dialog, label) {
  await b(dialog, label).click();
  await dialog.waitFor({ state: "hidden" });
}

async function gates(page, owner) {
  // Even an imported feature named Adrenaline Rush cannot grant the species trait.
  for (const [id, options] of [["legacy-orc", { legacy: true }], ["revised-half-orc", { species: "Half-Orc" }]]) {
    await open(page, owner, id, options);
    assert.equal(await action(page).count(), 0, id);
    assert.equal(await pip(page, 1, false).count(), 0, id);
  }
  await open(page, owner, "downed-orc", { hp: 0 });
  await pip(page, 1, false).waitFor();
  assert(await action(page).isDisabled());
}

async function firstUse(page, owner) {
  const sheet = await open(page, owner, "Kora");
  await pip(page, 2, false).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), 2);
  await shot(page, "rush-action", row(page));
  const dialog = await preview(page);
  assert.match(await dialog.innerText(), /Dash.*Bonus.*\+30 ft/i);
  await shot(page, "rush-confirm", dialog);
  await check(sheet, 0, fresh);
  await choose(dialog, "Abbrechen");
  await check(sheet, 0, fresh);
  await choose(await preview(page), "Einsetzen");
  await pip(page, 1, true).waitFor();
  await pip(page, 2, false).waitFor();
  await check(sheet, 2, { ...fresh, [rush]: 1 });
}

async function multiclass(page, owner) {
  // Neither class alone has PB +3. Both the grant and the use limit must use total level.
  const sheet = await open(page, owner, "Thara", { mixed: true, temp: 9 });
  await pip(page, 3, false).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), 3);
  await shot(page, "rush-action", row(page));
  const dialog = await preview(page);
  assert.match(await dialog.innerText(), /Dash.*Bonus.*\+25 ft/i, "one level of Exhaustion reduces Dash speed");
  await shot(page, "rush-choice", dialog);
  await choose(dialog, "Abbrechen");
  await check(sheet, 9, fresh);
  await choose(await preview(page), "Behalten");
  await pip(page, 1, true).waitFor();
  await check(sheet, 9, { ...fresh, [rush]: 1 });
  await choose(await preview(page), "Ersetzen");
  await pip(page, 2, true).waitFor();
  await check(sheet, 3, { ...fresh, [rush]: 2 });

  const stale = await preview(page);
  await request(sheet.path + "?updateMask.fieldPaths=tempHp", owner, { tempHp: 11 });
  await b(stale, "Ersetzen").click();
  await stale.getByRole("alert").waitFor();
  await page.reload();
  await pip(page, 3, false).waitFor();
  await check(sheet, 11, { ...fresh, [rush]: 2 });
  await choose(await preview(page), "Behalten");
  await page.reload();
  await pip(page, 3, true).waitFor();
  await check(sheet, 11, { ...fresh, [rush]: 3 });
  assert(await action(page).isDisabled());

  await b(page, "☾ Kurze Rast").click();
  await choose(page.getByRole("dialog", { name: "Kurze Rast", exact: true }), "Rast beenden");
  await pip(page, 1, false).waitFor();
  await check(sheet, 11, { ...fresh, [rush]: 0 });
  await choose(await preview(page), "Ersetzen");
  await check(sheet, 3, { ...fresh, [rush]: 1 });
  await b(page, "☀ Lange Rast").click();
  await pip(page, 1, false).waitFor();
  await page.getByRole("button", { name: /^Hit Points 18 von 18\b/ }).waitFor();
  await check(sheet, 0, { custom: 2 }, 18);
  assert(await action(page).isEnabled());
}

try {
  const [desktop, owner] = await account("rush", 1440);
  await gates(desktop, owner);
  await firstUse(desktop, owner);
  const [mobile, other] = await account("rush-mobile", 390);
  await multiclass(mobile, other);
  assert.deepEqual(errors, []);
  console.log("Adrenaline Rush passed: gates, cancel, PB, keep/replace, stale state, reload, depletion and both rests.");
} finally {
  await browser.close();
}
