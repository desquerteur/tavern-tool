import test from "node:test";
import assert from "node:assert/strict";
import { getRules, loadRules } from "../src/rules/index.ts";
import { limitedUses, longRestUses, shortRestUses } from "../src/rules/classResources.ts";
import { hitDiceRecovery, multiclassResources } from "../src/rules/multiclassRecovery.ts";

const old = await loadRules("5e-2014");
const revised = getRules("5e-2024");
const track = (className: string, level = 1) => ({ className, level });
const sheet = {
  ruleset: revised.id, species: "Orc",
  abilities: { str: 14, dex: 14, con: 12, int: 14, wis: 14, cha: 16 },
};

test("a single track matches the existing resource lists and both rest contracts", () => {
  for (const rules of [old, revised]) for (const cls of rules.classes) for (let level = 1; level <= 20; level++) {
    const row = track(cls.name, level);
    const c = { ...sheet, ...row, ruleset: rules.id };
    const uses = limitedUses(c);
    const full = { ...c, usesUsed: Object.fromEntries(uses.map(u => [u.key, u.max])) };
    assert.deepEqual(multiclassResources(full, [row]), {
      uses, shortRest: shortRestUses(full), longRest: longRestUses(full),
    });
  }
});

test("2014: Channel Divinity grants effects but not another use; daily and unrelated counters survive", () => {
  const usesUsed = Object.freeze({ "Channel Divinity": 2, "Arcane Recovery": 1, "Lay on Hands": 10, custom: 3 });
  const tracks = [track("Paladin", 4), track("Cleric", 6), track("Wizard")];
  for (const order of [tracks, [...tracks].reverse()]) {
    const result = multiclassResources({ ...sheet, ruleset: old.id, usesUsed }, order);
    assert.deepEqual(result.uses.filter(u => u.key === "Channel Divinity").map(u => u.max), [2]);
    assert.deepEqual(result.shortRest, { "Channel Divinity": 0 });
    assert.deepEqual(result.longRest, { "Arcane Recovery": 1, custom: 3 });
  }
});

test("2024: separate Channel Divinity pools stay stable even if the starter unlocks it later", () => {
  for (const [first, second] of [["Cleric", "Paladin"], ["Paladin", "Cleric"]]) {
    const extra = "Channel Divinity:" + second;
    const early = multiclassResources(sheet, [track(first), track(second, 3)]);
    assert.deepEqual(early.uses.filter(u => u.name.includes("Channel Divinity")).map(u => u.key), [extra]);
    const usesUsed = { "Channel Divinity": 2, [extra]: 3, "Magic Initiate": 1, "lr:circle-slots": 1, custom: 1 };
    const result = multiclassResources({ ...sheet, usesUsed }, [track(first, 3), track(second, 11)]);
    const pools = result.uses.filter(u => u.name.includes("Channel Divinity"));
    assert.deepEqual(pools.map(u => [u.key, u.max]), [["Channel Divinity", 2], [extra, 3]]);
    assert.notEqual(pools[0].name, pools[1].name);
    assert.deepEqual(result.shortRest, { "Channel Divinity": 1, [extra]: 2 });
    assert.deepEqual(result.longRest, { custom: 1 });
  }
});

test("class counters use class level; species uses total proficiency exactly once", () => {
  const tracks = [track("Fighter", 2), track("Barbarian", 3), track("Bard", 4)];
  const usesUsed = { "Second Wind": 2, "Action Surge": 1, Rage: 3, "Bardic Inspiration": 3, "Adrenaline Rush": 4 };
  const result = multiclassResources({ ...sheet, usesUsed }, tracks);
  assert.deepEqual(result.uses.map(u => [u.key, u.max]), Object.entries({ ...usesUsed, "Relentless Endurance": 1 }));
  assert.deepEqual(result.shortRest, { "Second Wind": 1, "Action Surge": 0, Rage: 2, "Adrenaline Rush": 0 });
  assert.deepEqual(result.longRest, {});
  assert.throws(() => multiclassResources(sheet, [track("Fighter"), track("Fighter")]));
});

const mixed = [track("Fighter", 3), track("Wizard"), track("Paladin")];
test("legacy spent dice stay with the starter; spending consumes only the chosen die size", () => {
  const state = hitDiceRecovery(old, mixed, 3);
  assert.deepEqual(state.pools, { 10: 4, 6: 1 });
  assert.deepEqual(state.spent, { 10: 3, 6: 0 });
  assert.deepEqual(state.spend(6), { 10: 3, 6: 1 });
  assert.deepEqual(state.spend(10), { 10: 4, 6: 0 });
  assert.throws(() => state.spend(8));
  assert.throws(() => hitDiceRecovery(old, mixed, state.spend(6)).spend(6));
  assert.throws(() => hitDiceRecovery(old, mixed, 4));
});

test("half recovery has one shared budget; the player picks sizes when the allocation matters", () => {
  const spent = Object.freeze({ 10: 3, 6: 1 });
  for (const state of [hitDiceRecovery(old, mixed, spent), hitDiceRecovery(revised, mixed, spent, "half")]) {
    assert.equal(state.recoverable, 2);
    assert.equal(state.needsChoice, true);
    assert.throws(() => state.recover());
    assert.deepEqual(state.recover({ 10: 2 }), { 10: 1, 6: 1 });
    assert.deepEqual(state.recover({ 10: 1, 6: 1 }), { 10: 2, 6: 0 });
    for (const invalid of [{ 6: 2 }, { 10: 3 }, { 10: 1 }, { 8: 2 }, { 10: 1.5, 6: 0.5 }]) {
      assert.throws(() => state.recover(invalid));
    }
  }
  for (const state of [hitDiceRecovery(revised, mixed, spent), hitDiceRecovery(old, mixed, spent, "all")]) {
    assert.equal(state.needsChoice, false);
    assert.deepEqual(state.recover(), { 10: 0, 6: 0 });
  }
});

test("no prompt for forced allocations; one-die minimum and invalid spent data", () => {
  assert.deepEqual(hitDiceRecovery(old, [track("Wizard")], 1).recover(), { 6: 0 });
  assert.deepEqual(hitDiceRecovery(old, mixed, 3).recover(), { 10: 1, 6: 0 });
  assert.deepEqual(hitDiceRecovery(old, mixed, { 10: 1, 6: 1 }).recover(), { 10: 0, 6: 0 });
  assert.deepEqual(hitDiceRecovery(old, mixed).recover(), { 10: 0, 6: 0 });
  for (const bad of [-1, 0.5, { 6: 2 }, { 8: 1 }, { 10: -1 }, { 6: 0.5 }]) {
    assert.throws(() => hitDiceRecovery(old, mixed, bad));
  }
});
