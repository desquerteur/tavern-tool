import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { reconcile, type Encounter } from "../src/lib/initiativeSync.ts";
import { setAll } from "../src/lib/automation.ts";

const player = { id: "p", name: "Scout", hp: 8, initiative: 8, isPlayer: true, conditions: [] };
const shown: Encounter = { round: 1, turn: 0, combatants: [player] };
const damage = (s: Encounter) => ({ ...s, combatants: s.combatants.map(c => ({ ...c, hp: c.hp! - 2 })) });
const policy = { ruleset: "5e-2024" as const, automation: setAll(true) };

test("retry uses current HP and preserves another player's reaction", () => {
  const reaction = { used: true, effects: [] };
  const latest = { ...shown, combatants: [{ ...player, hp: 6, reaction }] };
  const result = reconcile(latest, {}, policy, damage);
  assert.deepEqual(result.combatants[0], { ...player, hp: 4, reaction });
  assert.equal(latest.combatants[0].hp, 6);
});
test("policy and edition changes invalidate pending tracker actions", () => {
  for (const settings of [{ automation: setAll(false) }, { ruleset: "5e-2014" }, { automation: { overrides: { conditions: false } } }]) {
    assert.throws(() => reconcile(shown, settings, policy, damage));
  }
  assert.equal(reconcile(shown, {}, policy, damage).combatants[0].hp, 6);
});
test("a stale turn advance cannot skip a player or apply the prior round's reaction", () => {
  for (const change of [{ round: 2 }, { combatants: [{ ...player, id: "other" }] }]) {
    assert.throws(() => reconcile({ ...shown, ...change }, {}, policy, damage, shown));
  }
  assert.equal(reconcile(shown, {}, policy, damage, shown).round, 1);
});

test("group damage reconciles all targets on one snapshot or saves none", async () => {
  const { applyGroupDamage } = await import("../src/lib/groupDamage.ts");
  const targets = [{ id: "p", amount: 4 }, { id: "m", amount: 2 }];
  const apply = (s: Encounter) => applyGroupDamage(s, targets, policy.ruleset, true);
  const latest = { ...shown, combatants: [
    { ...player, hp: 4 }, { ...player, id: "m", name: "Scout", hp: 7, isPlayer: false },
  ] };
  for (const key of ["damage", "conditions", "monsters"]) {
    assert.throws(() => reconcile(latest, { automation: { overrides: { [key]: false } } }, policy, apply));
  }
  assert.throws(() => reconcile(shown, {}, policy, apply));
  assert.equal(shown.combatants[0].hp, 8);
  const next = reconcile(latest, {}, policy, apply);
  assert.deepEqual(next.combatants.map(c => c.hp), [0, 5]);
  assert(next.combatants[0].conditions.includes("Unconscious"));
  assert.deepEqual(latest.combatants.map(c => c.hp), [4, 7]);
});

test("Shield cast during a monster damage write invalidates the displayed hit, not the next confirmation", async () => {
  const { applyGroupDamage } = await import("../src/lib/groupDamage.ts");
  const { castShield } = await import("../src/rules/reactions.ts");
  const shielded = castShield({ ...player, ac: 14 }, { round: 1, mode: "auto" });
  const latest = { ...shown, combatants: [shielded] };
  const attack = (expectedAc: number) => applyGroupDamage(latest, [{ id: "p", amount: 4, expectedAc }], "5e-2024", true);
  assert.throws(() => attack(14));
  assert.equal(attack(19).combatants[0].hp, 4);
  assert.equal(latest.combatants[0].hp, 8);
});
