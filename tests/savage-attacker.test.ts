import test from "node:test";
import assert from "node:assert/strict";
import { canDrawSavage, drawSavage, hasSavageAttacker, savageOptions, savageResult, savageSources, setTotal,
  type SavagePart, type SavageSheet } from "../src/rules/savageAttacker.ts";
import type { RollResult } from "../src/lib/dice";

// SRD 5.2.1 p. 87: "Once per turn when you hit a target with a weapon, you can roll
// the weapon's damage dice twice and use either roll against the target."

const sheet = (over: Partial<SavageSheet> = {}): SavageSheet => ({
  ruleset: "5e-2024", className: "Fighter", level: 1, species: "Dwarf", background: "Acolyte", features: [], ...over,
});
const LESSONS = "Lessons of the First Ones: Savage Attacker (Eldritch Invocation)";

/** Deterministic die source: returns the queued faces in order. */
const faces = (...values: number[]) => {
  const queue = [...values];
  return (sides: number) => {
    const v = queue.shift();
    if (v === undefined) throw new Error("no face queued");
    assert.ok(v >= 1 && v <= sides, `face ${v} fits d${sides}`);
    return v;
  };
};
/** Fake roller for non-weapon parts: total and modifier as given. */
const other = (total: number, dice: number[] = [], sides = 6, modifier = 0) => (expression: string): RollResult => ({
  expression, mode: "normal", total, modifier, nat20: false, nat1: false,
  rolls: dice.map(value => ({ sides, value, kept: true })),
});

test("Soldier grants Savage Attacker only under the 2024 rules", () => {
  assert.deepEqual(savageSources(sheet({ background: "Soldier" })), ["background"]);
  assert.ok(hasSavageAttacker(sheet({ background: "Soldier", ruleset: undefined })));
  assert.equal(hasSavageAttacker(sheet({ background: "Soldier", ruleset: "5e-2014" })), false);
  assert.equal(hasSavageAttacker(sheet()), false);
});

test("pre-migration edition tags retain the original edition without a rewrite", () => {
  const soldier = sheet({ background: "Soldier" });
  assert.equal(hasSavageAttacker({ ...soldier, ruleset: "2024" }), true);
  assert.equal(hasSavageAttacker({ ...soldier, ruleset: "2014" }), false);
  assert.equal(hasSavageAttacker({ ...soldier, ruleset: "unclassified" }), false);
});

test("Human Versatile counts only while the species is still Human", () => {
  const human = sheet({ species: "Human", humanOriginFeat: { feat: "Savage Attacker" } });
  assert.deepEqual(savageSources(human), ["human"]);
  assert.equal(hasSavageAttacker({ ...human, species: "Elf" }), false);
  assert.equal(hasSavageAttacker({ ...human, humanOriginFeat: { feat: "Alert" } }), false);
  assert.equal(hasSavageAttacker({ ...human, ruleset: "5e-2014" }), false);
});

test("a feat step grants it on the primary or a secondary track", () => {
  assert.deepEqual(savageSources(sheet({ level: 4, features: ["Savage Attacker (Feat)"] })), ["feat"]);
  const multi = sheet({
    level: 5, className: "Rogue", features: [],
    progression: { order: ["Rogue", "Fighter"], levels: { Rogue: 1, Fighter: 4 }, last: "Fighter",
      secondary: { Fighter: { spells: [], features: ["Savage Attacker (Feat)"] } } },
  });
  assert.deepEqual(savageSources(multi), ["feat"]);
  // A look-alike string is not a feat grant.
  assert.equal(hasSavageAttacker(sheet({ features: ["Savage Attacker"] })), false);
});

