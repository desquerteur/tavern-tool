import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AREA_SPELLS, areaSpell, areaDice, saveSuggestion, castAreaSpell, areaAmount, resolveArea, areaHits,
  saveRollResults, areaDamageRollResult, planApply, slotLevels, type Rng,
} from "../src/lib/areaDamage.ts";

/** Deterministic dice: a d20 shows the next value of `d20s` (cycling), every damage die shows `dmg`. */
const dice = (d20s: number[], dmg: number): Rng => {
  let i = 0;
  return (sides) => (sides === 20 ? d20s[i++ % d20s.length] : dmg);
};
const load = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as
  { name: string; level: number; description: string; higherLevels?: string; save?: string }[];
const SRD = { "5e-2014": load("../src/data/srd51/spells.json"), "5e-2024": load("../src/data/spells.json") } as const;

test("every area spell matches the repository's open SRD text in both rulesets", () => {
  // Fireball stays first: it is the panel's default spell.
  const names = ["Fireball", "Lightning Bolt", "Burning Hands", "Thunderwave", "Cone of Cold"];
  const shapes: Record<string, [string, ...string[]]> = {
    "Fireball": ["sphere20", "20-foot-radius sphere"],
    "Lightning Bolt": ["line100x5", "line 100 feet long and 5 feet wide", "100-foot-long, 5-foot-wide line"],
    "Burning Hands": ["cone15", "15-foot cone"], "Thunderwave": ["cube15", "15-foot cube"], "Cone of Cold": ["cone60", "60-foot cone"],
  };
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    assert.deepEqual(AREA_SPELLS[ruleset].map(s => s.name), names);
    for (const s of AREA_SPELLS[ruleset]) {
      const src = SRD[ruleset].find(x => x.name === s.name);
      assert.ok(src, `${ruleset} ${s.name}`);
      assert.equal(src.level, s.level);
      assert.equal(src.save, s.save);
      const text = src.description.toLowerCase();
      assert.ok(text.includes(`${s.dice}d${s.sides} ${s.type}`), `${ruleset} ${s.name} damage`);
      assert.ok(text.includes(`${s.save.toLowerCase()} saving throw`), `${ruleset} ${s.name} save`);
      assert.ok(text.includes("half as much damage"), `${ruleset} ${s.name} half`);
      assert.ok((src.higherLevels ?? "").toLowerCase().includes(`${s.perSlot}d${s.sides} for each`), `${ruleset} ${s.name} scaling`);
      assert.equal(s.area, shapes[s.name][0], `${ruleset} ${s.name} shape`);
      assert.ok(shapes[s.name].slice(1).some(x => text.includes(x)), `${ruleset} ${s.name} shape text`);
      // Only Thunderwave pushes, and only on a failed save; the panel says so but moves nothing.
      assert.equal(s.failPush, s.name === "Thunderwave" ? 10 : undefined, `${ruleset} ${s.name} push`);
      if (s.failPush) assert.ok(text.includes(`pushed ${s.failPush} feet away`), `${ruleset} ${s.name} push text`);
    }
  }
  assert.deepEqual(AREA_SPELLS["5e-2014"].map(s => [s.name, s.level, s.save, `${s.dice}d${s.sides}`, s.type, s.perSlot]), [
    ["Fireball", 3, "Dexterity", "8d6", "fire", 1], ["Lightning Bolt", 3, "Dexterity", "8d6", "lightning", 1],
    ["Burning Hands", 1, "Dexterity", "3d6", "fire", 1], ["Thunderwave", 1, "Constitution", "2d8", "thunder", 1],
    ["Cone of Cold", 5, "Constitution", "8d8", "cold", 1],
  ]);
  // The rulesets keep their own objects so an edition difference can't leak across.
  for (const name of names) assert.notEqual(areaSpell("5e-2014", name), areaSpell("5e-2024", name));
  assert.equal(areaSpell("5e-2014", "Fireball")!.type, "fire");
  assert.equal(areaSpell("5e-2024", "Lightning Bolt")!.type, "lightning");
  assert.equal(areaSpell("5e-2024", "Fire Bolt"), undefined);
});

test("slot level drives the dice; a missing or too low slot is rejected", () => {
  const fireball = areaSpell("5e-2024", "Fireball")!;
  assert.equal(areaDice(fireball, 3), 8);
  assert.equal(areaDice(fireball, 5), 10);
  assert.equal(areaDice(fireball, 9), 14);
  for (const bad of [undefined, 2, 10, 3.5, Number.NaN]) assert.throws(() => areaDice(fireball, bad), /slot-level/);
});

