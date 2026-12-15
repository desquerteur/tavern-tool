// Signed-in demo-tavern only. Pass ../shots/lay-on-hands as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const pool = "Lay on Hands";
const action = page => b(page, "Lay on Hands einsetzen");
const confirm = dialog => b(dialog, "Bestätigen");
const input = (dialog, name) => dialog.getByRole("spinbutton", { name, exact: true });
const heal = (dialog, hp) => input(dialog, "Heilung in TP").fill(String(hp));
const self = dialog => dialog.getByRole("radio", { name: "Ich selbst", exact: true }).check();
const remove = (dialog, name) => dialog.getByRole("checkbox", { name, exact: true }).check();
const counts = map => Object.fromEntries(Object.entries(map?.mapValue.fields ?? {}).map(([k, v]) => [k, Number(v.integerValue)]));

async function seed(owner, id, level, legacy, mixed) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const paladin = { features: [pool, "Spellcasting"], spells: ["Bless"], subclass: "Oath of Devotion" };
  // Only the progressed fixture is seeded as admin. Interactions and reads use the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + (mixed ? 1 : 0), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 14, cha: 16 },
    maxHp: 52, currentHp: legacy ? 0 : 11, tempHp: 0, ac: 14, speed: 30,
    deathSaves: legacy ? { success: 1, fail: 2 } : { success: 0, fail: 0 },
    skillProficiencies: [], savingThrows: ["wis", "cha"], usesUsed: { custom: 2 },
    slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    ...(mixed ? {
      className: "Cleric", features: ["Spellcasting"], spells: ["Guidance"],
      ...(legacy && { subclass: "Life Domain" }),
      progression: {
        order: ["Cleric", "Paladin"], levels: { Cleric: 1, Paladin: level }, last: "Paladin",
        secondary: { Paladin: paladin },
      },
    } : { ...paladin, className: "Paladin" }),
  });
  return { path, owner, initial, id };
}

async function persisted(sheet, spent, hp) {
  const expected = spent ? { custom: 2, [pool]: spent } : { custom: 2 };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const used = counts(saved.usesUsed);
    if (i < 50 && !isDeepStrictEqual(used, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(used, expected, sheet.id);
    assert.equal(Number(saved.currentHp.integerValue), hp);
    assert.deepEqual(counts(saved.deathSaves), hp === 0 ? { success: 1, fail: 2 } : { success: 0, fail: 0 });
    assert.deepEqual(counts(saved.slotsUsed), spent ? { 1: 1 } : {});
    assert.deepEqual(counts(saved.spellCasts), spent ? { Bless: 1 } : {});
    for (const key of ["progression", "spells", "features", "subclass"]) assert.deepEqual(saved[key], sheet.initial[key]);
    return;
  }
}

async function open(page, sheet) {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function picker(page) {
  await action(page).click();
  const dialog = page.getByRole("dialog", { name: pool, exact: true });
  assert(await dialog.getByRole("radio", { name: "Anderes Wesen", exact: true }).isChecked());
  return dialog;
}

async function spend(dialog) {
  await confirm(dialog).click();
  await dialog.waitFor({ state: "hidden" });
}

async function rests(page, sheet, spent, hp) {
  await page.reload();
  assert(await action(page).isDisabled());
  await b(page, "☾ Kurze Rast").click();
  const rest = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(rest, "Rast beenden").click();
  await rest.waitFor({ state: "hidden" });
  await persisted(sheet, spent, hp);
  assert(await action(page).isDisabled());
  await b(page, "☀ Lange Rast").click();
  await persisted(sheet, 0, 52);
  await page.reload();
  assert(await action(page).isEnabled());
}

async function legacy(page, sheet) {
  await open(page, sheet);
  const cure = await picker(page);
  assert.equal(await cure.getByRole("checkbox").count(), 0);
  await input(cure, "Krankheiten").fill("2");
  await input(cure, "Gifte").fill("3");
  await heal(cure, 1);
  assert(await confirm(cure).isDisabled(), "2014 cures replace healing even with points left");
  await heal(cure, 0);
  await shot(page, "legacy-cures", cure);
  await spend(cure);
  await persisted(sheet, 25, 0);

  const revival = await picker(page);
  await self(revival);
  await heal(revival, 6);
  assert(await confirm(revival).isDisabled(), "Paladin 6 has only five points left");
  await heal(revival, 5);
  await spend(revival);
  await persisted(sheet, 30, 5);
  await rests(page, sheet, 30, 5);
}

async function compete(page, sheet) {
  const other = await login(sheet.owner.email, 1440);
  await open(other, sheet);
  const stale = await picker(other);
  await self(stale);
  await heal(stale, 28);
  const winner = await picker(page);
  await heal(winner, 28);
  // Pause the self-heal after its transaction read; the other-target claim wins the last points.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await other.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([other.waitForRequest(commit, { timeout: 10000 }), confirm(stale).click()]);
    await spend(winner);
  } finally {
    release();
  }
  await stale.getByRole("alert").waitFor();
  assert.equal(await other.locator(".sh-toast").count(), 0);
  await other.close();
  await persisted(sheet, 70, 11);
}

async function revised(page, sheet, race) {
  await open(page, sheet);
  const dialog = await picker(page);
  for (const name of ["Krankheiten", "Gifte"]) assert.equal(await input(dialog, name).count(), 0);
  assert.equal(await dialog.getByRole("checkbox").count(), 7);
  for (const name of ["Poisoned", "Blinded", "Charmed", "Deafened", "Frightened", "Paralyzed", "Stunned"]) {
    await remove(dialog, name);
  }
  await heal(dialog, 7);
  await shot(page, "restoring-touch", dialog);
  await spend(dialog);
  await persisted(sheet, 42, 11);
  if (race) {
    await compete(page, sheet);
    await rests(page, sheet, 70, 11);
  }
}

async function beforeUnlock(page, sheet) {
  await open(page, sheet);
  const dialog = await picker(page);
  assert.equal(await dialog.getByRole("checkbox").count(), 1, "Cleric 1 / Paladin 13 lacks Restoring Touch");
  await remove(dialog, "Poisoned");
  await heal(dialog, 61);
  assert(await confirm(dialog).isDisabled(), "65 points, not 70");
  await heal(dialog, 60);
  await shot(page, "poison-and-healing", dialog);
  await spend(dialog);
  await persisted(sheet, 65, 11);
  assert(await action(page).isDisabled());
}

try {
  const [desktop, owner] = await account("hands", 1440);
  await legacy(desktop, await seed(owner, "legacy-paladin", 6, true, false));
  await revised(desktop, await seed(owner, "revised-paladin", 14, false, false), true);
  const [mobile, other] = await account("hands-mixed", 390);
  await legacy(mobile, await seed(other, "legacy-secondary", 6, true, true));
  await beforeUnlock(mobile, await seed(other, "total-fourteen", 13, false, true));
  await revised(mobile, await seed(other, "revised-secondary", 14, false, true), false);
  assert.deepEqual(errors, []);
  console.log("Lay on Hands passed: both editions, self and other, class-level cures, concurrent spending and rests.");
} finally {
  await browser.close();
}
