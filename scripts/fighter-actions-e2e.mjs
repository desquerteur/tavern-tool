// Signed-in demo-tavern only. Pass ../shots/fighter-actions as argv[2].
import assert from "node:assert/strict";
import { account, login, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const surge = "Action Surge";
const retry = "Indomitable";
const spend = page => b(page, "Action Surge einsetzen");
const choose = page => b(page, "Indomitable öffnen");
const save = (dialog, ability) => b(dialog, retry + " " + ability);
const row = button => button.page().locator(".sh-use").filter({ has: button });
const events = page => page.evaluate(() => window.fighterRolls.splice(0));

async function seed(owner, id, legacy, level, cleric) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const fighter = { features: ["Second Wind"], spells: [], ...(level >= 3 && { subclass: "Champion" }) };
  // Only seed as admin. Read back through the player's account after each action.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + cleric, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Human", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 16, dex: 12, con: 14, int: 8, wis: 16, cha: 10 },
    maxHp: 112, currentHp: 43, tempHp: 8, ac: 14, speed: 30, skillProficiencies: [],
    exhaustion: legacy ? 3 : 2, deathSaves: { success: 0, fail: 0 },
    usesUsed: { custom: 2, "Second Wind": 1 }, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    ...(cleric ? {
      className: "Cleric", savingThrows: ["wis", "cha"], spells: ["Bless"],
      features: level ? ["Spellcasting"] : [surge, retry], subclass: "Life Domain",
      ...(level && { progression: {
        order: ["Cleric", "Fighter"], levels: { Cleric: cleric, Fighter: level }, last: "Fighter",
        secondary: { Fighter: fighter },
      } }),
    } : { ...fighter, className: "Fighter", savingThrows: ["str", "con"] }),
  });
  return { path, owner, initial, id, legacy };
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.fighterRolls = [];
    onRoll(event => window.fighterRolls.push(event));
  });
}

async function gates(page, owner, legacy) {
  // Neither imported labels nor high total level should unlock a Fighter feature.
  for (const [level, hasSurge, hasRetry] of [[0, false, false], [1, false, false], [2, true, false],
    [8, true, false], [9, true, true]]) {
    const sheet = await seed(owner, "gate-" + level, legacy, level, 10);
    await open(page, sheet);
    assert.equal(await spend(page).count(), Number(hasSurge), sheet.id);
    assert.equal(await choose(page).count(), Number(hasRetry), sheet.id);
    if (hasSurge) assert.equal(await row(spend(page)).locator(".sh-box").count(), 1);
    if (hasRetry) assert.equal(await row(choose(page)).locator(".sh-box").count(), 1);
  }
}

async function persisted(page, sheet, surges, retries) {
  const saved = await request(sheet.path, sheet.owner);
  assert.deepEqual(saved.usesUsed.mapValue.fields, {
    ...sheet.initial.usesUsed.mapValue.fields,
    [surge]: { integerValue: String(surges) },
    ...(retries && { [retry]: { integerValue: String(retries) } }),
  }, sheet.id);
  for (const key of ["currentHp", "maxHp", "tempHp", "deathSaves", "slotsUsed", "spellCasts",
    "exhaustion", "progression", "abilities", "savingThrows"]) {
    assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
  }
  await b(page, surge + " " + surges + " verbraucht").waitFor();
  if (retries) await b(page, retry + " " + retries + " verbraucht").waitFor();
}

async function picker(page) {
  await choose(page).click();
  const dialog = page.getByRole("dialog", { name: retry, exact: true });
  await dialog.waitFor();
  return dialog;
}

async function reroll(page, sheet, dialog, ability, bonus) {
  await save(dialog, ability).click();
  await dialog.waitFor({ state: "hidden" });
  const toast = page.locator(".sh-toast").filter({ hasText: retry });
  await toast.waitFor();
  const rolls = await events(page);
  assert.equal(rolls.length, 1, sheet.id);
  const [{ kind, characterId, result }] = rolls;
  assert.equal(kind, "save");
  assert.equal(characterId, sheet.id);
  assert.equal(result.modifier, bonus, ability);
  assert.equal(result.mode, sheet.legacy ? "dis" : "normal");
  assert.deepEqual(result.rolls.map(d => d.sides), sheet.legacy ? [20, 20] : [20]);
  const kept = Math.min(...result.rolls.map(d => d.value));
  assert.deepEqual(result.rolls.filter(d => d.kept).map(d => d.value), [kept]);
  assert.equal(result.total, kept + bonus);
  assert.equal(Number(await toast.locator(".sh-toast-total").innerText()), result.total);
  await b(toast, "Schließen").click();
}