test("Lessons of the First Ones counts only on an active Warlock track", () => {
  assert.deepEqual(savageSources(sheet({ className: "Warlock", level: 2, features: [LESSONS] })), ["lessons"]);
  // Stale: the class changed, or the Warlock level no longer reaches the invocation.
  assert.equal(hasSavageAttacker(sheet({ className: "Fighter", level: 2, features: [LESSONS] })), false);
  assert.equal(hasSavageAttacker(sheet({ className: "Warlock", level: 1, features: [LESSONS] })), false);
  const secondary = (warlockLevel: number, features: string[]) => sheet({
    className: "Fighter", level: 1 + warlockLevel, features: [],
    progression: { order: ["Fighter", "Warlock"], levels: { Fighter: 1, Warlock: warlockLevel }, last: "Warlock",
      secondary: { Warlock: { spells: [], features } } },
  });
  assert.deepEqual(savageSources(secondary(2, [LESSONS])), ["lessons"]);
  assert.equal(hasSavageAttacker(secondary(1, [LESSONS])), false);
  // The invocation tag on a non-Warlock secondary track is not active.
  assert.equal(hasSavageAttacker(sheet({
    className: "Warlock", level: 3, features: [],
    progression: { order: ["Warlock", "Fighter"], levels: { Warlock: 2, Fighter: 1 }, last: "Fighter",
      secondary: { Fighter: { spells: [], features: [LESSONS] } } },
  })), false);
});

test("several sources are listed once each; malformed progression grants nothing from it", () => {
  const all = sheet({ background: "Soldier", species: "Human", humanOriginFeat: { feat: "Savage Attacker" },
    className: "Warlock", level: 4, features: [LESSONS, "Savage Attacker (Feat)"] });
  assert.deepEqual(savageSources(all), ["background", "human", "lessons", "feat"]);
  const broken = sheet({ level: 5, progression: { order: ["Fighter"], levels: {}, last: "Fighter", secondary: {} } as never });
  assert.equal(hasSavageAttacker(broken), false);
});

test("only the weapon dice are drawn twice; the flat modifier and extras are rolled once", () => {
  const parts: SavagePart[] = [{ expr: "1d8+3", type: "Slashing", weapon: true }, { expr: "1d6", type: "Fire" }];
  const calls: string[] = [];
  const d = drawSavage(parts, faces(2, 7), (e) => { calls.push(e); return other(4, [4])(e); });
  assert.ok(d);
  assert.deepEqual(calls, ["1d6"]);
  assert.equal(d.weapon, 0);
  assert.deepEqual(d.sets.map(s => s.map(r => r.value)), [[2], [7]]);
  assert.equal(d.weaponModifier, 3);
  assert.equal(setTotal(d, 0), 2);
  assert.equal(setTotal(d, 1), 7);
  assert.equal(d.better, 1);

  const [low, high] = savageOptions(d);
  assert.equal(low.total, 2 + 3 + 4);
  assert.equal(high.total, 7 + 3 + 4);
  assert.deepEqual(high.typed, [{ total: 10, type: "Slashing" }, { total: 4, type: "Fire" }]);
  // One roll result: both weapon sets present, the non-chosen one discarded.
  assert.deepEqual(high.result.rolls, [
    { sides: 8, value: 2, kept: false }, { sides: 8, value: 7, kept: true }, { sides: 6, value: 4, kept: true }]);
  assert.deepEqual(low.result.rolls.map(r => r.kept), [true, false, true]);
  assert.equal(high.result.modifier, 3);
  assert.equal(high.result.expression, "1d8+3+1d6");
  assert.equal(high.result.mode, "normal");
  assert.equal(high.result.total, 14);
});

test("either set may be chosen, including the worse one", () => {
  const d = drawSavage([{ expr: "2d6+1", type: "Slashing" }], faces(6, 5, 1, 2))!;
  assert.equal(d.better, 0);
  const worse = savageResult(d, 1);
  assert.equal(worse.total, 1 + 2 + 1);
  assert.deepEqual(worse.result.rolls.map(r => r.kept), [false, false, true, true]);
});

test("ties preselect the first set", () => {
  const d = drawSavage([{ expr: "1d6", type: "Piercing" }], faces(4, 4))!;
  assert.equal(d.better, 0);
});

test("weapon-first: without a flag the first part is the weapon", () => {
  const d = drawSavage([{ expr: "1d4", type: "Fire" }, { expr: "1d10+2", type: "Piercing" }], faces(1, 3), other(5, [5], 10, 2))!;
  assert.equal(d.weapon, 0);
  assert.deepEqual(savageResult(d, 1).typed, [{ total: 3, type: "Fire" }, { total: 5, type: "Piercing" }]);
  // An explicit flag wins over position.
  const flagged = drawSavage([{ expr: "1d4", type: "Fire" }, { expr: "1d10+2", type: "Piercing", weapon: true }], faces(9, 1), other(2, [2], 4))!;
  assert.equal(flagged.weapon, 1);
  assert.equal(flagged.weaponModifier, 2);
  const chosen = savageResult(flagged, flagged.better);
  assert.deepEqual(chosen.typed, [{ total: 2, type: "Fire" }, { total: 11, type: "Piercing" }]);
  assert.equal(chosen.result.modifier, 2);
  // Rolls follow the draw order (set 1, set 2, others), not the part order.
  assert.deepEqual(chosen.result.rolls, [
    { sides: 10, value: 9, kept: true }, { sides: 10, value: 1, kept: false }, { sides: 4, value: 2, kept: true }]);
});

