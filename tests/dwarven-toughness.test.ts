import test from "node:test";
import assert from "node:assert/strict";
import { hpDieValue, hpGain } from "../src/lib/levelup.ts";
import type { Character } from "../src/lib/types.ts";
import { loadRules } from "../src/rules/index.ts";
import { classStep } from "../src/rules/classStep.ts";
import { rebuildHp } from "../src/rules/rebuildHp.ts";

const abilities = { str: 13, dex: 13, con: 12, int: 13, wis: 13, cha: 13 };
const fighter: Character = {
  ownerId: "a", name: "Scout", background: "", species: "Human", className: "Fighter", level: 3,
  abilities, maxHp: 29, currentHp: 24, tempHp: 0, ac: 10, speed: 30, skillProficiencies: [],
  savingThrows: [], spells: [], equipment: [], features: [], notes: "",
};

for (const [id, species, other, draconic] of [
  ["5e-2014", "Hill Dwarf", "Dwarf", "Draconic Bloodline"],
  ["5e-2024", "Dwarf", "Hill Dwarf", "Draconic Sorcery"],
] as const) {
  const rules = await loadRules(id);
  const draft = { className: "Fighter", level: 3, con: 12, species };
  const existing = { ...fighter, ruleset: id };

  test(id + ": creation adds one per level outside the hit die floor, in every HP mode", () => {
    for (const [method, total] of [["average", 28], ["max", 36], ["roll", 26]] as const) {
      const build = { ...draft, method, rolls: [1, 9] };
      assert.equal(rebuildHp(rules, build).maxHp, total);
      assert.equal(rebuildHp(rules, { ...build, species: other }).maxHp, total - 3);
      assert.equal(rebuildHp(rules, { ...draft, method, level: 1 }).maxHp, 12);
    }
    const wizard = { ...draft, className: "Wizard", con: 5, method: "roll" as const, rolls: [1, 2] };
    assert.deepEqual(rebuildHp(rules, wizard, existing), { maxHp: 8, keepRolledHp: false });
    assert.equal(rebuildHp(rules, { ...draft, level: 4, method: "average" }, existing).maxHp, 36);
  });

  test(id + ": a level adds toughness once; a subclass-only selection does not", () => {
    const c = { ...existing, species };
    const step = { c, ruleset: id, newLevel: 4, newAbilities: { ...abilities, con: 14 } };
    for (const [method, gain] of [["average", 12], ["max", 16], ["roll", 7]] as const) {
      const dieValue = hpDieValue(10, method, 1);
      assert.equal(hpGain({ ...step, dieValue }), gain);
      assert.equal(hpGain({ ...step, dieValue, c: { ...c, species: other } }), gain - 1);
    }
    const low = { ...abilities, con: 5 };
    assert.equal(hpGain({ ...step, dieValue: 1, c: { ...c, abilities: low }, newAbilities: low }), 2);
    assert.equal(hpGain({ ...step, c: { ...c, className: "Sorcerer" }, newLevel: 3, dieValue: 0,
      newAbilities: abilities, subclass: draconic }), 3);
  });

  test(id + ": entering a second class and returning to the first use total character level", () => {
    const policy = { multiclass: true };
    const wizard = classStep(rules, [{ className: "Fighter", level: 3 }], "Wizard", abilities, policy);
    assert.equal(wizard.hpGain(species, 12), 6);
    assert.equal(wizard.hpGain(other, 12), 5);
    assert.equal(wizard.hpGain(species, 12, undefined, 1), 3);
    const fourth = classStep(rules, wizard.next, "Fighter", abilities, policy);
    assert.equal(fourth.hpGain(species, 14), 13); // 6 + 2 CON + 4 previous levels + 1 toughness
  });

  test(id + ": same-level species edits keep rolls and DM adjustments, but not the old toughness", () => {
    for (const method of ["average", "roll", "max"] as const) {
      const edit = { ...draft, method };
      const dwarf = { ...existing, species, maxHp: 32 };
      assert.equal(rebuildHp(rules, edit, existing).maxHp, 32);
      assert.equal(rebuildHp(rules, edit, dwarf).maxHp, 32);
      assert.equal(rebuildHp(rules, { ...edit, species: other }, dwarf).maxHp, 29);
      assert.equal(rebuildHp(rules, { ...edit, species: "Human" }, { ...dwarf, maxHp: 2 }).maxHp, 1);
    }
  });

  test(id + ": rolls survive a simultaneous species, CON and subclass edit in either direction", () => {
    const before = { ...existing, className: "Sorcerer", maxHp: 17 };
    const edit = { ...draft, className: "Sorcerer", method: "roll" as const, con: 14, subclass: draconic };
    assert.deepEqual(rebuildHp(rules, edit, before), { maxHp: 26, keepRolledHp: true });
    const after = { ...before, species, maxHp: 26, abilities: { ...abilities, con: 14 }, subclass: draconic };
    assert.equal(rebuildHp(rules, { ...edit, con: 13, species: "Human", subclass: undefined }, after).maxHp, 17);
  });
}