async function exercise(page, sheet, bonuses, abilities, surgeLimit, compete) {
  await open(page, sheet);
  const action = row(spend(page));
  const note = await action.innerText();
  assert.match(note, /einmal pro Zug/i);
  assert.equal(note.includes("keine Magic-Aktion"), !sheet.legacy, note);
  assert.equal(await action.locator(".sh-box").count(), surgeLimit);
  assert.equal(await row(choose(page)).locator(".sh-box").count(), abilities.length);
  await shot(page, sheet.id + "-surge", action);
  for (let n = 1; n <= surgeLimit; n++) {
    await spend(page).click();
    const toast = page.locator(".sh-toast").filter({ hasText: surge });
    await toast.waitFor();
    assert.deepEqual(await events(page), [], "Action Surge grants an action, not a roll");
    await b(toast, "Schließen").click();
    await persisted(page, sheet, n, 0);
  }
  assert(await spend(page).isDisabled());

  const other = compete ? await login(sheet.owner.email, 1440) : undefined;
  let stale;
  if (other) {
    await open(other, sheet);
    stale = await picker(other);
    await page.bringToFront();
  }
  for (const [index, ability] of abilities.entries()) {
    const dialog = await picker(page);
    if (!index) {
      for (const [key, bonus] of Object.entries(bonuses)) {
        const text = await save(dialog, key).innerText();
        assert.equal(text.replace("−", "-").match(/[+-]\d+/)?.[0], bonus >= 0 ? "+" + bonus : String(bonus), text);
      }
      await shot(page, sheet.id + "-saves", dialog);
    }
    await reroll(page, sheet, dialog, ability, bonuses[ability]);
    await persisted(page, sheet, surgeLimit, index + 1);
    if (!index && other) {
      // One use is still available, but a second client cannot spend from its stale snapshot.
      await other.bringToFront();
      await save(stale, "CON").click();
      await stale.getByRole("alert").waitFor();
      assert.deepEqual(await events(other), [], "no roll on a rejected claim");
      assert.equal(await other.locator(".sh-toast").count(), 0);
      await other.close();
      await persisted(page, sheet, surgeLimit, 1);
    }
  }
  assert(await choose(page).isDisabled());
  await page.reload();
  assert(await spend(page).isDisabled());
  assert(await choose(page).isDisabled());
  await persisted(page, sheet, surgeLimit, abilities.length);
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("fighter-actions-" + width, width);
    await gates(page, owner, width === 390);
    if (width === 1440) {
      // Cleric 4 / Fighter 13: total proficiency +6 on WIS/CHA; revised adds only 13, minus 4 exhaustion.
      await exercise(page, await seed(owner, "legacy-multi", true, 13, 4),
        { STR: 3, DEX: 1, CON: 2, INT: -1, WIS: 9, CHA: 6 }, ["WIS", "INT"], 1, false);
      await exercise(page, await seed(owner, "revised-multi", false, 13, 4),
        { STR: 12, DEX: 10, CON: 11, INT: 8, WIS: 18, CHA: 15 }, ["WIS", "STR"], 1, true);
    } else {
      // Single Fighter 17: STR/CON proficiency, two surges and three rerolls.
      await exercise(page, await seed(owner, "legacy-single", true, 17, 0),
        { STR: 9, DEX: 1, CON: 8, INT: -1, WIS: 3, CHA: 0 }, ["STR", "DEX", "CHA"], 2, false);
      await exercise(page, await seed(owner, "revised-single", false, 17, 0),
        { STR: 22, DEX: 14, CON: 21, INT: 12, WIS: 16, CHA: 13 }, ["CON", "INT", "CHA"], 2, false);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Fighter actions passed: both editions and widths, class gates, save modifiers, exhaustion, limits, reload and stale rejection.");
} finally {
  await browser.close();
}
