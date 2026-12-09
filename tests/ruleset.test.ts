// Unit tests: the 2014 (SRD 5.1) and 2024 (SRD 5.2) rules engines side by side.
// Run: npm run test:unit   (node --import ./tests/ts-hooks.mjs --test tests/ruleset.test.ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { getRules, getRuleset, loadRules, normalizeRuleset, subclassLevel, fitsRuleset } from "../src/rules/index.ts";

const r24 = getRules("5e-2024");
const r14 = await loadRules("5e-2014");
const avg = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };

test("default ruleset is 2024 for old data", () => {
  assert.equal(getRuleset({}), "5e-2024");
  assert.equal(getRuleset(null), "5e-2024");
  assert.equal(normalizeRuleset("2014"), "5e-2014");
  assert.equal(getRuleset({ ruleset: "5e-2014" }), "5e-2014");
});

test("Druid subclass at level 2 (2014) vs level 3 (2024)", () => {
  assert.equal(r14.subclassLevel("Druid"), 2);
  assert.equal(r24.subclassLevel("Druid"), 3);
  assert.equal(subclassLevel("Druid", "5e-2014"), 2);
  assert.equal(subclassLevel("Cleric", "5e-2014"), 1);
  assert.equal(subclassLevel("Cleric", "5e-2024"), 3);
  assert.equal(r14.subclassOf("Druid"), "Circle of the Land");
  assert.equal(r14.subclassOf("Sorcerer"), "Draconic Bloodline");
  assert.equal(r24.subclassOf("Sorcerer"), "Draconic Sorcery");
});

test("Exhaustion 2: −4 on d20 tests (2024), Disadvantage on ability checks only (2014)", () => {
  assert.deepEqual([r24.exhaustionD20("skill", 2).bonus, r24.exhaustionD20("skill", 2).disadvantage], [-4, false]);
  assert.equal(r24.exhaustionD20("attack", 2).bonus, -4);
  assert.deepEqual([r14.exhaustionD20("skill", 2).bonus, r14.exhaustionD20("skill", 2).disadvantage], [0, true]);
  assert.equal(r14.exhaustionD20("attack", 2).disadvantage, false);
  assert.equal(r14.exhaustionD20("save", 3).disadvantage, true);
  assert.equal(r14.exhaustionSpeed(30, 2), 15);
  assert.equal(r24.exhaustionSpeed(30, 2), 20);
  assert.equal(r14.exhaustionMaxHp(40, 4), 20);
  assert.equal(r24.exhaustionMaxHp(40, 4), 40);
});

test("ability score increases: race (2014) vs background (2024)", () => {
  assert.equal(r14.abilityBonusSource, "species");
  assert.equal(r24.abilityBonusSource, "background");
  assert.deepEqual(r14.getSpecies("Hill Dwarf")?.asi, { con: 2, wis: 1 });
  assert.equal(r14.getSpecies("Half-Elf")?.asiChoice?.count, 2);
  assert.ok(r24.getBackground("Soldier")?.abilities.length === 3);
  assert.equal(r24.getBackground("Soldier")?.feat, "Savage Attacker");
  assert.equal(r14.getBackground("Acolyte")?.feat, "");
  assert.equal(r24.originFeat && r24.weaponMastery, true);
  assert.equal(r14.originFeat || r14.weaponMastery, false);
});

test("spell slots: 2014 half casters start at level 2", () => {
  assert.equal(r14.spellSlots("Paladin", 1).length, 0);
  assert.deepEqual(r14.spellSlots("Paladin", 2).map((s) => s.total), [2]);
  assert.deepEqual(r24.spellSlots("Paladin", 1).map((s) => s.total), [2]);
  assert.deepEqual(r14.spellSlots("Wizard", 5).map((s) => s.total), [4, 3, 2]);
  assert.equal(r14.spellSlots("Warlock", 3)[0].key, "pact");
});

