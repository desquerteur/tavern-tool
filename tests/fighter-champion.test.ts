import test from "node:test";
import assert from "node:assert/strict";
import { championRolls, criticalDamageExpression, d20Mode, rollD20 } from "../src/rules/fighterChampion.ts";

const fighter = (level: number, subclass = "Champion", className = "Fighter") => ({ level, subclass, className });

test("both Champions expand weapon/unarmed but not spell critical thresholds from Fighter 3 and 15", () => {
  for (const edition of ["5e-2014", "5e-2024"] as const) {
    for (const [level, threshold] of [[2, 20], [3, 19], [14, 19], [15, 18], [20, 18]]) {
      const rules = championRolls(edition, fighter(level));
      assert.equal(rules.criticalThreshold("weapon"), threshold);
      assert.equal(rules.criticalThreshold("unarmed"), threshold);
      assert.equal(rules.criticalThreshold("spell"), 20);
    }
    assert.equal(championRolls(edition, fighter(15, "Other")).criticalThreshold("weapon"), 20);
    assert.equal(championRolls(edition, fighter(15, "Champion", "Rogue")).criticalThreshold("weapon"), 20);
  }
});

test("2014 Remarkable Athlete rounds up and excludes applicable proficiency", () => {
  assert.equal(championRolls("5e-2014", fighter(6)).checkBonus("dex", 3), 0);
  const legacy = championRolls("5e-2014", fighter(7));
  for (const a of ["str", "dex", "con"] as const) {
    assert.equal(legacy.checkBonus(a, 3), 2);
    assert.equal(legacy.checkBonus(a, 3, true), 0);
    assert.equal(legacy.checkBonus(a, 5), 3);
  }
  for (const a of ["int", "wis", "cha"] as const) assert.equal(legacy.checkBonus(a, 3), 0);
  assert.equal(legacy.initiativeAdvantage, false);
  assert.equal(legacy.athleticsAdvantage, false);
});

test("2024 Remarkable Athlete gives advantage, no pseudo-proficiency, and cancels disadvantage", t => {
  const below = championRolls("5e-2024", fighter(2));
  assert.equal(below.initiativeAdvantage, false);
  assert.equal(below.athleticsAdvantage, false);
  const revised = championRolls("5e-2024", fighter(7));
  assert.equal(revised.checkBonus("dex", 3), 0);
  assert.equal(d20Mode(revised.initiativeAdvantage, false), "adv");
  assert.equal(d20Mode(revised.athleticsAdvantage, true), "normal");
  assert.equal(d20Mode(false, true), "dis");
  assert.equal(d20Mode(false, false), "normal");
  const rng = t.mock.method(Math, "random", () => 0.6);
  assert.equal(rollD20(2, d20Mode(true, true)).rolls.length, 1);
  assert.equal(rng.mock.callCount(), 1);
});

test("expanded critical follows the kept natural face, not the adjusted total", t => {
  let faces = [18, 19, 20, 17, 20, 20, 17, 19];
  t.mock.method(Math, "random", () => (faces.shift()! - 0.5) / 20);
  const kept = rollD20(-5, "adv", 19);
  assert.deepEqual(kept.rolls.map(d => [d.value, d.kept]), [[18, false], [19, true]]);
  assert.equal(kept.total, 14);
  assert.equal(kept.criticalHit, true);
  assert.equal(kept.nat20, false);
  const discarded = rollD20(5, "dis", 18);
  assert.equal(discarded.total, 22);
  assert.equal(discarded.criticalHit, undefined);
  assert.equal(discarded.nat20, false);
  const natural = rollD20(0, "normal", 19);
  assert.equal(natural.criticalHit, true);
  assert.equal(natural.nat20, true);
  const check = rollD20(0, "normal");
  assert.equal(check.nat20, true);
  assert.equal(check.criticalHit, undefined);
  assert.equal(rollD20(3, "normal", 18).criticalHit, undefined);
  assert.equal(rollD20(3, "normal", 20).criticalHit, undefined);
  assert.deepEqual(faces, []);
});

test("optional critical damage adds only dice and never doubles static modifiers", () => {
  assert.equal(criticalDamageExpression("d8+3"), "2d8+3");
  assert.equal(criticalDamageExpression("2d6+3+1d4-2"), "4d6+3+2d4-2");
  assert.equal(criticalDamageExpression("1d10-3"), "2d10-3");
  assert.equal(criticalDamageExpression("4"), undefined);
  assert.equal(criticalDamageExpression("4d6kh3"), undefined);
});
