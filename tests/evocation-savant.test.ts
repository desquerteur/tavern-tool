import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { rules2024 } from "../src/rules/2024";
import { rules2014 } from "../src/rules/2014";
import { applySavantPicks, savantPicks, savantSpellOptions, validSavantSpells, validSavantTransition } from "../src/rules/evocationSavant";

const wizard = (level: number) => ({ className: "Wizard", subclass: "Evoker", level, ruleset: "5e-2024" });
const pair = { first: "Magic Missile", second: "Scorching Ray" };

test("only the revised subclass gets the initial pair, and never an extra second-tier pick", () => {
  assert.deepEqual(savantPicks(rules2024, wizard(2)), []);
  assert.deepEqual(savantPicks(rules2014, { ...wizard(3), ruleset: "5e-2014", subclass: "School of Evocation" }), []);
  assert.deepEqual(savantPicks(rules2024, wizard(3)).map(p => [p.key, p.maxGrade]), [["first", 2], ["second", 2]]);
  assert.deepEqual(savantPicks(rules2024, wizard(7), { ...wizard(6), subclass: undefined }).map(p => p.key), ["first", "second"]);
  assert.deepEqual(savantPicks(rules2024, wizard(7), wizard(7)), []);
});

test("higher-level creation models each tier ceiling; existing Evokers only get the actual tier", () => {
  assert.deepEqual(savantPicks(rules2024, wizard(20)).slice(2).map(p => [p.level, p.maxGrade]),
    [[5, 3], [7, 4], [9, 5], [11, 6], [13, 7], [15, 8], [17, 9]]);
  for (let level = 4; level <= 20; level++) {
    assert.equal(savantPicks(rules2024, wizard(level), wizard(level - 1)).length,
      [5, 7, 9, 11, 13, 15, 17].includes(level) ? 1 : 0);
  }
  assert.deepEqual(savantPicks(rules2024, wizard(11), wizard(5)), []);
  assert.deepEqual(applySavantPicks(pair, savantPicks(rules2024, wizard(5), wizard(4)), { "5": "", "7": "Ice Storm" }), pair);
});

test("spellbook additions are leveled SRD Wizard Evocations, unique across the full book", () => {
  const options = savantSpellOptions(rules2024, 2, ["Magic Missile"]).map(s => s.name);
  assert(options.includes("Scorching Ray"));
  for (const name of ["Fire Bolt", "Cure Wounds", "Shield", "Fireball", "Magic Missile"]) assert(!options.includes(name));
  assert(validSavantSpells(rules2024, wizard(5), { ...pair, 5: "Continual Flame" }, []));
  for (const bad of [[], { first: "Magic Missile" }, { ...pair, 5: "Ice Storm" }, { ...pair, 4: "Shatter" },
    { ...pair, 7: "Fireball" }, { ...pair, 5: "Magic Missile" }, { ...pair, first: "Homebrew" }]) {
    assert(!validSavantSpells(rules2024, wizard(5), bad, []), JSON.stringify(bad));
  }
  assert(!validSavantSpells(rules2024, wizard(5), pair, ["Magic Missile"]));
  assert(!validSavantSpells(rules2014, { ...wizard(5), ruleset: "5e-2014" }, pair, []));
});

test("initial pair is required on acquisition; old Evokers can append but cannot backfill or replace", () => {
  const check = (before: typeof pair | undefined, after: unknown, from = 4, to = 5, subclass?: string) =>
    validSavantTransition(rules2024, { ...wizard(from), subclass: subclass === "" ? undefined : "Evoker", savantSpells: before },
      { ...wizard(to), savantSpells: after as typeof pair, spells: [] });
  assert(check(undefined, { 5: "Fireball" }));
  assert(check(undefined, undefined)); // optional tier
  assert(check(pair, { ...pair, 5: "Fireball" }));
  assert(!check(undefined, pair)); // do not retrospectively award the subclass pair
  assert(!check(pair, { ...pair, 5: "Fireball" }, 5, 6));
  assert(!check(pair, { ...pair, first: "Burning Hands", 5: "Fireball" }));
  assert(!check(pair, { 5: "Fireball" }));
  assert(check(undefined, pair, 5, 5, ""));
  assert(!check(undefined, { ...pair, 5: "Fireball" }, 5, 5, ""));
  assert(!check(undefined, undefined, 5, 5, ""));
});

test("Firestore catalog matches the bundled spells", () => {
  execFileSync(process.execPath, ["scripts/gen-savant-rules.mjs", "--check"]);
});