test("conditions suggest automatic failure, Disadvantage and resistance only when enabled", () => {
  assert.deepEqual(saveSuggestion(["Stunned"], "5e-2024", true),
    { autoFail: true, failCondition: "Stunned", mode: "normal", modifier: "none" });
  assert.equal(saveSuggestion(["Unconscious"], "5e-2014", true).autoFail, true);
  assert.equal(saveSuggestion(["Paralyzed"], "5e-2014", true).autoFail, true);
  const stone = saveSuggestion(["Petrified"], "5e-2014", true);
  assert.equal(stone.autoFail, true);
  assert.equal(stone.modifier, "resistant");
  assert.equal(stone.resistCondition, "Petrified");
  const tied = saveSuggestion(["Restrained"], "5e-2024", true);
  assert.equal(tied.mode, "disadvantage");
  assert.equal(tied.modeCondition, "Restrained");
  assert.equal(tied.autoFail, false);
  // Prone, Poisoned or Grappled do not change a Dexterity save.
  assert.deepEqual(saveSuggestion(["Prone", "Poisoned", "Grappled"], "5e-2024", true),
    { autoFail: false, mode: "normal", modifier: "none" });
  // Condition automation off: nothing is suggested.
  assert.deepEqual(saveSuggestion(["Petrified", "Restrained"], "5e-2024", false),
    { autoFail: false, mode: "normal", modifier: "none" });
});

test("new area spells scale per slot from their own level, in both rulesets", () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    const hands = areaSpell(ruleset, "Burning Hands")!;
    const wave = areaSpell(ruleset, "Thunderwave")!;
    const cone = areaSpell(ruleset, "Cone of Cold")!;
    assert.deepEqual([1, 2, 5, 9].map(l => areaDice(hands, l)), [3, 4, 7, 11]);
    assert.deepEqual([1, 2, 5, 9].map(l => areaDice(wave, l)), [2, 3, 6, 10]);
    assert.deepEqual([5, 6, 9].map(l => areaDice(cone, l)), [8, 9, 12]);
    assert.throws(() => areaDice(hands, 0), /slot-level/);
    assert.throws(() => areaDice(cone, 4), /slot-level/);
    assert.throws(() => areaDice(cone, 10), /slot-level/);
    assert.deepEqual(slotLevels(hands), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual(slotLevels(cone), [5, 6, 7, 8, 9]);
    assert.deepEqual(slotLevels(areaSpell(ruleset, "Fireball")!), [3, 4, 5, 6, 7, 8, 9]);
  }
});

test("a Constitution save gets no Dexterity presets; Petrified still suggests resistance", () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    for (const c of ["Paralyzed", "Stunned", "Unconscious", "Restrained", "Prone", "Grappled"]) {
      assert.deepEqual(saveSuggestion([c], ruleset, true, "Constitution"), { autoFail: false, mode: "normal", modifier: "none" }, c);
    }
    assert.deepEqual(saveSuggestion(["Petrified", "Restrained", "Stunned"], ruleset, true, "Constitution"),
      { autoFail: false, mode: "normal", modifier: "resistant", resistCondition: "Petrified" });
    assert.deepEqual(saveSuggestion(["Petrified"], ruleset, false, "Constitution"), { autoFail: false, mode: "normal", modifier: "none" });
    // Explicit Dexterity is the same as the default.
    assert.deepEqual(saveSuggestion(["Restrained", "Stunned"], ruleset, true, "Dexterity"),
      saveSuggestion(["Restrained", "Stunned"], ruleset, true));
    assert.equal(saveSuggestion(["Stunned"], ruleset, true, areaSpell(ruleset, "Burning Hands")!.save).autoFail, true);
    assert.equal(saveSuggestion(["Stunned"], ruleset, true, areaSpell(ruleset, "Thunderwave")!.save).autoFail, false);
    assert.equal(saveSuggestion(["Restrained"], ruleset, true, areaSpell(ruleset, "Cone of Cold")!.save).mode, "normal");
  }
});

test("a Constitution area spell rolls its own dice once and one save per target", () => {
  const wave = areaSpell("5e-2024", "Thunderwave")!;
  const cast = castAreaSpell({ spell: wave, slotLevel: 3, dc: 13, targets: [
    { id: "a", bonus: 4 },                       // 9 + 4 = 13 → success
    { id: "b", bonus: 1, mode: "advantage" },    // 2 / 11 → 11 + 1 = 12 → fail
  ] }, dice([9, 2, 11], 5));
  assert.deepEqual(cast.damage, { dice: 4, sides: 8, values: [5, 5, 5, 5], total: 20 });
  assert.deepEqual(cast.saves.map(s => s.rolled), ["success", "fail"]);
  assert.equal(areaDamageRollResult(cast).expression, "4d8");
  assert.deepEqual(resolveArea(cast, {}).map(r => r.amount), [10, 20]);
  const cone = castAreaSpell({ spell: areaSpell("5e-2014", "Cone of Cold")!, slotLevel: 7, dc: 17, targets: [{ id: "x", bonus: 0 }] },
    dice([17], 3));
  assert.deepEqual([cone.damage.dice, cone.damage.sides, cone.damage.total, cone.saves[0].rolled], [10, 8, 30, "success"]);
  assert.equal(resolveArea(cone, { x: { modifier: "resistant" } })[0].amount, 7);
  const hands = castAreaSpell({ spell: areaSpell("5e-2014", "Burning Hands")!, slotLevel: 1, dc: 12, targets: [{ id: "y", bonus: 1 }] },
    dice([4], 6));
  assert.deepEqual([hands.damage.dice, hands.damage.sides, hands.damage.total, hands.saves[0].rolled], [3, 6, 18, "fail"]);
  assert.throws(() => castAreaSpell({ spell: areaSpell("5e-2014", "Cone of Cold")!, slotLevel: 4, dc: 15, targets: [{ id: "x" }] },
    dice([10], 1)), /slot-level/);
});

