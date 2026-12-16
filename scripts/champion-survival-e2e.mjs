// Signed-in demo-tavern only. Pass ../shots/champion-survival as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const hero = "Heroic Warrior";
const rally = "Survivor";
const death = "Death Save würfeln";
const events = page => page.evaluate(() => window.championRolls.splice(0));

async function open(page, owner, id, { level = 18, cleric = 0, legacy = false, champion = true,
  hp = 56, exhaustion = 0, inspiration = false, campaignId } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const fighter = { spells: [], ...(champion ? { subclass: "Champion", features: ["Second Wind"] }
    : { subclass: "Other", features: [hero, rally, "Defy Death"] }) };
  // Only seed as admin; all reads use the player's account.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + cleric, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Human", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 16, dex: 12, con: 16, int: 8, wis: 16, cha: 10 },
    maxHp: 112, currentHp: hp, tempHp: hp ? 8 : 0, ac: 14, speed: 30, skillProficiencies: [],
    ...(campaignId && { campaignId }), inspiration, exhaustion, deathSaves: hp ? { success: 0, fail: 0 } : { success: 2, fail: 1 },
    usesUsed: { custom: 2, "Second Wind": 1 }, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    ...(cleric ? {
      className: "Cleric", savingThrows: ["wis", "cha"], spells: ["Bless"], features: ["Spellcasting"],
      ...(legacy && { subclass: "Life Domain" }),
      progression: { order: ["Cleric", "Fighter"], levels: { Cleric: cleric, Fighter: level },
        last: "Fighter", secondary: { Fighter: fighter } },
    } : { ...fighter, className: "Fighter", savingThrows: ["str", "con"] }),
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.championRolls = [];
    onRoll(event => window.championRolls.push(event));
  });
  return { path, owner, initial, id };
}

async function persisted(sheet, hp, inspiration, success = 0, fail = 0) {
  // A local snapshot can precede the acknowledged write.
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const saves = saved.deathSaves.mapValue.fields;
    const actual = [Number(saved.currentHp.integerValue), saved.inspiration.booleanValue,
      Number(saves.success.integerValue), Number(saves.fail.integerValue)];
    const expected = [hp, inspiration, success, fail];
    if (i < 50 && actual.some((value, index) => value !== expected[index])) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id);
    for (const key of ["maxHp", "tempHp", "abilities", "exhaustion", "progression", "features",
      "subclass", "usesUsed", "slotsUsed", "spellCasts", "speed"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    return;
  }
}

async function turn(page, feature) {
  await b(page, feature).click();
  const toast = page.locator(".sh-toast").filter({ hasText: feature });
  await toast.waitFor();
  assert.deepEqual(await events(page), [], feature + " needs no roll");
  await b(toast, "Schließen").click();
  assert(await b(page, feature).isDisabled(), feature);
}

async function gates(page, owner) {
  // A primary Cleric level must not unlock either secondary Fighter feature early.
  for (const [level, hasHero] of [[9, false], [10, true], [17, true]]) {
    const sheet = await open(page, owner, "gate-" + level, { level, cleric: 1 });
    assert.equal(await b(page, hero).count(), Number(hasHero), sheet.id);
    assert.equal(await b(page, rally).count(), 0, sheet.id);
    if (level === 10) {
      await turn(page, hero);
      await persisted(sheet, 56, true);
    }
  }
}

async function survival(page, owner, legacy, cleric) {
  const sheet = await open(page, owner, legacy ? "legacy" : "revised", { legacy, cleric });
  // Exactly half HP, ignoring temporary HP. Neither action runs automatically.
  assert(await b(page, rally).isEnabled());
  assert.equal(await b(page, hero).count(), Number(!legacy));
  await shot(page, sheet.id, b(page, rally));
  if (!legacy) {
    await turn(page, hero);
    await persisted(sheet, 56, true);
    assert(await b(page, rally).isEnabled());
  }
  await turn(page, rally);
  await persisted(sheet, 64, !legacy); // 56 + 5 + CON +3
  await page.reload();
  await page.getByRole("button", { name: /^Hit Points 64 von 112/ }).waitFor();
  assert(await b(page, rally).isDisabled());
  if (!legacy) assert(await b(page, hero).isDisabled());
}

async function deathSave(page, owner, id, options, mode, modifier, reviveAt) {
  const sheet = await open(page, owner, id, { ...options, hp: 0, inspiration: true });
  if (options.champion === false) {
    // Imported labels alone confer neither the turn actions nor Defy Death.
    assert.equal(await b(page, hero).count(), 0);
    assert.equal(await b(page, rally).count(), 0);
  } else {
    assert(await b(page, rally).isDisabled());
  }
  if (id === "defy-death") await shot(page, id, page.locator(".sh-death"));
  await b(page, death).click();
  const total = page.locator(".sh-toast-total");
  await total.waitFor();
  const rolls = await events(page);
  assert.equal(rolls.length, 1, id);
  const [{ kind, characterId, campaignId, result }] = rolls;
  assert.equal(campaignId, options.publicLog ? options.campaignId : null);
  assert.equal(kind, "deathsave");
  assert.equal(characterId, id);
  assert.equal(result.mode, mode, id);
  assert.equal(result.modifier, modifier, id);
  assert.deepEqual(result.rolls.map(d => d.sides), mode === "normal" ? [20] : [20, 20]);
  const faces = result.rolls.map(d => d.value);
  const kept = mode === "adv" ? Math.max(...faces) : Math.min(...faces);
  assert.deepEqual(result.rolls.filter(d => d.kept).map(d => d.value), [kept]);
  assert.equal(result.total, kept + modifier);
  assert.equal(Number(await total.innerText()), result.total);

  // Natural effects use the kept face, not the adjusted total. Third success clears failures.
  const [hp, success, fail] = kept >= reviveAt ? [1, 0, 0] : kept === 1 ? [0, 2, 3]
    : result.total >= 10 ? [0, 3, 0] : [0, 2, 2];
  await persisted(sheet, hp, true, success, fail);
  await page.reload();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
  assert.equal(await page.locator(".sh-death .ok.on").count(), success, id);
  assert.equal(await page.locator(".sh-death .bad.on").count(), fail, id);
  assert.equal(await b(page, death).count(), Number(!hp && success < 3 && fail < 3), id);
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("champion-" + width, width);
    await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
    if (width === 1440) await gates(page, owner);
    await survival(page, owner, false, width === 1440 ? 2 : 0);
    await survival(page, owner, true, width === 390 ? 2 : 0);
    await deathSave(page, owner, "ordinary", { champion: false }, "normal", 0, 20);
    await deathSave(page, owner, "legacy-save", { legacy: true, exhaustion: 3 }, "dis", 0, 20);
    await deathSave(page, owner, "defy-death", { cleric: width === 390 ? 2 : 0, exhaustion: 2 }, "adv", -4, 18);
    if (width === 390) {
      // The character must still save when campaign logging is disabled.
      for (const publicLog of [false, true]) {
        const campaignId = "survival-" + owner.localId + "-" + publicLog;
        await request("campaigns/" + campaignId, { idToken: "owner" }, {
          name: "Survival", ownerId: "demo-dm", members: ["demo-dm", owner.localId], level: 18,
          settings: { ruleset: "5e-2024", deathSavesPrivate: !publicLog },
        });
        await deathSave(page, owner, "campaign-" + publicLog, { campaignId, publicLog }, "adv", 0, 18);
      }
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Champion passed: both editions and widths, multiclass gates, turn actions, death saves, exhaustion and reload.");
} finally {
  await browser.close();
}
