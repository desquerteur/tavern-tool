import test from "node:test";
import assert from "node:assert/strict";
import { allocationIssue, revisedScores, sameAllocation, type Allocation } from "../src/rules/backgroundAllocation.ts";
import type { Ability, Character } from "../src/lib/types.ts";

const base = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
const eligible: Ability[] = ["dex", "con", "int"];
const pair: Allocation = { plus2: "dex", plus1: "con" };
const split: Allocation = { plus2: "", plus1: "", triple: eligible };

test("revised backgrounds grant exactly three points to two or three eligible scores", () => {
  for (const a of [pair, split]) {
    assert.equal(allocationIssue(eligible, base, a), undefined);
    const { scores } = revisedScores(base, a);
    assert.equal(Object.values(scores).reduce((a,b) => a+b), 75);
  }
  assert.deepEqual(revisedScores(base, split).scores, { ...base, dex: 15, con: 14, int: 13 });
  assert.deepEqual(revisedScores(base, pair).scores, { ...base, dex: 16, con: 14 });
});

test("incomplete, duplicate, ineligible or mixed allocations fail; wider lists still grant just three", () => {
  const all = Object.keys(base) as Ability[];
  for (const invalid of [{ ...pair, plus1: "" }, { ...pair, plus1: "dex" }, { ...pair, plus2: "wis" },
    { ...pair, triple: eligible }, { ...split, triple: [] }, { ...split, triple: ["dex", "dex", "int"] },
    { ...split, triple: all }, { ...split, triple: ["dex", "con", "wis"] }] as Allocation[]) {
    assert(allocationIssue(eligible, base, invalid));
  }
  assert.equal(allocationIssue(all, base, split), undefined);
  assert(allocationIssue(all, base, { ...split, triple: all }));
});

test("creation cap applies before level-up gains and does not silently clip a bonus", () => {
  assert(allocationIssue(eligible, { ...base, dex: 19 }, pair));
  assert.equal(allocationIssue(eligible, { ...base, dex: 19 }, split), undefined);
  assert(allocationIssue(eligible, { ...base, int: 20 }, split));
  const prior = { abilities: { ...base, dex: 21, con: 16 }, abilityBonus: pair } as Character;
  assert.deepEqual(revisedScores(base, split, prior), { scores: { ...base, dex: 20, con: 16, int: 13 }, overflow: false, earnedCeiling: { dex: 21 } });
  assert(revisedScores(base, pair, { ...prior, abilityBonus: split }).overflow);
});

test("unchanged allocations compare by score and keep historical empty choices distinct from triple", () => {
  assert(sameAllocation({ plus2: "", plus1: "" }, undefined));
  assert(sameAllocation(split, { ...split, triple: [...eligible].reverse() }));
  assert(!sameAllocation(split, undefined));
  assert(!sameAllocation(pair, split));
  assert(!sameAllocation(pair, { plus2: "con", plus1: "dex" }));
});

test("a reduced epic score can be restored without unlocking other attributes or surviving a rebuild", () => {
  const prior = { abilities: { ...base, dex: 21, con: 16 }, abilityBonus: pair } as Character;
  const move = revisedScores(base, split, prior);
  const saved = { ...prior, abilities: move.scores, abilityBonus: { ...split, earnedCeiling: move.earnedCeiling } };
  assert.deepEqual(revisedScores(base, pair, saved), { scores: prior.abilities, overflow: false });
  assert.equal(revisedScores(base, pair).scores.dex, 16);
  const other = { ...saved, abilities: { ...move.scores, con: 20 } };
  assert(revisedScores(base, { plus2: "con", plus1: "int" }, other).overflow);
});
