// Signed-in Fighter advancement on demo-tavern only. Pass a screenshot directory as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const defense = "Defense (Fighting Style)";
const archery = "Archery (Fighting Style)";
const mastery = ["longbow", "longsword", "greatsword"];
const exchange = d => d.getByLabel("Fighting Style ersetzen", { exact: true });
const additional = d => d.getByLabel("Champion Fighting Style", { exact: true });

async function open(p) {
  await b(p, "Level Up").click();
  await p.locator(".lu-row").filter({ has: p.getByText("Fighter", { exact: true }) }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(d, "Weiter").click(); // Fixed HP
  return d;
}

async function save(p, d, expected) {
  await b(d, "Weiter").click();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  const rows = p.locator(".sh-list li").filter({ hasText: /Fighting Style\)/ });
  await rows.first().waitFor();
  assert.deepEqual((await rows.allTextContents()).sort(), [...expected].sort(), "styles on reloaded sheet");
}

async function champion(p, legacy) {
  const d = await open(p);
  const next = b(d, "Weiter");
  const extra = additional(d);
  const swap = exchange(d);
  await extra.waitFor();
  assert.equal(await extra.inputValue(), "");
  assert(await next.isDisabled(), "Champion must choose another style");
  const available = name => extra.evaluate((el, value) => [...el.options].some(o => !o.disabled && o.value === value), name);
  assert.equal(await available("Defense"), false, "cannot double the original style");
  if (legacy) {
    assert.equal(await swap.count(), 0, "2014 does not allow an exchange");
    await extra.selectOption("Archery");
  } else {
    assert.equal(await swap.inputValue(), "", "keep the first style by default");
    await extra.selectOption("Archery");
    assert(await next.isEnabled(), "the original style can be kept");
    await swap.selectOption("Archery");
    assert.equal(await extra.inputValue(), "", "clear a now-conflicting Champion pick");
    assert(await next.isDisabled(), "exchange does not grant the extra style");
    assert.equal(await available("Archery"), false, "cannot double the replacement");
    assert.equal(await available("Defense"), true, "released style becomes available");
    await extra.selectOption("Defense");
  }
  assert(await next.isEnabled());
  await shot(p, legacy ? "legacy-champion" : "revised-champion", d.getByRole("region", { name: "Kampfstile" }));
  const expected = legacy ? [defense, "Archery (Champion Fighting Style)"] : [archery, "Defense (Champion Fighting Style)"];
  await save(p, d, expected);
  return expected;
}

async function secondaryFighter(p) {
  const entry = await open(p);
  assert.equal(await exchange(entry).count(), 0, "no swap on Fighter entry");
  const weapons = entry.getByTestId("weapon-mastery");
  for (const name of ["Longbow", "Longsword", "Greatsword"]) {
    await weapons.getByRole("button", { name: new RegExp("^" + name + " ") }).click();
  }
  assert(await b(entry, "Weiter").isDisabled(), "secondary Fighter also requires a first style");
  await entry.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  await save(p, entry, [defense]);

  const d = await open(p);
  assert.equal(await additional(d).count(), 0);
  assert.equal(await exchange(d).inputValue(), "");
  assert(await b(d, "Weiter").isEnabled(), "the exchange is optional");
  await exchange(d).selectOption("Archery");
  await save(p, d, [archery]);
  return [archery];
}

async function run(id, width, { legacy = false, secondary = false } = {}) {
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const level = secondary ? 1 : legacy ? 9 : 6;
  try {
    await request(path, user, {
      ownerId: user.localId, name: "Rin", level, ruleset: legacy ? "5e-2014" : "5e-2024",
      species: "Human", background: "Soldier", spells: [], equipment: [], skillProficiencies: [],
      abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
      maxHp: level * 8 + 2, currentHp: level * 8, tempHp: 0, ac: 12, speed: 30, notes: "",
      ...(secondary ? { className: "Monk", savingThrows: ["str", "dex"], features: ["Alert (Feat)"] }
        : { className: "Fighter", savingThrows: ["str", "con"], subclass: "Champion", features: [defense],
          ...(!legacy && { weaponMasteries: [...mastery, "rapier"] }) }),
    });
    await p.goto(base + "/sheet/" + id + "?tab=features");
    const expected = secondary ? await secondaryFighter(p) : await champion(p, legacy);
    const saved = await request(path, user);
    assert.equal(Number(saved.level.integerValue), level + (secondary ? 2 : 1));
    let fighter = saved;
    if (secondary) {
      const progression = saved.progression.mapValue.fields;
      assert.equal(Number(progression.levels.mapValue.fields.Fighter.integerValue), 2);
      assert.deepEqual(strings(saved.features), ["Alert (Feat)"], "no changes to starter features");
      fighter = progression.secondary.mapValue.fields.Fighter.mapValue.fields;
      assert.deepEqual(strings(fighter.weaponMasteries), mastery);
    }
    assert.deepEqual(strings(fighter.features).sort(), [...expected].sort(), "exact saved Fighter choices");
    assert.deepEqual(errors, []);
    console.log("PASS", id, expected);
  } catch (error) {
    await p.screenshot({ path: out + "/" + id + "-failed.png" });
    console.error(id, errors, (await p.locator("body").innerText()).slice(-1200));
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await run("champion-2024", 390);
  await run("champion-2014", 1440, { legacy: true });
  await run("secondary-fighter", 1440, { secondary: true });
} finally {
  await browser.close();
}
