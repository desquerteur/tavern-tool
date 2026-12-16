// Signed-in demo-tavern only. Pass ../shots/second-wind as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const wind = "Second Wind";
const mind = "Tactical Mind";
const heal = page => b(page, "Second Wind heilen");
const check = page => b(page, mind);
const roll = dialog => b(dialog, "Tactical Mind würfeln");
const gap = dialog => dialog.getByRole("spinbutton", { name: "Fehlende Punkte", exact: true });
const pip = (page, n, spent) => b(page, wind + " " + n + (spent ? " verbraucht" : " frei"));
const row = page => page.locator(".sh-use").filter({ has: heal(page) });

async function seed(owner, id, { level = 5, cleric = 0, legacy = false, hp = 0 } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const fighter = { features: [wind], spells: [], ...(level >= 3 && { subclass: "Champion" }) };
  // Only seed as admin. Both browser sessions and all persisted assertions use the player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + cleric, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Human", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 16, cha: 10 },
    maxHp: 52, currentHp: hp, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    deathSaves: hp ? { success: 0, fail: 0 } : { success: 1, fail: 2 },
    usesUsed: { custom: 2 }, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    ...(cleric ? {
      className: "Cleric", savingThrows: ["wis", "cha"], spells: ["Bless"],
      features: level ? ["Spellcasting"] : [wind, mind, "Tactical Shift"],
      ...((legacy || cleric >= 3) && { subclass: "Life Domain" }),
      ...(level && { progression: {
        order: ["Cleric", "Fighter"], levels: { Cleric: cleric, Fighter: level }, last: "Fighter",
        secondary: { Fighter: fighter },
      } }),
    } : { ...fighter, className: "Fighter", savingThrows: ["str", "con"] }),
  });
  return { path, owner, initial, id, legacy };
}

async function persisted(page, sheet, spent, hp) {
  // Manual corrections can appear locally before the write reaches the server.
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const uses = saved.usesUsed.mapValue.fields;
    if (i < 50 && Number(uses[wind]?.integerValue ?? 0) !== spent) {
      await delay(100);
      continue;
    }
    assert.deepEqual(uses, { custom: { integerValue: "2" }, [wind]: { integerValue: String(spent) } }, sheet.id);
    assert.equal(Number(saved.currentHp.integerValue), hp, sheet.id);
    assert.deepEqual(saved.deathSaves.mapValue.fields, { success: { integerValue: "0" }, fail: { integerValue: "0" } });
    for (const key of ["progression", "features", "subclass", "spells", "slotsUsed", "spellCasts", "speed", "tempHp"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    for (let n = 1; n <= (sheet.legacy ? 1 : 3); n++) await pip(page, n, n <= spent).waitFor();
    return;
  }
}

async function open(page, sheet) {
  // Test resource and result delivery independently of GPU animation in background tabs.
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function picker(page) {
  await check(page).click();
  const dialog = page.getByRole("dialog", { name: mind, exact: true });
  await dialog.waitFor();
  assert.equal(await gap(dialog).inputValue(), "");
  return dialog;
}

async function result(page, label, shift, detail) {
  const toast = page.locator(".sh-toast").filter({ hasText: label });
  await toast.waitFor();
  const text = await toast.innerText();
  assert.equal(text.includes("Tactical Shift"), shift, text);
  if (shift) assert.match(text, /15 ft.*ohne Gelegenheitsangriffe/);
  if (detail) assert.match(text, detail);
  const total = Number(await toast.locator(".sh-toast-total").innerText());
  await b(toast, "Schließen").click();
  return total;
}

async function gates(page, owner) {
  // Imported labels alone confer no Fighter actions.
  await open(page, await seed(owner, "cleric-only", { level: 0, cleric: 5 }));
  assert.equal(await heal(page).count(), 0);
  assert.equal(await check(page).count(), 0);
  for (const [level, hasMind] of [[1, false], [2, true], [4, true]]) {
    const sheet = await seed(owner, "fighter-" + level, { level, cleric: 1, hp: 51 });
    await open(page, sheet);
    assert(await heal(page).isEnabled());
    assert.equal(await check(page).count(), Number(hasMind), sheet.id);
    assert.doesNotMatch(await row(page).innerText(), /Tactical Shift/);
    if (level === 4) {
      // Total level 5 does not unlock Shift, and the heal cannot exceed the last missing HP.
      await heal(page).click();
      await result(page, wind, false);
      await persisted(page, sheet, 1, 52);
    }
  }
}

async function exercise(page, sheet, compete) {
  await open(page, sheet);
  const actions = await row(page).innerText();
  assert.equal(actions.includes("Tactical Shift"), !sheet.legacy, sheet.id);
  assert.equal(await check(page).count(), Number(!sheet.legacy));
  assert.equal(await row(page).locator(".sh-box").count(), sheet.legacy ? 1 : 3);
  assert.match(await heal(page).innerText(), /1d10\s*\+\s*5\b/);
  await shot(page, sheet.id, row(page));

  const other = compete ? await login(sheet.owner.email, 1440) : undefined;
  if (other) {
    await open(other, sheet);
    await gap(await picker(other)).fill("11");
    await page.bringToFront();
  }
  await heal(page).click();
  const hp = await result(page, wind, !sheet.legacy);
  // Cleric 10 / Fighter 5 gives disjoint ranges for class level (6–15) vs total level (16–25).
  assert(Number.isInteger(hp) && hp >= 6 && hp <= 15, sheet.id + ": " + hp);
  await persisted(page, sheet, 1, hp);
  if (sheet.legacy) {
    await page.reload();
    assert(await heal(page).isDisabled());
    return;
  }

  if (other) {
    // Even a guaranteed miss must validate its original pool before revealing a die.
    await other.bringToFront();
    const stale = other.getByRole("dialog", { name: mind, exact: true });
    await roll(stale).click();
    await stale.getByRole("alert").waitFor();
    assert.equal(await other.locator(".sh-toast").count(), 0);
    await other.close();
    await persisted(page, sheet, 1, hp);
  }

  for (const [missing, detail, spent] of [["11", /behalten/, 1], ["1", /verbraucht/, 2], ["", /zurückgeben/, 3]]) {
    const dialog = await picker(page);
    if (missing === "11") {
      for (const invalid of ["0", "1.5"]) {
        await gap(dialog).fill(invalid);
        assert(await roll(dialog).isDisabled());
      }
    }
    await gap(dialog).fill(missing);
    if (missing === "11") await shot(page, "tactical-mind", dialog);
    await roll(dialog).click();
    await dialog.waitFor({ state: "hidden" });
    const face = await result(page, mind, false, detail);
    assert(Number.isInteger(face) && face >= 1 && face <= 10, mind + ": " + face);
    await persisted(page, sheet, spent, hp);
  }

  await page.reload();
  assert(await heal(page).isDisabled());
  assert(await check(page).isDisabled());
  await pip(page, 3, true).click();
  await persisted(page, sheet, 2, hp);
  assert(await heal(page).isEnabled());
  assert(await check(page).isEnabled());
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("wind-" + width, width);
    if (width === 1440) await gates(page, owner);
    await exercise(page, await seed(owner, "legacy-wind", { legacy: true, cleric: width === 390 ? 10 : 0 }), false);
    await exercise(page, await seed(owner, "revised-wind", { cleric: width === 1440 ? 10 : 0 }), width === 1440);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Second Wind passed: both editions and widths, class gates, healing, Tactical Shift, Tactical Mind, stale rejection and correction.");
} finally {
  await browser.close();
}
