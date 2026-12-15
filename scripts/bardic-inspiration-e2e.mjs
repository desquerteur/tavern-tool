// Signed-in demo-tavern only. Pass ../shots/bardic-inspiration as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const pool = "Bardic Inspiration";
const give = "Inspiration verleihen";
const superior = "Superior Inspiration";
const first = "Grad 1 einsetzen";
const pact = "Paktplatz einsetzen";
const counts = map => Object.fromEntries(Object.entries(map?.mapValue.fields ?? {}).map(([k, v]) => [k, Number(v.integerValue)]));

async function seed(owner, id, { level, spent, legacy = false, mixed = false }) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const bard = { features: [pool, "Spellcasting"], spells: ["Bane", "Healing Word"], subclass: "College of Lore" };
  // Only the progressed fixture is seeded as admin. Reads and play use the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + Number(mixed), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 16 },
    maxHp: 38, currentHp: 35, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    usesUsed: { custom: 2, [pool]: spent }, slotsUsed: { 1: 3 }, spellCasts: { Bane: 1 }, concentration: "Bane",
    ...(mixed ? {
      className: "Warlock", savingThrows: ["wis", "cha"], features: ["Pact Magic"], spells: ["Eldritch Blast", "Hex"],
      ...(legacy && { subclass: "The Fiend" }),
      progression: {
        order: ["Warlock", "Bard"], levels: { Warlock: 1, Bard: level }, last: "Bard", secondary: { Bard: bard },
      },
    } : { ...bard, className: "Bard", savingThrows: ["dex", "cha"] }),
  });
  return { path, owner, initial, id, legacy };
}

async function persisted(page, sheet, spent, slots = { 1: 3 }) {
  const expected = spent === undefined
    ? { uses: { custom: 2 }, slots: {}, casts: {}, concentration: "" }
    : { uses: { custom: 2, [pool]: spent }, slots, casts: { Bane: 1 }, concentration: "Bane" };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const actual = { uses: counts(saved.usesUsed), slots: counts(saved.slotsUsed),
      casts: counts(saved.spellCasts), concentration: saved.concentration?.stringValue };
    if (i < 50 && !isDeepStrictEqual(actual, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id);
    // The transaction can finish before the live sheet receives its snapshot.
    for (let i = 1; i <= 3; i++) {
      await b(page, pool + " " + i + (i <= (spent ?? 0) ? " verbraucht" : " frei")).waitFor();
    }
    for (const key of ["progression", "features", "spells", "subclass"]) assert.deepEqual(saved[key], sheet.initial[key]);
    return;
  }
}

async function open(page, sheet) {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function picker(page, sheet, die) {
  await b(page, pool).click();
  const dialog = page.getByRole("dialog", { name: pool, exact: true });
  await dialog.waitFor();
  const text = await dialog.innerText();
  assert.match(text, new RegExp("\\b" + die + "\\b", "i"));
  assert.match(text, sheet.legacy ? /10\s+Minuten/ : /1\s+Stunde/);
  return dialog;
}

async function choose(dialog, button) {
  await b(dialog, button).click();
  await dialog.waitFor({ state: "hidden" });
}

async function shortRest(page) {
  await b(page, "☾ Kurze Rast").click();
  const dialog = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await choose(dialog, "Rast beenden");
}

async function noExchange(dialog) {
  assert.equal(await dialog.getByRole("button", { name: /^Grad \d+ einsetzen$/ }).count(), 0);
  assert.equal(await b(dialog, pact).count(), 0);
}

async function beforeFont(page, sheet) {
  await open(page, sheet);
  const low = await picker(page, sheet, "d6");
  await noExchange(low); // Total level 5, but only four Bard levels.
  assert.equal(await b(low, superior).count(), 0);
  await choose(low, give);
  await persisted(page, sheet, 3);
  await shortRest(page);
  await persisted(page, sheet, 3, { 1: 3, pact: 0 });
  await page.reload();
  const empty = await picker(page, sheet, "d6");
  assert(await b(empty, give).isDisabled());
  await choose(empty, "Schließen");
  await b(page, "☀ Lange Rast").click();
  await persisted(page, sheet, undefined);
  await page.reload();
  const full = await picker(page, sheet, "d6");
  assert(await b(full, give).isEnabled());
  await choose(full, "Schließen");
}

async function lastGrant(page, sheet) {
  await open(page, sheet);
  const other = await login(sheet.owner.email, 1440);
  await open(other, sheet);
  const stale = await picker(other, sheet, "d8");
  const winner = await picker(page, sheet, "d8");
  await noExchange(winner);
  await shot(page, "legacy-last-grant", winner);
  // Pause one grant after its transaction read so the other tab spends the last use.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await other.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([other.waitForRequest(commit, { timeout: 10000 }), b(stale, give).click()]);
    await choose(winner, give);
  } finally {
    release();
  }
  await stale.getByRole("alert").waitFor();
  assert.equal(await other.locator(".sh-toast").count(), 0);
  await other.close();
  await persisted(page, sheet, 3);
  await shortRest(page);
  await persisted(page, sheet, 0);
}

