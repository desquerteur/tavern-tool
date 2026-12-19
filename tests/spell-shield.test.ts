import "./ts-hooks.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { castDamageSpell, damageSpell, spellApplyPlan, type CastResult, type Rng } from "../src/lib/spellDamage.ts";
import { groupDamageResult } from "../src/lib/groupDamage.ts";
import { effectiveAc } from "../src/rules/reactions.ts";
import type { Combatant } from "../src/lib/types.ts";

// Shield (SRD 5.1 / SRD 5.2.1, CC-BY-4.0) raises AC by 5 until the start of the caster's next turn,
// including against the triggering attack. A spell attack roll is never rerolled: the panel compares
// the existing total with the latest effective AC and the DM confirms the outcome again.

const queue = (d20s: number[], dmg: number): Rng => (sides) => {
  if (sides !== 20) return dmg;
  const v = d20s.shift();
  if (v === undefined) throw new Error("unexpected d20");
  return v;
};
const fire = damageSpell("5e-2024", "Fire Bolt")!;
const bolt = (d20: number, targetAc?: number, dmg = 6): CastResult =>
  castDamageSpell({ spell: fire, casterLevel: 1, attackBonus: 5, ...(targetAc !== undefined && { targetAc }), mode: "normal" }, queue([d20], dmg));

test("attack spell: unchanged AC keeps the rolled outcome and guards the transaction with that AC", () => {
  const r = bolt(12, 15); // 17 vs 15
  const plan = spellApplyPlan(r, { target: { ac: 15, hp: 20 } });
  assert.equal(plan.rolledAc, 15);
  assert.equal(plan.currentAc, 15);
  assert.equal(plan.acChanged, false);
  assert.equal(plan.review, false);
  assert.equal(plan.suggested, "hit");
  assert.equal(plan.outcome, "hit");
  assert.equal(plan.amount, 6);
  assert.equal(plan.blocked, undefined);
  assert.deepEqual(plan.guard, { expectedAc: 15 });
});

test("Shield after the roll: same total against the new AC, the DM has to confirm again, nothing is rerolled", () => {
  const r = bolt(12, 15); // 17
  const before = JSON.stringify(r);
  const plan = spellApplyPlan(r, { target: { ac: 20, hp: 20 } });
  assert.equal(plan.acChanged, true);
  assert.equal(plan.review, true);
  assert.equal(plan.suggested, "miss"); // 17 < 20
  assert.equal(plan.outcome, undefined);
  assert.equal(plan.amount, undefined);
  assert.equal(plan.blocked, "review");
  assert.equal(JSON.stringify(r), before, "the roll is untouched");

  // A fresh choice against the current AC unlocks the apply, with the new AC as guard.
  const confirmed = spellApplyPlan(r, { target: { ac: 20, hp: 20 }, choice: { value: "miss", ac: 20 } });
  assert.deepEqual([confirmed.review, confirmed.outcome, confirmed.amount, confirmed.blocked], [false, "miss", 0, undefined]);
  assert.deepEqual(confirmed.guard, { expectedAc: 20 });
  // The DM may still rule a hit (e.g. the Shield came too late at the table).
  const ruled = spellApplyPlan(r, { target: { ac: 20, hp: 20 }, choice: { value: "hit", ac: 20 } });
  assert.deepEqual([ruled.outcome, ruled.amount], ["hit", 6]);
});

test("an earlier DM override does not survive an AC change, and reverting the AC needs a new look too", () => {
  const r = bolt(8, 15); // 13 vs 15: rolled miss
  const override = { value: "hit" as const, ac: 15 };
  assert.equal(spellApplyPlan(r, { target: { ac: 15, hp: 9 }, choice: override }).outcome, "hit");
  const shielded = spellApplyPlan(r, { target: { ac: 20, hp: 9 }, choice: override });
  assert.deepEqual([shielded.review, shielded.outcome, shielded.blocked], [true, undefined, "review"]);
  // Chosen during Shield, Shield ends: the choice was made for AC 20, so it is reviewed again.
  const back = spellApplyPlan(r, { target: { ac: 15, hp: 9 }, choice: { value: "miss", ac: 20 } });
  assert.deepEqual([back.review, back.outcome], [true, undefined]);
  // Without any choice the AC simply returning to the rolled one restores the rolled outcome.
  assert.deepEqual([spellApplyPlan(r, { target: { ac: 15, hp: 9 } }).outcome, spellApplyPlan(r, { target: { ac: 15, hp: 9 } }).review], ["miss", false]);
});

test("natural 20 and 1 hold as suggestions, but an AC change still asks the DM", () => {
  const crit = bolt(20, 15, 4); // doubled dice: 2d10 → 8
  const p = spellApplyPlan(crit, { target: { ac: 20, hp: 30 } });
  assert.deepEqual([p.suggested, p.outcome, p.review], ["hit", undefined, true]);
  assert.equal(spellApplyPlan(crit, { target: { ac: 20, hp: 30 }, choice: { value: "hit", ac: 20 } }).amount, 8);
  const fumble = spellApplyPlan(bolt(1, 15), { target: { ac: 10, hp: 30 } });
  assert.deepEqual([fumble.suggested, fumble.review], ["miss", true]);
});

