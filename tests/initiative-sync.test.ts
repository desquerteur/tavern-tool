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