test("one damage roll for the whole group; a save per target with bonus, mode and automatic failure", () => {
  const fireball = areaSpell("5e-2014", "Fireball")!;
  const cast = castAreaSpell({ spell: fireball, slotLevel: 4, dc: 15, targets: [
    { id: "a", bonus: 2 },                         // d20 12 + 2 = 14 → fail
    { id: "b", bonus: 3, mode: "disadvantage" },   // d20 18 / 9 → 9 + 3 = 12 → fail
    { id: "c" },                                   // no bonus → DM decides
    { id: "d", bonus: 5, autoFail: true },         // no roll
    { id: "e", bonus: 0, mode: "advantage" },      // d20 3 / 15 → 15 → success
  ] }, dice([12, 18, 9, 3, 15], 4));
  assert.deepEqual(cast.damage, { dice: 9, sides: 6, values: Array(9).fill(4), total: 36 });
  assert.equal(cast.slotLevel, 4);
  assert.equal(cast.dc, 15);
  const [a, b, c, d, e] = cast.saves;
  assert.deepEqual(a, { id: "a", mode: "normal", autoFail: false, rolls: [12], value: 12, bonus: 2, total: 14, rolled: "fail" });
  assert.deepEqual(b, { id: "b", mode: "disadvantage", autoFail: false, rolls: [18, 9], value: 9, bonus: 3, total: 12, rolled: "fail" });
  assert.deepEqual(c, { id: "c", mode: "normal", autoFail: false, rolls: [] });
  assert.deepEqual(d, { id: "d", mode: "normal", autoFail: true, rolls: [], rolled: "fail" });
  assert.equal(e.value, 15);
  assert.equal(e.rolled, "success");
});

test("a natural 20 or 1 has no special effect on a saving throw; the DC is met with equal", () => {
  const bolt = areaSpell("5e-2024", "Lightning Bolt")!;
  const cast = castAreaSpell({ spell: bolt, slotLevel: 3, dc: 15, targets: [
    { id: "x", bonus: -6 }, { id: "y", bonus: 14 }, { id: "z", bonus: 5 },
  ] }, dice([20, 1, 10], 1));
  assert.deepEqual(cast.saves.map(s => s.rolled), ["fail", "success", "success"]);
});

test("cast rejects invalid input instead of guessing", () => {
  const fireball = areaSpell("5e-2024", "Fireball")!;
  const ok = { spell: fireball, slotLevel: 3, dc: 15, targets: [{ id: "a" }] };
  assert.throws(() => castAreaSpell({ ...ok, slotLevel: 2 }, dice([10], 1)), /slot-level/);
  assert.throws(() => castAreaSpell({ ...ok, dc: undefined }, dice([10], 1)), /save-dc/);
  assert.throws(() => castAreaSpell({ ...ok, targets: [] }, dice([10], 1)), /no-targets/);
  assert.throws(() => castAreaSpell({ ...ok, targets: [{ id: "a" }, { id: "a" }] }, dice([10], 1)), /duplicate-target/);
  assert.throws(() => castAreaSpell({ ...ok, targets: [{ id: "a", bonus: 2.5 }] }, dice([10], 1)), /save-bonus/);
});

test("half on a success rounds down and is shown; resistance halves again, vulnerability doubles", () => {
  assert.deepEqual(areaAmount(27, "fail", "none"), { base: 27, afterSave: 27, savedRoundedDown: false, amount: 27, roundedDown: false });
  assert.deepEqual(areaAmount(27, "success", "none"), { base: 27, afterSave: 13, savedRoundedDown: true, amount: 13, roundedDown: false });
  assert.deepEqual(areaAmount(28, "success", "none"), { base: 28, afterSave: 14, savedRoundedDown: false, amount: 14, roundedDown: false });
  assert.deepEqual(areaAmount(27, "success", "resistant"), { base: 27, afterSave: 13, savedRoundedDown: true, amount: 6, roundedDown: true });
  assert.equal(areaAmount(27, "fail", "resistant").amount, 13);
  assert.equal(areaAmount(27, "success", "vulnerable").amount, 26);
  assert.equal(areaAmount(27, "fail", "immune").amount, 0);
  assert.throws(() => areaAmount(27, "hit" as never, "none"), /outcome/);
});

