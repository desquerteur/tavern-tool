// Signed-in demo-tavern only. Pass ../shots/lore-inspiration as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const pool = "Bardic Inspiration";
const cutting = "Cutting Words";
const peerless = "Peerless Skill";
const gap = dialog => dialog.getByRole("spinbutton", { name: "Fehlende Punkte", exact: true });
const pip = (page, n, spent) => b(page, pool + " " + n + (spent ? " verbraucht" : " frei"));

async function seed(owner, id, { level = 14, mixed = false, legacy = false, subclass = "College of Lore" } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const bard = { features: [pool, "Spellcasting"], spells: ["Bane", "Healing Word"], subclass };
  // Only seed as admin; the browser and persisted checks use the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + Number(mixed), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 16 },
    maxHp: 38, currentHp: 35, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    usesUsed: { custom: 2, [pool]: 0 }, slotsUsed: { 1: 2 }, spellCasts: { Bane: 1 }, concentration: "Bane",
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

async function persisted(page, sheet, spent) {
  // A manual pip correction can reach the live sheet before the server.
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const uses = saved.usesUsed.mapValue.fields;
    if (i < 50 && Number(uses[pool]?.integerValue) !== spent) {
      await delay(100);
      continue;
    }
    assert.deepEqual(uses, { custom: { integerValue: "2" }, [pool]: { integerValue: String(spent) } }, sheet.id);
    for (const key of ["progression", "subclass", "slotsUsed", "spellCasts", "concentration", "features", "spells"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    for (let n = 1; n <= 3; n++) await pip(page, n, n <= spent).waitFor();
    return;
  }
}

async function open(page, sheet) {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function picker(page) {
  await b(page, pool).click();
  const dialog = page.getByRole("dialog", { name: pool, exact: true });
  await dialog.waitFor();
  return dialog;
}

async function roll(dialog, action, sides, detail) {
  await b(dialog, action).click();
  await dialog.waitFor({ state: "hidden" });
  const result = dialog.page().locator(".sh-toast").filter({ hasText: action });
  await result.waitFor();
  assert.match(await result.locator(".sh-toast-detail").innerText(), detail);
  const total = Number(await result.locator(".sh-toast-total").innerText());
  const face = action === cutting ? -total : total;
  assert(Number.isInteger(face) && face >= 1 && face <= sides, action + ": " + total);
  await b(result, "Schließen").click();
}

async function gates(page, owner) {
  // An early subclass on an imported sheet must not unlock a feature at total level 3 or 14.
  for (const [id, options, hasCutting] of [
    ["total-three", { level: 2, mixed: true }, false],
    ["total-fourteen", { level: 13, legacy: true, mixed: true }, true],
    ["other-college", { subclass: "Custom College" }, false],
  ]) {
    const sheet = await seed(owner, id, options);
    await open(page, sheet);
    const dialog = await picker(page);
    assert(await b(dialog, "Inspiration verleihen").isEnabled());
    assert.equal(await b(dialog, cutting).count(), Number(hasCutting), id);
    assert.equal(await b(dialog, peerless).count(), 0, id);
    assert.equal(await gap(dialog).count(), 0, id);
    await b(dialog, "Schließen").click();
  }
  const sheet = await seed(owner, "bard-three", { level: 3 });
  await open(page, sheet);
  const dialog = await picker(page);
  assert.equal(await b(dialog, peerless).count(), 0);
  assert.match(await b(dialog, cutting).innerText(), /1d6/);
  await roll(dialog, cutting, 6, /abziehen/);
  await persisted(page, sheet, 1);
}

async function lore(page, sheet, compete) {
  await open(page, sheet);
  const first = await picker(page);
  // A secondary Bard 14 still rolls a d10 even at total level 15.
  for (const action of [cutting, peerless]) assert.match(await b(first, action).innerText(), /1d10/);
  assert.equal(await gap(first).count(), sheet.legacy ? 0 : 1);
  await b(first, peerless).scrollIntoViewIfNeeded();
  await shot(page, sheet.id, first);

  const other = compete ? await login(sheet.owner.email, 1440) : undefined;
  if (other) {
    await open(other, sheet);
    await gap(await picker(other)).fill("20");
  }
  await roll(first, cutting, 10, /abziehen/);
  await persisted(page, sheet, 1);
  if (other) {
    // Even an unsuccessful roll with no debit must validate the original pool before revealing a die.
    const stale = other.getByRole("dialog", { name: pool, exact: true });
    await b(stale, peerless).click();
    await stale.getByRole("alert").waitFor();
    assert.equal(await other.locator(".sh-toast").count(), 0);
    await other.close();
    await persisted(page, sheet, 1);
  }

  const check = await picker(page);
  if (sheet.legacy) {
    await roll(check, peerless, 10, /Attributswurf/);
    await persisted(page, sheet, 2);
    return;
  }

  for (const invalid of ["0", "1.5"]) {
    await gap(check).fill(invalid);
    assert(await b(check, peerless).isDisabled());
  }
  // These gaps force the result without controlling the random die.
  await gap(check).fill("20");
  await roll(check, peerless, 10, /behalten/);
  await persisted(page, sheet, 1);
  const success = await picker(page);
  await gap(success).fill("1");
  await roll(success, peerless, 10, /verbraucht/);
  await persisted(page, sheet, 2);
  const unknown = await picker(page);
  assert.equal(await gap(unknown).inputValue(), "");
  await roll(unknown, peerless, 10, /zurückgeben/);
  await persisted(page, sheet, 3);

  await page.reload();
  const empty = await picker(page);
  for (const action of [cutting, peerless, "Inspiration verleihen"]) assert(await b(empty, action).isDisabled());
  await b(empty, "Schließen").click();
  await pip(page, 3, true).click();
  await persisted(page, sheet, 2);
  const corrected = await picker(page);
  assert(await b(corrected, peerless).isEnabled());
  await b(corrected, "Schließen").click();
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("lore-" + width, width);
    if (width === 1440) await gates(page, owner);
    await lore(page, await seed(owner, "legacy-lore", { legacy: true, mixed: width === 390 }), false);
    await lore(page, await seed(owner, "revised-lore", { mixed: width === 1440 }), width === 1440);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Lore Inspiration passed: both editions and widths, class gates, signed rolls, stale rejection, refunds and correction.");
} finally {
  await browser.close();
}
