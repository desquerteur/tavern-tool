import test from "node:test";
import assert from "node:assert/strict";
import { halflingTrait, luckyRoll } from "../src/rules/halfling.ts";
import type { RollMode, RollResult } from "../src/lib/dice";

function roll(values: number[], mode: RollMode): RollResult {
  const best = mode === "dis" ? Math.min(...values) : Math.max(...values);
  return { expression: "d20+2", mode, modifier: 2, total: best + 2, nat1: best === 1, nat20: best === 20,
    rolls: values.map((value, i) => ({ sides: 20, value, kept: i === values.indexOf(best) })) };
}

test("Luck and Lucky are specific to their edition and species", () => {
  assert.equal(halflingTrait({ species: "Lightfoot Halfling", ruleset: "5e-2014" }), "Lucky");
  assert.equal(halflingTrait({ species: "Halfling", ruleset: "2014" }), undefined);
  assert.equal(halflingTrait({ species: "Lightfoot Halfling" }), undefined);
  assert.equal(halflingTrait({ species: "Halfling" }), "Luck");
  assert.equal(halflingTrait({ species: "Halfling", ruleset: "unknown" }), undefined);
  assert.equal(halflingTrait({ species: "Human" }), undefined);
});

test("reroll one natural 1 only, preserve its discarded face, and accept a second 1", () => {
  let count = 0;
  const one = () => { count++; return 1; };
  const clean = roll([11], "normal");
  assert.equal(luckyRoll(clean, undefined, one), clean);
  const original = roll([1], "normal");
  const result = luckyRoll(original, undefined, one);
  assert.equal(result.nat1, true);
  assert.equal(result.total, 3);
  assert.equal(original.rolls.length, 1);
  assert.deepEqual(result.rolls.map(d => [d.value, d.kept]), [[1, false], [1, true]]);
  assert.equal(luckyRoll(result, undefined, one), result);
  assert.equal(count, 1);
});

test("compare replacement with the other die, including an initially dropped 1", () => {
  for (const [mode, faces, next, kept] of [
    ["adv", [14, 1], 19, 19], ["adv", [1, 1], 20, 20], ["dis", [1, 1], 20, 1],
    ["dis", [1, 15], 20, 15], ["adv", [1, 16], 4, 16], ["dis", [20, 1], 20, 20],
  ] as const) {
    let count = 0;
    const result = luckyRoll(roll([...faces], mode), 19, () => { count++; return next; });
    assert.equal(count, 1);
    assert.deepEqual(result.rolls.filter(d => d.kept).map(d => d.value), [kept]);
    assert.deepEqual(result.rolls.map(d => d.value), [...faces, next]);
    assert.equal(result.total, kept + 2);
    assert.equal(result.nat1, kept === 1);
    assert.equal(result.nat20, kept === 20);
    assert.equal(!!result.criticalHit, kept >= 19);
  }
  assert.equal(luckyRoll(roll([1], "normal"), undefined, () => 20).criticalHit, undefined);
});

test("the 2024 Halfling lists all four SRD traits", async () => {
  const { SPECIES } = await import("../src/data/srd.ts");
  assert.deepEqual(SPECIES.find(s => s.name === "Halfling")?.traits,
    ["Brave", "Halfling Nimbleness", "Luck", "Naturally Stealthy"]);
});