test("resolveArea uses the rolled outcome unless the DM overrides it, and waits for a decision", () => {
  const fireball = areaSpell("5e-2024", "Fireball")!;
  const cast = castAreaSpell({ spell: fireball, slotLevel: 3, dc: 14, targets: [
    { id: "a", bonus: 0 }, { id: "b", bonus: 0 }, { id: "c" },
  ] }, dice([5, 18], 3)); // total 24; a fails, b succeeds, c undecided
  const rows = resolveArea(cast, {
    b: { outcome: "fail" },                          // DM override: b failed after all
    a: { modifier: "resistant" },
  });
  assert.deepEqual(rows.map(r => [r.id, r.outcome, r.overridden, r.amount]), [
    ["a", "fail", false, 12], ["b", "fail", true, 24], ["c", undefined, false, undefined],
  ]);
  const decided = resolveArea(cast, { c: { outcome: "success" } });
  assert.deepEqual(decided.map(r => r.amount), [24, 12, 12]);
});

test("areaHits sends one batch: only targets with tracked HP and damage, each once", () => {
  assert.deepEqual(areaHits([
    { id: "a", hp: 10, amount: 12 },
    { id: "b", hp: undefined, amount: 6 },  // no HP: stays manual
    { id: "c", hp: 5, amount: 0 },          // immune / no damage: nothing to write
    { id: "d", hp: 0, amount: 6 },          // at 0 HP still receives the hit (death saves)
  ]), [{ id: "a", amount: 12 }, { id: "d", amount: 6 }]);
  assert.throws(() => areaHits([{ id: "a", hp: 3, amount: undefined }]), /undecided/);
  assert.throws(() => areaHits([{ id: "a", hp: 3, amount: 2 }, { id: "a", hp: 3, amount: 2 }]), /duplicate-target/);
});

test("planApply blocks the whole batch when a tracked target vanished or lost its HP after the roll", () => {
  const rows = [{ id: "a", amount: 10 }, { id: "b", amount: 5 }, { id: "c", amount: 7 }];
  const tracked = ["a", "b"]; // c had no HP when the spell was rolled
  // Unchanged roster: a and b are hit; c stays manual even though it has HP now.
  assert.deepEqual(planApply(rows, tracked, [{ id: "a", hp: 20 }, { id: "b", hp: 3 }, { id: "c", hp: 9 }]),
    { ok: true, hits: [{ id: "a", amount: 10 }, { id: "b", amount: 5 }] });
  // b left the tracker: nothing is applied, b is named.
  assert.deepEqual(planApply(rows, tracked, [{ id: "a", hp: 20 }, { id: "c" }]),
    { ok: false, reason: "roster-changed", ids: ["b"] });
  // a lost its HP field: blocked as well.
  assert.deepEqual(planApply(rows, tracked, [{ id: "a" }, { id: "b", hp: 3 }]),
    { ok: false, reason: "roster-changed", ids: ["a"] });
  // An undecided tracked target blocks too.
  assert.deepEqual(planApply([{ id: "a", amount: undefined }], ["a"], [{ id: "a", hp: 4 }]),
    { ok: false, reason: "undecided", ids: ["a"] });
  // Only immune or zero results: nothing to send.
  assert.deepEqual(planApply([{ id: "a", amount: 0 }], ["a"], [{ id: "a", hp: 4 }]), { ok: true, hits: [] });
});

test("roll bus results: one damage roll and one save roll per rolled target", () => {
  const fireball = areaSpell("5e-2014", "Fireball")!;
  const cast = castAreaSpell({ spell: fireball, slotLevel: 3, dc: 15, targets: [
    { id: "a", bonus: 2, mode: "disadvantage" }, { id: "b" }, { id: "c", bonus: 1, autoFail: true },
  ] }, dice([17, 6], 2));
  const dmg = areaDamageRollResult(cast);
  assert.equal(dmg.expression, "8d6");
  assert.equal(dmg.total, 16);
  assert.equal(dmg.rolls.length, 8);
  const saves = saveRollResults(cast);
  assert.deepEqual(saves.map(s => s.id), ["a"]);
  assert.equal(saves[0].result.expression, "1d20+2");
  assert.equal(saves[0].result.mode, "dis");
  assert.equal(saves[0].result.total, 8);
  assert.deepEqual(saves[0].result.rolls.map(r => [r.value, r.kept]), [[17, false], [6, true]]);
});
