import test from "node:test";
import assert from "node:assert/strict";
import { afterHpChange, conditionEffects, conditionsAuto, impliedConditions } from "../src/lib/conditionPlay.ts";
import { setAll, setArea } from "../src/lib/automation.ts";
import type { Combatant } from "../src/lib/types.ts";

const hero = (over: Partial<Combatant> = {}): Combatant =>
  ({ id: "h", name: "Hero", initiative: 12, hp: 5, maxHp: 20, isPlayer: true, conditions: [], ...over });

test("solo defaults on; a campaign follows only its own conditions switch", () => {
  assert.equal(conditionsAuto(undefined, undefined), true);
  assert.equal(conditionsAuto(undefined, setAll(false)), true);
  assert.equal(conditionsAuto("a", undefined), true);
  assert.equal(conditionsAuto("a", setAll(true)), true);
  assert.equal(conditionsAuto("a", setAll(false)), false);
  assert.equal(conditionsAuto("a", setArea(setAll(true), "conditions", false)), false);
  assert.equal(conditionsAuto("a", setArea(setAll(false), "conditions", true)), true);
});

test("a player dropping to 0 HP falls Unconscious and Prone once", () => {
  const r = afterHpChange(hero({ conditions: ["Poisoned"] }), 0, "5e-2024");
  assert.equal(r.combatant.hp, 0);
  assert.deepEqual(r.combatant.conditions, ["Poisoned", "Unconscious", "Prone"]);
  assert.deepEqual(r.added, ["Unconscious", "Prone"]);
  const again = afterHpChange(r.combatant, 0, "5e-2024");
  assert.deepEqual(again.added, []);
  assert.deepEqual(again.combatant.conditions, ["Poisoned", "Unconscious", "Prone"]);
});

test("healing from 0 HP ends Unconscious but the creature stays Prone", () => {
  const down = hero({ hp: 0, conditions: ["Unconscious", "Prone"] });
  const r = afterHpChange(down, 3, "5e-2014");
  assert.equal(r.combatant.hp, 3);
  assert.deepEqual(r.combatant.conditions, ["Prone"]);
  assert.deepEqual(r.removed, ["Unconscious"]);
  assert.deepEqual(r.added, []);
});

test("healing above 0 leaves a separately imposed Unconscious alone", () => {
  const asleep = hero({ hp: 4, conditions: ["Unconscious"] });
  assert.deepEqual(afterHpChange(asleep, 9, "5e-2024").combatant.conditions, ["Unconscious"]);
});

test("with condition automation off only HP changes", () => {
  const r = afterHpChange(hero(), 0, "5e-2024", false);
  assert.equal(r.combatant.hp, 0);
  assert.deepEqual(r.combatant.conditions, []);
  assert.deepEqual(r.added, []);
  const down = hero({ hp: 0, conditions: ["Unconscious"] });
  assert.deepEqual(afterHpChange(down, 5, "5e-2024", false).combatant.conditions, ["Unconscious"]);
});

test("monsters at 0 HP get no conditions; the DM decides", () => {
  const ogre = hero({ isPlayer: false, name: "Ogre" });
  const r = afterHpChange(ogre, 0, "5e-2024");
  assert.equal(r.combatant.hp, 0);
  assert.deepEqual(r.combatant.conditions, []);
  assert.deepEqual(r.added, []);
});

test("Paralyzed, Petrified, Stunned and Unconscious imply Incapacitated; 2024 Unconscious also Prone", () => {
  for (const c of ["Paralyzed", "Petrified", "Stunned", "Unconscious"]) {
    assert.ok(impliedConditions([c], "5e-2014").includes("Incapacitated"), c);
  }
  assert.deepEqual(impliedConditions(["Unconscious"], "5e-2014"), ["Incapacitated"]);
  assert.deepEqual(impliedConditions(["Unconscious"], "5e-2024"), ["Incapacitated", "Prone"]);
  assert.deepEqual(impliedConditions(["Unconscious", "Prone", "Incapacitated"], "5e-2024"), []);
  assert.deepEqual(impliedConditions(["Poisoned"], "5e-2024"), []);
});

test("effects summarise the SRD rules per ruleset", () => {
  assert.deepEqual(conditionEffects([], "5e-2024"), []);
  const stunned14 = conditionEffects(["Stunned"], "5e-2014");
  const stunned24 = conditionEffects(["Stunned"], "5e-2024");
  assert.ok(stunned14.includes("speed0"));
  assert.ok(!stunned24.includes("speed0"));
  for (const r of [stunned14, stunned24]) {
    for (const k of ["incapacitated", "failStrDex", "attackedAdv"] as const) assert.ok(r.includes(k), k);
  }
  assert.ok(conditionEffects(["Grappled"], "5e-2024").includes("attacksDis"));
  assert.ok(!conditionEffects(["Grappled"], "5e-2014").includes("attacksDis"));
  assert.ok(conditionEffects(["Unconscious"], "5e-2014").includes("autoCrit"));
  assert.ok(conditionEffects(["Prone"], "5e-2024").includes("proneDefense"));
  assert.ok(conditionEffects(["Petrified"], "5e-2024").includes("resistAll"));
  // Custom conditions carry no automatic effect.
  assert.deepEqual(conditionEffects(["Hexed"], "5e-2024"), []);
});
