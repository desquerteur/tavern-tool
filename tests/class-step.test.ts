import test from "node:test";
import assert from "node:assert/strict";
import { getRules, loadRules } from "../src/rules/index.ts";
import { classStep } from "../src/rules/classStep.ts";

const old = await loadRules("5e-2014");
const revised = getRules("5e-2024");
const scores = { str: 13, dex: 13, con: 10, int: 13, wis: 13, cha: 13 };
const policy = { multiclass: true };
const t = (className: string, level: number) => ({ className, level });

test("Wizard entry gains six spells, no second first-level HP maximum", () => {
  for (const rules of [old, revised]) {
    const step = classStep(rules, [t("Fighter", 4)], "Wizard", scores, policy);
    assert.equal(step.classLevel, 1);
    assert.equal(step.level, 5);
    assert.equal(step.proficiencyBonus, 3);
    assert.equal(step.asi, false);
    assert.equal(step.hitDie, 6);
    assert.equal(step.hpGain("Human", 10), 4);
    assert.throws(() => step.hpGain("Human", 10, undefined, 7));
    assert.equal(step.spellbookAdditions, 6);
    assert.equal(step.casting(scores)?.maxSpellLevel, 1);
    const second = classStep(rules, step.next, "Wizard", scores, policy);
    assert.equal(second.spellbookAdditions, 2);
    assert.equal(second.training, undefined);
    assert.equal(second.subclassDue, rules === old);
  }
});

test("class thresholds do not follow the combined level", () => {
  const rogue = classStep(revised, [t("Fighter", 3)], "Rogue", scores, policy);
  assert.equal(rogue.asi, false);
  assert.equal(rogue.newMasteries, 2);
  assert.equal(rogue.newExpertise, 2);
  const fighter = classStep(revised, rogue.next, "Fighter", scores, policy);
  assert.equal(fighter.asi, true);
  assert.equal(fighter.entry, false);
  assert.equal(fighter.level, 5);
  assert.equal(fighter.features().some(f => f.name === "Extra Attack"), false);
  assert.equal(classStep(old, [t("Fighter", 5)], "Cleric", scores, policy).subclassDue, true);
  assert.equal(classStep(revised, [t("Fighter", 5)], "Cleric", scores, policy).subclassDue, false);
});

test("retroactive Constitution uses total level; Draconic Resilience uses Sorcerer levels", () => {
  const legacy = classStep(old, [t("Bard", 5)], "Sorcerer", scores, policy);
  assert.equal(legacy.hpGain("Hill Dwarf", 10, "Draconic Bloodline"), 6);
  const third = classStep(revised, [t("Bard", 5), t("Sorcerer", 2)], "Sorcerer", scores, policy);
  assert.equal(third.hpGain("Dwarf", 10, "Draconic Sorcery"), 4 + 1 + 3);
  const fourth = classStep(revised, third.next, "Sorcerer", scores, policy);
  assert.equal(fourth.hpGain("Dwarf", 12, "Draconic Sorcery"), 4 + 1 + 8 + 1 + 1);
});
