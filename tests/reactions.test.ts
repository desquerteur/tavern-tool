import test from "node:test";
import assert from "node:assert/strict";
import { setAll, setArea } from "../src/lib/automation.ts";
import {
  reactionMode, reactionOf, effectiveAc, shieldRule, shieldVerdict, castShield, markReaction, resetReaction,
  endEffect, startTurn, shieldSlots, spendShieldSlot, listsShield,
} from "../src/rules/reactions.ts";
import type { ReactionCombatant as Combatant } from "../src/rules/reactions.ts";

const mage = (extra: Partial<Combatant> = {}): Combatant =>
  ({ id: "m", name: "Mage", initiative: 12, ac: 12, hp: 9, maxHp: 9, isPlayer: true, conditions: [], ...extra });

test("solo is automatic, a loading or switched campaign is pending, the DM policy decides otherwise", () => {
  assert.equal(reactionMode(undefined, undefined, undefined), "auto");
  assert.equal(reactionMode(null, "x", setAll(false)), "auto");
  assert.equal(reactionMode("a", undefined, undefined), "pending");
  assert.equal(reactionMode("a", "b", setAll(true)), "pending");
  // Legacy campaign without a policy: maximum automation.
  assert.equal(reactionMode("a", "a", undefined), "auto");
  assert.equal(reactionMode("a", "a", setAll(false)), "manual");
  assert.equal(reactionMode("a", "a", setArea(setAll(false), "reactions", true)), "auto");
  assert.equal(reactionMode("a", "a", setArea(undefined, "reactions", false)), "manual");
});

test("both editions: +5 AC until the start of the caster's next turn, level 1+ slot", () => {
  for (const ed of ["5e-2014", "5e-2024"] as const) {
    const r = shieldRule(ed);
    assert.equal(r.bonus, 5);
    assert.equal(r.minSlot, 1);
    assert.match(r.srd, ed === "5e-2014" ? /SRD 5\.1/ : /SRD 5\.2/);
  }
  assert.notEqual(shieldRule("5e-2014").trigger("en"), shieldRule("5e-2024").trigger("en"));
  assert.match(shieldRule(undefined).srd, /SRD 5\.2/);
});

test("verdict: Shield turns a hit into a miss only below AC + 5 and never against a critical hit", () => {
  assert.equal(shieldVerdict({ attack: 11, ac: 12 }), "not-hit");
  assert.equal(shieldVerdict({ attack: 12, ac: 12 }), "miss");
  assert.equal(shieldVerdict({ attack: 16, ac: 12 }), "miss");
  assert.equal(shieldVerdict({ attack: 17, ac: 12 }), "still-hit");
  assert.equal(shieldVerdict({ attack: 14, ac: 12, critical: true }), "still-hit");
  assert.equal(shieldVerdict({ attack: Number.NaN, ac: 12 }), "unknown");
  assert.equal(shieldVerdict({ attack: 14, ac: undefined }), "unknown");
});

test("casting Shield spends the reaction and raises AC; a second reaction is refused", () => {
  const before = Object.freeze(mage());
  const after = castShield(before, { round: 2, mode: "auto" });
  assert.equal(effectiveAc(before), 12);
  assert.equal(effectiveAc(after), 17);
  assert.equal(reactionOf(after).used, true);
  assert.equal(reactionOf(after).round, 2);
  assert.equal(before.reaction, undefined);
  assert.throws(() => castShield(after, { round: 2, mode: "auto" }), /Reaktion|reaction/);
  assert.throws(() => castShield(mage(), { round: 1, mode: "pending" }), /Kampagne|campaign/);
  assert.equal(effectiveAc(mage({ ac: undefined })), undefined);
  // JSON round trip (Firestore) keeps the effect.
  assert.equal(effectiveAc(JSON.parse(JSON.stringify(after))), 17);
});

test("auto mode ends Shield and restores the reaction at the start of the caster's own turn only", () => {
  const shielded = castShield(mage(), { round: 1, mode: "auto" });
  const fresh = startTurn(shielded, "auto");
  assert.equal(effectiveAc(fresh), 12);
  assert.equal(reactionOf(fresh).used, false);
  // Manual and pending never clear anything by themselves.
  assert.equal(effectiveAc(startTurn(shielded, "manual")), 17);
  assert.equal(effectiveAc(startTurn(shielded, "pending")), 17);
  assert.equal(startTurn(mage(), "auto").reaction, undefined);
});

test("manual Shield stays until removed; other reactions and resets are always available", () => {
  const manual = castShield(mage(), { round: 3, mode: "manual" });
  assert.equal(effectiveAc(startTurn(manual, "auto")), 17);
  assert.equal(effectiveAc(endEffect(manual, "shield")), 12);
  const other = markReaction(mage(), 1);
  assert.equal(reactionOf(other).used, true);
  assert.equal(effectiveAc(other), 12);
  assert.throws(() => markReaction(other, 1), /Reaktion|reaction/);
  assert.equal(reactionOf(resetReaction(manual)).used, false);
  assert.equal(effectiveAc(resetReaction(manual)), 17);
});

test("corrupt reaction data reads as unused without effects", () => {
  for (const bad of [null, 5, "x", { used: "yes", effects: [{ id: "shield", bonus: "5" }] }, { effects: {} }]) {
    const c = { ...mage(), reaction: bad } as unknown as Combatant;
    assert.deepEqual(reactionOf(c), { used: false, effects: [] });
    assert.equal(effectiveAc(c), 12);
  }
  // Absurd bonuses are not trusted.
  const huge = { ...mage(), reaction: { used: true, effects: [{ id: "shield", bonus: 500, ends: "turn" }] } } as unknown as Combatant;
  assert.equal(effectiveAc(huge), 12);
});

test("slots: lowest free level 1+ slot first, pact slots count, nothing free means no Shield", () => {
  const rows = [
    { key: "1", label: "Level 1", spellLevel: 1, total: 2 },
    { key: "2", label: "Level 2", spellLevel: 2, total: 1 },
    { key: "pact", label: "Pact", spellLevel: 1, total: 1 },
  ];
  assert.deepEqual(shieldSlots(rows, { "1": 2 }).map(s => s.key), ["pact", "2"]);
  assert.deepEqual(shieldSlots(rows, {})[0], { key: "1", spellLevel: 1, left: 2 });
  assert.deepEqual(shieldSlots(rows, { "1": 2, "2": 1, pact: 1 }), []);
  const used = Object.freeze({ "1": 1 });
  assert.deepEqual(spendShieldSlot(rows, used, "1"), { "1": 2 });
  assert.deepEqual(used, { "1": 1 });
  assert.deepEqual(spendShieldSlot(rows, undefined, "pact"), { pact: 1 });
  assert.throws(() => spendShieldSlot(rows, { "2": 1 }, "2"), /Zauberplatz|slot/);
  assert.throws(() => spendShieldSlot(rows, {}, "9"), /Zauberplatz|slot/);
});

test("listsShield finds Shield among known, prepared and Magic Initiate spells", () => {
  assert.equal(listsShield({ spells: ["Shield"] }), true);
  assert.equal(listsShield({ spells: [], preparedSpells: ["Shield"] }), true);
  assert.equal(listsShield({ spells: ["Magic Missile"], magicInitiate: { spell: "Shield" } } as never), true);
  assert.equal(listsShield({ spells: ["Shield of Faith"] }), false);
  assert.equal(listsShield({ spells: undefined } as never), false);
});
