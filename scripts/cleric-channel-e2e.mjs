// Signed-in demo-tavern only. Pass ../shots/cleric-channel as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const pool = "Channel Divinity";
const secondary = "Channel Divinity:Cleric";
const action = page => b(page, "Channel Divinity (Cleric) einsetzen");
const turn = "Turn Undead";
const sear = "Turn Undead + Sear Undead";
const preserve = "Preserve Life";
const heal = "Divine Spark: Heilung";
const radiant = "Divine Spark: Radiant";
const necrotic = "Divine Spark: Necrotic";
const counts = map => Object.fromEntries(Object.entries(map?.mapValue.fields ?? {}).map(([k, v]) => [k, Number(v.integerValue)]));

async function seed(owner, id, level, { legacy = false, mixed = false } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const cleric = {
    features: ["Spellcasting"], spells: ["Guidance", "Bless", "Healing Word"],
    ...((legacy || level >= 3) && { subclass: "Life Domain" }),
  };
  // Only historical/progressed fixture creation uses the local emulator's admin identity.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + (mixed ? 4 : 0), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 14, dex: 12, con: 14, int: 10, wis: 18, cha: 14 },
    maxHp: 38, currentHp: 15, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [], savingThrows: ["wis", "cha"],
    concentration: "Bless", slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    usesUsed: { custom: 2, ...(mixed && { [pool]: 1 }) },
    ...(mixed ? {
      className: "Paladin", features: ["Spellcasting"], spells: ["Bless"],
      progression: {
        order: ["Paladin", "Cleric"], levels: { Paladin: 4, Cleric: level }, last: "Cleric",
        secondary: { Cleric: cleric },
      },
    } : { ...cleric, className: "Cleric" }),
  });
  return { path, owner, initial, id };
}

