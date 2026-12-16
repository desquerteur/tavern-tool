// Signed-in demo-tavern only. Pass ../shots/wholeness as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const feature = "Wholeness of Body";
const way = "Way of the Open Hand";
const warrior = "Warrior of the Open Hand";
const heal = page => b(page, feature + " heilen");
const row = page => page.locator(".sh-use").filter({ has: heal(page) });
const pip = (page, n, spent) => b(page, feature + " " + n + (spent ? " verbraucht" : " frei"));

async function seed(owner, id, { legacy = false, level = 6, rogue = 0, wis = 14, hp = 10,
  subclass = legacy ? way : warrior } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const pool = legacy ? "Ki Points" : "Focus Points";
  // A copied feature label must not bypass class-level or subclass checks.
  const monk = { features: ["Martial Arts", feature], spells: [], ...(subclass && { subclass }) };
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + rogue, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 10, dex: 16, con: 14, int: 10, wis, cha: 10 },
    maxHp: 52, currentHp: hp, tempHp: 0, ac: 15, speed: 30, skillProficiencies: [],
    usesUsed: { custom: 2, [pool]: 1 },
    ...(rogue ? {
      className: "Rogue", subclass: "Thief", savingThrows: ["dex", "int"], features: ["Sneak Attack"], spells: [],
      progression: {
        order: ["Rogue", "Monk"], levels: { Rogue: rogue, Monk: level }, last: "Monk", secondary: { Monk: monk },
      },
    } : { ...monk, className: "Monk", savingThrows: ["str", "dex"] }),
  });
  const mod = Math.floor((wis - 10) / 2);
  return { path, owner, initial, id, pool, mod, max: legacy ? 1 : Math.max(1, mod) };
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function persisted(page, sheet, hp, spent, points = 1) {
  const expected = { custom: 2, ...(spent !== undefined && { [feature]: spent, [sheet.pool]: points }) };
  // Only fixtures use emulator admin access. Verify writes independently as the signed-in player.
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const uses = Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields).map(([k, v]) => [k, Number(v.integerValue)]));
    if (i < 50 && !isDeepStrictEqual(uses, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(uses, expected, sheet.id);
    assert.equal(Number(saved.currentHp.integerValue), hp, sheet.id);
    for (const key of ["progression", "features", "subclass", "spells", "tempHp", "maxHp"]) {
      assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    }
    break;
  }
  for (let n = 1; n <= sheet.max; n++) await pip(page, n, n <= (spent ?? 0)).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), sheet.max, sheet.id);
}

async function activateHealing(page, sheet, sides) {
  if (sides) await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.healingRolls = [];
    window.stopHealingRolls = onRoll(event => window.healingRolls.push(event));
  });
  await heal(page).click();
  const toast = page.locator(".sh-toast").filter({ hasText: feature });
  const total = Number(await toast.locator(".sh-toast-total").innerText());
  if (sides) {
    const rolls = await page.evaluate(() => {
      window.stopHealingRolls();
      return window.healingRolls;
    });
    assert.deepEqual(rolls.map(event => event.kind), ["hp"]);
    const dice = rolls[0].result.rolls;
    assert.deepEqual(dice.map(d => d.sides), [sides]);
    assert.equal(total, Math.max(1, dice[0].value + sheet.mod), sheet.id);
  } else {
    assert.equal(total, 18, "3 × Monk 6, not total level 11");
  }
  await b(toast, "Schließen").click();
  return total;
}

async function gates(page, owner) {
  for (const [id, options] of [
    ["total-ten", { level: 5, rogue: 5 }],
    ["no-path", { subclass: null }],
    ["wrong-way", { subclass: way }],
    ["wrong-warrior", { legacy: true, subclass: warrior }],
  ]) {
    await open(page, await seed(owner, id, options));
    assert.equal(await heal(page).count(), 0, id);
    assert.equal(await pip(page, 1, false).count(), 0, id);
  }
  for (const hp of [0, 52]) {
    await open(page, await seed(owner, "blocked-" + hp, { hp }));
    await pip(page, 1, false).waitFor();
    assert(await heal(page).isDisabled());
  }
}

async function exercise(page, sheet, sides) {
  await open(page, sheet);
  await pip(page, 1, false).waitFor();
  assert.match(await row(page).innerText(), /Lange Rast/i);
  await shot(page, sheet.id, row(page));
  let hp = 10;
  for (let spent = 1; spent <= sheet.max; spent++) {
    hp += await activateHealing(page, sheet, sides);
    await persisted(page, sheet, hp, spent);
  }
  await page.reload();
  await pip(page, sheet.max, true).waitFor();
  assert(await heal(page).isDisabled());
  // Manual changes only correct the counter, never HP.
  await pip(page, sheet.max, true).click();
  await persisted(page, sheet, hp, sheet.max - 1);
  assert(await heal(page).isEnabled());
  await pip(page, sheet.max, false).click();
  await persisted(page, sheet, hp, sheet.max);

  await b(page, "☾ Kurze Rast").click();
  const dialog = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(dialog, "Rast beenden").click();
  await dialog.waitFor({ state: "hidden" });
  await persisted(page, sheet, hp, sheet.max, 0);
  assert(await heal(page).isDisabled());
  await b(page, "☀ Lange Rast").click();
  await persisted(page, sheet, 52, undefined);
  assert(await heal(page).isDisabled());
}

try {
  const [desktop, owner] = await account("wholeness", 1440);
  await gates(desktop, owner);
  await exercise(desktop, await seed(owner, "legacy-hand", { legacy: true, rogue: 5 }));
  const capped = await seed(owner, "monk-eleven", { level: 11, hp: 51 });
  await open(desktop, capped);
  assert(await activateHealing(desktop, capped, 10) > 1, "Toast shows the roll, not capped HP");
  await persisted(desktop, capped, 52, 1);
  assert(await heal(desktop).isDisabled());
  const low = await seed(owner, "monk-seventeen", { level: 17, wis: 8 });
  await open(desktop, low);
  const amount = await activateHealing(desktop, low, 12);
  await persisted(desktop, low, 10 + amount, 1);
  assert(await heal(desktop).isDisabled());

  const [mobile, other] = await account("wholeness-mobile", 390);
  await exercise(mobile, await seed(other, "revised-hand", { rogue: 5 }), 8);
  assert.deepEqual(errors, []);
  console.log("Wholeness of Body passed: both editions, gates, secondary Monk, healing, corrections, reload and rests.");
} finally {
  await browser.close();
}
