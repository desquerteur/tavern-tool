import assert from "node:assert/strict";
import test from "node:test";
import { loadRules } from "../src/rules/index.ts";
import { sheetClasses, mixedDiceRest, rechargeLong, rechargeShort } from "../src/rules/sheetProgression.ts";
import { checkClassStep } from "../src/lib/advancement.ts";
import { nextProgression } from "../src/rules/multiclass.ts";
import { characterArmorClass } from "../src/rules/items.ts";
import { landRecoveryBudget, landRecoveryOptions } from "../src/rules/druidLand.ts";
import type { Character } from "../src/lib/types.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");
const hero = {
  className: "Fighter", level: 2, abilities: { str: 14, dex: 14, con: 14, int: 14, wis: 18, cha: 14 },
  ruleset: old.id, species: "Human", features: [], spells: [],
} as Character;
const policy = { multiclass: true };
const enter = (c: Character, name: string) => ({ ...c, level: c.level + 1,
  progression: nextProgression(c, name, policy, { features: [], spells: [] }) });

test("starter class does not gain a subclass or extra attack from other classes", () => {
  const monk = enter(hero, "Monk");
  const mixed = enter(monk, "Wizard");
  const { primary, secondary, title, slots, paths } = sheetClasses(mixed, old);
  assert.equal(primary.level, 2);
  assert.equal(secondary[1].level, 1);
  assert.equal(title, "Fighter 2 / Monk 1 / Wizard 1");
  assert.deepEqual(slots, old.spellSlots("Wizard", 1));
  assert.equal(characterArmorClass(old, { ...mixed, tracks: paths }, [], []).total, 16);
  const both = [{ className: "Barbarian", level: 1 }, { className: "Monk", level: 1 }];
  assert.equal(characterArmorClass(old, { ...hero, tracks: both }, [], []).total, 14);
  assert.equal(characterArmorClass(revised, { ...hero, tracks: both }, [], []).total, 16);
});

test("revalidate class progression when campaign policy or an unrelated track changes", () => {
  const c = enter(hero, "Monk");
  const p = nextProgression(c, "Wizard", policy, { features: [], spells: [] });
  const patch = { level: c.level + 1, progression: p };
  checkClassStep(c, patch, policy);
  assert.throws(() => checkClassStep(c, patch, { multiclass: false }));
  assert.throws(() => checkClassStep(c, { level: 4 }, policy));
  assert.throws(() => checkClassStep(c, patch, { ...policy, allowedClasses: ["Fighter", "Monk"] }));
  const altered = { ...p, secondary: { ...p.secondary, Monk: { features: ["extra"], spells: [] } } };
  assert.throws(() => checkClassStep(c, { ...patch, progression: altered }, policy));
});

test("mixed dice credit survives the next rest, daily and custom counters persist", () => {
  const c = { ...enter(hero, "Wizard"), hitDiceSpent: { 10: 2, 6: 1 },
    usesUsed: { "Arcane Recovery": 1, "Second Wind": 1, custom: 2 } };
  const first = mixedDiceRest(c, old, "half");
  assert.equal(first.pendingHitDiceRecovery, 1);
  const second = mixedDiceRest({ ...c, ...first }, old, "half");
  assert.equal(second.pendingHitDiceRecovery, 2);
  const { dice } = sheetClasses({ ...c, ...second }, old);
  assert.deepEqual(dice!.recover({ 10: 1, 6: 1 }), { 10: 1, 6: 0 });
  assert.equal(mixedDiceRest({ ...c, ...second }, old, "half").hitDiceUsed, 0);
  assert.deepEqual(rechargeShort(c), { "Second Wind": 0 });
  assert.deepEqual(rechargeLong(c), { "Arcane Recovery": 1, custom: 2 });
});

test("Natural Recovery uses actual druid level and never restores pact slots", () => {
  const c = { ...enter({ ...hero, className: "Druid", subclass: "Circle of the Land" }, "Warlock"),
    slotsUsed: { "1": 1, pact: 1 } };
  assert.equal(landRecoveryBudget(c), 1);
  assert.deepEqual(landRecoveryOptions(c).map(r => r.key), ["1"]);
});