async function persisted(sheet, spent, rested = false) {
  const expected = { custom: 2, ...spent };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const used = counts(saved.usesUsed);
    if (i < 50 && !isDeepStrictEqual(used, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(used, expected, sheet.id);
    assert.deepEqual(counts(saved.slotsUsed), rested ? {} : { 1: 1 });
    assert.deepEqual(counts(saved.spellCasts), rested ? {} : { Bless: 1 });
    assert.equal(saved.concentration.stringValue, rested ? "" : "Bless");
    assert.equal(saved.currentHp.integerValue, rested ? "38" : "15", "healing targets are handled at the table");
    for (const key of ["progression", "spells", "features", "subclass"]) assert.deepEqual(saved[key], sheet.initial[key]);
    return;
  }
}

async function open(page, sheet) {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function picker(page, left) {
  await action(page).click();
  const dialog = page.getByRole("dialog", { name: "Channel Divinity (Cleric)", exact: true });
  await dialog.getByText(left + " übrig", { exact: true }).waitFor();
  for (const name of [heal, radiant, necrotic, turn]) assert(await b(dialog, name).isEnabled());
  return dialog;
}

async function choose(dialog, option, label) {
  await b(dialog, option).click();
  await dialog.waitFor({ state: "hidden" });
  const result = dialog.page().locator(".sh-toast");
  await result.getByText(label, { exact: true }).waitFor();
  return result;
}

async function compete(page, sheet) {
  const other = await login(sheet.owner.email, 1440);
  await open(other, sheet);
  const stale = await picker(other, "1/3");
  const ready = await picker(page, "1/3");
  // Hold a real transaction after its read while the other tab spends the final use.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await other.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([other.waitForRequest(commit, { timeout: 10000 }), b(stale, heal).click()]);
    const result = await choose(ready, turn, turn);
    assert.match(await result.innerText(), /WEI SG 15/);
    assert.equal(await result.locator(".sh-toast-total").count(), 0);
  } finally {
    release();
  }
  await stale.getByRole("alert").waitFor();
  assert.equal(await other.locator(".sh-toast").count(), 0, "no effect on a rejected claim");
  await other.close();
  await persisted(sheet, { [pool]: 3 });
  await page.reload();
  assert(await action(page).isDisabled());
}

async function primary(page, sheet) {
  await open(page, sheet);
  const dialog = await picker(page, "3/3");
  assert.match(await dialog.innerText(), /2d8\+4/);
  assert.match(await b(dialog, preserve).innerText(), /35 TP/);
  assert.match(await b(dialog, sear).innerText(), /4d8 Radiant/);
  assert.doesNotMatch(await dialog.innerText(), /Supreme Healing/);
  await shot(page, "life-domain", dialog);
  const spark = await choose(dialog, radiant, "Divine Spark · Radiant");
  const total = Number(await spark.locator(".sh-toast-total").innerText());
  assert(total >= 6 && total <= 20);
  assert((await spark.innerText()).includes("KON SG 15 · Bei Erfolg: " + Math.floor(total / 2)));
  await persisted(sheet, { [pool]: 1 });
  const healPool = await choose(await picker(page, "2/3"), preserve, preserve);
  assert.equal(await healPool.locator(".sh-toast-total").innerText(), "35");
  await persisted(sheet, { [pool]: 2 });
  await compete(page, sheet);

  await b(page, "☾ Kurze Rast").click();
  const rest = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(rest, "Rast beenden").click();
  await rest.waitFor({ state: "hidden" });
  await persisted(sheet, { [pool]: 2 });
  const damage = await choose(await picker(page, "1/3"), sear, "Sear Undead · Radiant");
  assert.match(await damage.innerText(), /4d8 · WEI SG 15/);
  await persisted(sheet, { [pool]: 3 });
  await b(page, "☀ Lange Rast").click();
  await persisted(sheet, {}, true);
  await page.reload();
  await b(await picker(page, "3/3"), "Schließen").click();
}

async function multiclass(page, sheet) {
  await open(page, sheet);
  const paladin = page.locator(".sh-use").filter({ hasText: "Channel Divinity (Paladin)" });
  assert(await b(paladin, "Nutzen").isEnabled());
  const dialog = await picker(page, "2/2");
  // Cleric 5 grants one die and 25 HP despite total level 9; proficiency uses the total.
  assert.match(await dialog.innerText(), /1d8\+4/);
  assert.match(await dialog.innerText(), /KON SG 16/);
  assert.match(await b(dialog, preserve).innerText(), /25 TP/);
  assert(await b(dialog, sear).isEnabled());
  await shot(page, "paladin-cleric", dialog);
  await choose(dialog, necrotic, "Divine Spark · Necrotic");
  await persisted(sheet, { [pool]: 1, [secondary]: 1 });
  await page.reload();
  await choose(await picker(page, "1/2"), preserve, preserve);
  await persisted(sheet, { [pool]: 1, [secondary]: 2 });
  assert(await action(page).isDisabled());
  assert(await b(paladin, "Nutzen").isEnabled());
}

try {
  const [desktop, owner] = await account("channel", 1440);
  await primary(desktop, await seed(owner, "life-seven", 7));
  await open(desktop, await seed(owner, "legacy-cleric", 7, { legacy: true }));
  assert.equal(await action(desktop).count(), 0);
  assert(await b(desktop.locator(".sh-use").filter({ hasText: pool }), "Nutzen").isEnabled());
  await open(desktop, await seed(owner, "cleric-one", 1));
  assert.equal(await action(desktop).count(), 0);
  await open(desktop, await seed(owner, "cleric-two", 2));
  const early = await picker(desktop, "2/2");
  for (const option of [sear, preserve]) assert.equal(await b(early, option).count(), 0);
  await b(early, "Schließen").click();

  const [mobile, other] = await account("channel-mixed", 390);
  await multiclass(mobile, await seed(other, "paladin-cleric", 5, { mixed: true }));
  const life = await seed(other, "life-eighteen", 18);
  await open(mobile, life);
  const supreme = await picker(mobile, "4/4");
  assert.match(await supreme.innerText(), /4d8\+4/);
  assert.match(await b(supreme, heal).innerText(), /Supreme Healing · 36 TP/);
  await shot(mobile, "supreme-healing", supreme);
  const healing = await choose(supreme, heal, "Divine Spark · Heilung");
  assert.equal(await healing.locator(".sh-toast-total").innerText(), "36");
  assert.match(await healing.innerText(), /Supreme Healing/);
  await persisted(life, { [pool]: 1 });
  assert.deepEqual(errors, []);
  console.log("Cleric Channel Divinity passed: effects, scaling, stale claim, both rests, separate pools and legacy exclusion.");
} finally {
  await browser.close();
}
