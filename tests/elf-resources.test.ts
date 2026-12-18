import test from "node:test";
import assert from "node:assert/strict";
import { limitedUses, longRestUses, shortRestUses } from "../src/rules/classResources.ts";
import { multiclassResources } from "../src/rules/multiclassRecovery.ts";

const third = "Elven Lineage 3";
const fifth = "Elven Lineage 5";
const elf = {
  ruleset: "5e-2024" as const, species: "Elf", className: "Rogue", level: 5,
  abilities: { str: 10, dex: 16, con: 12, int: 14, wis: 14, cha: 10 },
  features: ["Elven Lineage: Drow | int | Insight | Dancing Lights (Elf)"],
  usesUsed: Object.freeze({ [third]: 1, [fifth]: 1, custom: 2 }),
};

test("Elven Lineage refreshes only unlocked free casts, only on a Long Rest", () => {
  for (const level of [1, 2, 3, 4, 5]) {
    const c = { ...elf, level };
    const keys = level < 3 ? [] : level < 5 ? [third] : [third, fifth];
    assert.deepEqual(limitedUses(c).map(u => [u.key, u.name, u.max, u.reset]), keys.map(k => [k, k, 1, "long"]));
    assert.deepEqual(shortRestUses(c), {});
    assert.deepEqual(longRestUses(c), level < 3 ? elf.usesUsed : level < 5 ? { [fifth]: 1, custom: 2 } : { custom: 2 });
  }
});

test("unselected, malformed, legacy and non-Elf sheets preserve unrelated counters", () => {
  for (const c of [
    { ...elf, features: [] }, { ...elf, features: ["Elven Lineage"] }, { ...elf, species: "Human" },
    { ...elf, ruleset: "5e-2014" as const, species: "High Elf", features: ["Elven Lineage: High Elf | int | Perception | Light (High Elf)"] },
  ]) {
    assert.deepEqual(limitedUses(c), []);
    assert.deepEqual(longRestUses(c), elf.usesUsed);
  }
});

test("multiclass Elves unlock each spell once by total level alongside class resources", () => {
  const c = { ...elf, usesUsed: { ...elf.usesUsed, "Second Wind": 2, "Magic Initiate": 1 } };
  const tracks = [{ className: "Rogue", level: 3 }, { className: "Fighter", level: 2 }];
  const result = multiclassResources(c, tracks);
  assert.deepEqual(result.uses.map(u => u.key), ["Second Wind", "Action Surge", third, fifth]);
  assert.deepEqual(result.shortRest, { "Second Wind": 1 });
  assert.deepEqual(result.longRest, { custom: 2 });
});