async function exchange(page, sheet) {
  await open(page, sheet);
  const available = await picker(page, sheet, "d8");
  assert(await b(available, pact).isEnabled());
  await choose(available, first);
  await persisted(page, sheet, 0, { 1: 4 });
  const full = await picker(page, sheet, "d8");
  assert(await b(full, "Grad 2 einsetzen").isDisabled());
  assert(await b(full, pact).isDisabled());
  await choose(full, give);
  await persisted(page, sheet, 1, { 1: 4 });
  await choose(await picker(page, sheet, "d8"), give);
  await persisted(page, sheet, 2, { 1: 4 });
  const missing = await picker(page, sheet, "d8");
  assert(await b(missing, first).isDisabled());
  await shot(page, "font-pact", missing);
  await choose(missing, pact);
  await persisted(page, sheet, 1, { 1: 4, pact: 1 });
  await page.reload();
  const paid = await picker(page, sheet, "d8");
  assert(await b(paid, pact).isDisabled());
  assert(await b(paid, "Grad 2 einsetzen").isEnabled());
  await choose(paid, "Schließen");
  await shortRest(page);
  await persisted(page, sheet, 0, { 1: 4, pact: 0 });
}

async function initiative(page, sheet) {
  await open(page, sheet);
  const empty = await picker(page, sheet, "d12");
  assert(await b(empty, give).isDisabled());
  assert.match(await empty.innerText(), /Initiative/i);
  if (sheet.legacy) await noExchange(empty);
  else assert.equal(await b(empty, pact).count(), 0);
  await shot(page, "superior-" + sheet.id, empty);
  await choose(empty, superior);
  await persisted(page, sheet, sheet.legacy ? 2 : 1);
  const restored = await picker(page, sheet, "d12");
  assert(await b(restored, superior).isDisabled());
  if (sheet.legacy) return choose(restored, "Schließen");
  // One remaining use: regain just one, not two more.
  await choose(restored, give);
  await persisted(page, sheet, 2);
  await choose(await picker(page, sheet, "d12"), superior);
  await persisted(page, sheet, 1);
}

try {
  const [desktop, owner] = await account("bard", 1440);
  await lastGrant(desktop, await seed(owner, "legacy-five", { legacy: true, level: 5, spent: 2 }));
  await initiative(desktop, await seed(owner, "legacy-twenty", { legacy: true, level: 20, spent: 3 }));
  await initiative(desktop, await seed(owner, "revised-eighteen", { level: 18, spent: 3 }));
  const [mobile, other] = await account("bard-mixed", 390);
  await beforeFont(mobile, await seed(other, "total-five", { mixed: true, level: 4, spent: 2 }));
  await exchange(mobile, await seed(other, "secondary-five", { mixed: true, level: 5, spent: 1 }));
  for (const [id, legacy, level] of [["total-twenty", true, 19], ["total-eighteen", false, 17]]) {
    const sheet = await seed(other, id, { legacy, level, mixed: true, spent: 3 });
    await open(mobile, sheet);
    const locked = await picker(mobile, sheet, "d12");
    assert.equal(await b(locked, superior).count(), 0, id);
    await choose(locked, "Schließen");
  }
  assert.deepEqual(errors, []);
  console.log("Bardic Inspiration passed: both editions, last-use race, class gates, ordinary and Pact payments, rests and initiative.");
} finally {
  await browser.close();
}