test("spells known/prepared per version", () => {
  assert.deepEqual(r14.spellCount("Sorcerer", 1, avg), { count: 2, kind: "known" });
  assert.deepEqual(r14.spellCount("Cleric", 3, { ...avg, wis: 16 }), { count: 6, kind: "prepared" });
  assert.equal(r14.spellCount("Paladin", 1, { ...avg, cha: 16 }).count, 0);
  assert.equal(r14.spellCount("Paladin", 5, { ...avg, cha: 16 }).count, 5);
  assert.equal(r24.spellCount("Cleric", 3, avg).count, 6);
  assert.equal(r14.cantrips("Wizard", 1), 3);
});

test("spell lists differ per version and only contain class spells", () => {
  assert.equal(r14.spells.length, 319);
  assert.ok(r14.classSpells("Paladin").length > 20);
  assert.ok(!r14.getSpell("Acid Arrow")?.classes.includes("Druid"), "Circle spells are not on the 2014 Druid list");
  assert.ok(r14.getSpell("Fireball"));
  assert.notEqual(r14.spells, r24.spells);
});

test("ASI levels and Epic Boon", () => {
  assert.deepEqual(r14.asiLevels("Wizard"), [4, 8, 12, 16, 19]);
  assert.deepEqual(r24.asiLevels("Wizard"), [4, 8, 12, 16]);
  assert.equal(r24.epicBoonLevel("Wizard"), 19);
  assert.equal(r14.epicBoonLevel("Wizard"), undefined);
  assert.ok(r14.featuresFor("Fighter", 20).filter((f) => f.name === "Ability Score Improvement").length === 7);
});

test("Hit Points, Armor Class and rests", () => {
  // Hill Dwarf Fighter 1, Con 14: 10 + 2 + 1 (Dwarven Toughness)
  assert.equal(r14.maxHitPoints("Fighter", 1, 14, "Hill Dwarf"), 13);
  assert.equal(r24.maxHitPoints("Fighter", 1, 14, "Dwarf"), 13);
  // Draconic Bloodline (2014, level 1): 13 + Dex; Draconic Sorcery (2024, level 3): 10 + Dex + Cha
  assert.equal(r14.armorClass([], { ...avg, dex: 14 }, "Sorcerer", 1, "Draconic Bloodline"), 15);
  assert.equal(r24.armorClass([], { ...avg, dex: 14, cha: 16 }, "Sorcerer", 3, "Draconic Sorcery"), 15);
  assert.equal(r14.longRestHitDice(5), 2);
  assert.equal(r24.longRestHitDice(5), 5);
  assert.equal(r14.startingGold("Monk").mult, 1);
  assert.equal(r24.startingGold("Fighter").fixed, 155);
});

test("imported 5etools sources map to a version", () => {
  assert.equal(fitsRuleset("PHB", "5e-2014"), true);
  assert.equal(fitsRuleset("PHB", "5e-2024"), false);
  assert.equal(fitsRuleset("XPHB", "5e-2024"), true);
  assert.equal(fitsRuleset("MyHomebrew", "5e-2014"), true);
});

test("level-up HP retroactive Constitution and edition-specific toughness", async () => {
  const { hpGain, choiceCounts, subclassOptions } = await import("../src/lib/levelup.ts");
  const c = { level: 2, className: "Sorcerer", species: "Hill Dwarf", abilities: { ...avg, con: 13 }, subclass: undefined } as any;
  assert.equal(hpGain({ c, newLevel: 3, dieValue: 4, newAbilities: { ...avg, con: 14 }, subclass: "Draconic Bloodline", ruleset: "5e-2014" }), 12);
  assert.equal(choiceCounts("Sorcerer", 2, "5e-2014").metamagic, 0);
  assert.equal(choiceCounts("Sorcerer", 2, "5e-2024").metamagic, 2);
  assert.equal(subclassOptions("Sorcerer", [], false, "5e-2014")[0].name, "Draconic Bloodline");
  assert.equal(subclassOptions("Sorcerer", [], false, "5e-2024")[0].name, "Draconic Sorcery");
});
