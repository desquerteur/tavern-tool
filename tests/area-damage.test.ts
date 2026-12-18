import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AREA_SPELLS, areaSpell, areaDice, saveSuggestion, castAreaSpell, areaAmount, resolveArea, areaHits,
  saveRollResults, areaDamageRollResult, planApply, type Rng,
} from "../src/lib/areaDamage.ts";

/** Deterministic dice: a d20 shows the next value of `d20s` (cycling), every damage die shows `dmg`. */
const dice = (d20s: number[], dmg: number): Rng => {
  let i = 0;
  return (sides) => (sides === 20 ? d20s[i++ % d20s.length] : dmg);
};
const load = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as
  { name: string; level: number; description: string; higherLevels?: string; save?: string }[];
const SRD = { "5e-2014": load("../src/data/srd51/spells.json"), "5e-2024": load("../src/data/spells.json") } as const;

test("Fireball and Lightning Bolt match the repository's open SRD text in both rulesets", () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    assert.deepEqual(AREA_SPELLS[ruleset].map(s => s.name), ["Fireball", "Lightning Bolt"]);
    for (const s of AREA_SPELLS[ruleset]) {
      const src = SRD[ruleset].find(x => x.name === s.name);
      assert.ok(src, `${ruleset} ${s.name}`);
      assert.equal(src.level, s.level);
      assert.equal(src.save, s.save);
      const text = src.description.toLowerCase();
      assert.ok(text.includes(`${s.dice}d${s.sides} ${s.type}`), `${ruleset} ${s.name} damage`);
      assert.ok(text.includes("dexterity saving throw"), `${ruleset} ${s.name} save`);
      assert.ok(text.includes("half as much damage"), `${ruleset} ${s.name} half`);
      assert.ok((src.higherLevels ?? "").toLowerCase().includes(`${s.perSlot}d${s.sides} for each`), `${ruleset} ${s.name} scaling`);
    }
  }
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