test("unknown AC: becoming known (or unknown) counts as a change; unknown on both sides stays the DM's call", () => {
  const blind = bolt(12); // no AC at roll time
  const open = spellApplyPlan(blind, { target: { hp: 10 } });
  assert.deepEqual([open.acChanged, open.review, open.suggested, open.outcome, open.blocked], [false, false, undefined, undefined, "outcome"]);
  assert.ok(open.guard && "expectedAc" in open.guard && open.guard.expectedAc === undefined);
  const chosen = spellApplyPlan(blind, { target: { hp: 10 }, choice: { value: "hit", ac: undefined } });
  assert.deepEqual([chosen.outcome, chosen.amount, chosen.blocked], ["hit", 6, undefined]);
  // AC entered later: the earlier choice (made without AC) is reviewed against AC 18.
  const known = spellApplyPlan(blind, { target: { ac: 18, hp: 10 }, choice: { value: "hit", ac: undefined } });
  assert.deepEqual([known.acChanged, known.review, known.suggested, known.outcome], [true, true, "miss", undefined]);
  // AC removed after a roll against 15.
  const removed = spellApplyPlan(bolt(12, 15), { target: { hp: 10 } });
  assert.deepEqual([removed.acChanged, removed.review, removed.suggested, removed.outcome, removed.currentAc], [true, true, undefined, undefined, undefined]);
});

test("save spells never look at AC and carry no AC guard", () => {
  const flame = damageSpell("5e-2024", "Sacred Flame")!;
  const r = castDamageSpell({ spell: flame, casterLevel: 1, saveDc: 13, saveBonus: 1 }, queue([5], 4)); // 6 vs 13: fail
  const p = spellApplyPlan(r, { target: { ac: 25, hp: 10 } });
  assert.deepEqual([p.acChanged, p.review, p.outcome, p.amount, p.blocked], [false, false, "fail", 4, undefined]);
  assert.equal(p.guard, undefined);
  assert.equal(p.rolledAc, undefined);
  // A DM override of a save holds whatever the AC does; the half-damage rule still applies.
  const wounds = damageSpell("5e-2024", "Inflict Wounds")!;
  const w = castDamageSpell({ spell: wounds, slotLevel: 1, saveDc: 13, saveBonus: 0 }, queue([2], 5)); // 2d10 = 10
  assert.equal(spellApplyPlan(w, { target: { ac: 12, hp: 20 }, choice: { value: "success", ac: 99 } }).amount, 5);
  // Without a save bonus the DM decides.
  const open = castDamageSpell({ spell: flame, casterLevel: 1, saveDc: 13 }, queue([], 4));
  assert.equal(spellApplyPlan(open, { target: { hp: 10 } }).blocked, "outcome");
});

test("modifier, missing target, missing HP and invalid choices", () => {
  const r = bolt(12, 15, 7);
  assert.equal(spellApplyPlan(r, { target: { ac: 15, hp: 9 }, modifier: "resistant" }).amount, 3);
  const gone = spellApplyPlan(r, {});
  assert.equal(gone.blocked, "no-target");
  assert.equal(gone.review, false, "a removed target is reported as such, not as an AC change");
  assert.equal(spellApplyPlan(r, { target: { ac: 15 } }).blocked, "no-hp");
  // A save outcome on an attack spell is ignored rather than trusted: the roll's own outcome stands,
  // and with an AC change it is still reviewed.
  const wrong = spellApplyPlan(r, { target: { ac: 15, hp: 9 }, choice: { value: "fail", ac: 15 } });
  assert.deepEqual([wrong.outcome, wrong.amount, wrong.blocked], ["hit", 7, undefined]);
  assert.equal(spellApplyPlan(r, { target: { ac: 20, hp: 9 }, choice: { value: "fail", ac: 20 } }).blocked, "review");
});

test("the guard blocks a stale apply in the transaction when Shield lands after the DM confirmed", () => {
  const scout = { id: "s1", name: "Scout", initiative: 12, hp: 16, maxHp: 16, ac: 13, isPlayer: true, conditions: [] } as Combatant;
  const r = castDamageSpell({ spell: fire, casterLevel: 1, attackBonus: 5, targetAc: effectiveAc(scout) }, queue([10], 5)); // 15 vs 13
  const plan = spellApplyPlan(r, { target: { ac: effectiveAc(scout), hp: scout.hp } });
  assert.equal(plan.outcome, "hit");
  const hit = { id: scout.id, amount: plan.amount!, ...plan.guard! };
  // Latest snapshot without Shield: applied once.
  const ok = groupDamageResult({ round: 1, turn: 0, combatants: [scout] }, [hit], "5e-2024", true);
  assert.equal(ok.encounter.combatants[0].hp, 11);
  // Latest snapshot with Shield (+5): the transaction refuses, nothing is written.
  const shielded = { ...scout, reaction: { used: true, round: 1, effects: [{ id: "shield", bonus: 5, ends: "turn" }] } } as Combatant;
  assert.equal(effectiveAc(shielded), 18);
  assert.throws(() => groupDamageResult({ round: 1, turn: 0, combatants: [shielded] }, [hit], "5e-2024", true),
    /Armor Class changed|Rüstungsklasse hat sich geändert/);
  // Unknown AC confirmed as unknown: an AC set in between blocks as well.
  const blind = castDamageSpell({ spell: fire, casterLevel: 1, attackBonus: 5 }, queue([10], 5));
  const noAc = { ...scout, ac: undefined };
  const blindPlan = spellApplyPlan(blind, { target: { hp: 16 }, choice: { value: "hit", ac: undefined } });
  const blindHit = { id: scout.id, amount: blindPlan.amount!, ...blindPlan.guard! };
  assert.equal(groupDamageResult({ round: 1, turn: 0, combatants: [noAc] }, [blindHit], "5e-2024", true).encounter.combatants[0].hp, 11);
  assert.throws(() => groupDamageResult({ round: 1, turn: 0, combatants: [scout] }, [blindHit], "5e-2024", true));
});