test("critical hit: the doubled base dice are rerolled as one set; crit riders and extras stay single", () => {
  // Critical longsword (2d8+3) with a 1d6 fire extra doubled to 2d6 and a 1d8 critical rider.
  const parts: SavagePart[] = [{ expr: "2d8+3", type: "Slashing", weapon: true },
    { expr: "2d6", type: "Fire" }, { expr: "1d8", type: "Radiant" }];
  const calls: string[] = [];
  const d = drawSavage(parts, faces(1, 2, 8, 6), (e) => { calls.push(e); return e === "2d6" ? other(7, [3, 4])(e) : other(5, [5], 8)(e); })!;
  assert.deepEqual(calls, ["2d6", "1d8"]);
  // Draw order: set 1 (1, 2), then set 2 (8, 6); only afterwards the other parts.
  assert.deepEqual(d.sets.map(s => s.length), [2, 2]);
  const best = savageResult(d, d.better);
  assert.equal(d.better, 1);
  assert.equal(best.total, 14 + 3 + 7 + 5);
  assert.deepEqual(best.typed.map(t => t.total), [17, 7, 5]);
  assert.deepEqual(best.result.rolls.map(r => r.value), [1, 2, 8, 6, 3, 4, 5]);
  assert.equal(best.result.rolls.filter(r => !r.kept).length, 2);
});

test("totals clamp exactly like an ordinary roll and modifiers count once", () => {
  const d = drawSavage([{ expr: "1d4-3", type: "Bludgeoning" }], faces(1, 2))!;
  assert.equal(d.weaponModifier, -3);
  assert.equal(savageResult(d, 0).total, 1);
  assert.equal(savageResult(d, 0, 0).total, 0);
  assert.equal(savageResult(d, 0, 0).typed[0].total, -2);
  assert.equal(savageResult(d, 1).result.total, 1);
  // Mixed dice and several flat terms in the weapon expression.
  const mixed = drawSavage([{ expr: "1d8+1d6+2+1", type: "Slashing" }], faces(3, 4, 5, 6))!;
  assert.equal(mixed.weaponModifier, 3);
  assert.deepEqual(mixed.sets.map(s => s.map(r => `${r.value}/d${r.sides}`)), [["3/d8", "4/d6"], ["5/d8", "6/d6"]]);
  assert.equal(savageResult(mixed, 1).total, 14);
});

test("no draw without weapon dice or for unsupported expressions", () => {
  assert.equal(drawSavage([{ expr: "1", type: "Piercing", weapon: true }], faces()), undefined);
  assert.equal(drawSavage([], faces()), undefined);
  assert.equal(drawSavage([{ expr: "4d6kh3", type: "Slashing" }], faces()), undefined);
  assert.equal(drawSavage([{ expr: "1d8-1d4", type: "Slashing" }], faces()), undefined);
  assert.equal(drawSavage([{ expr: "1d8", type: "Slashing", weapon: true }, { expr: "1d6", type: "Fire", weapon: true }], faces()), undefined);
  // Nothing is drawn for a rejected request.
  let drawn = false;
  drawSavage([{ expr: "1d8 adv", type: "Slashing" }], () => { drawn = true; return 1; });
  assert.equal(drawn, false);
});

test("accepts spaces and German W notation in the weapon expression", () => {
  const d = drawSavage([{ expr: "1W8 + 2", type: "Slashing" }], faces(5, 6))!;
  assert.equal(d.weaponModifier, 2);
  assert.equal(savageResult(d, 1).total, 8);
});

test("only eligible weapon dice are marked as a two-set draw", () => {
  assert.equal(canDrawSavage("1"), false);
  assert.equal(canDrawSavage("1d8+3"), true);
  assert.equal(canDrawSavage("2W6 - 1"), true);
  assert.equal(canDrawSavage("1d6-1d4"), false);
});
