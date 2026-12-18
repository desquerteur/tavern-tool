import test from "node:test";
import assert from "node:assert/strict";
import { setAll, setArea } from "../src/lib/automation.ts";
import {
  reactionMode, reactionOf, effectiveAc, shieldRule, shieldVerdict, castShield, markReaction, resetReaction,
  endEffect, startTurn, startTurnOnce, shieldSlots, spendShieldSlot, listsShield,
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

test("Previous then Next into a turn that already started this round keeps a Shield cast after it", () => {
  // Round 2: the mage's turn starts, then the mage casts Shield during a later combatant's turn.
  const started = startTurnOnce(mage(), "auto", 2);
  const shielded = castShield(started, { round: 2, mode: "auto" });
  // The DM steps back past the mage's turn into round 1 and forward again into the mage's round-2 turn.
  const again = startTurnOnce(shielded, "auto", 2);
  assert.equal(effectiveAc(again), 17);
  assert.equal(reactionOf(again).used, true);
  // Stepping back over a whole round and forward through it changes nothing either.
  assert.equal(effectiveAc(startTurnOnce(shielded, "auto", 1)), 17);
  // The real next turn ends Shield and restores the reaction.
  const next = startTurnOnce(again, "auto", 3);
  assert.equal(effectiveAc(next), 12);
  assert.equal(reactionOf(next).used, false);
  assert.equal(effectiveAc(startTurnOnce(castShield(next, { round: 3, mode: "auto" }), "auto", 3)), 17);
});

test("Previous then Next does not refresh another reaction used after the turn started", () => {
  const opportunity = markReaction(startTurnOnce(mage(), "auto", 4), 4);
  assert.equal(reactionOf(startTurnOnce(opportunity, "auto", 4)).used, true);
  assert.equal(reactionOf(startTurnOnce(opportunity, "auto", 5)).used, false);
});

test("a reaction used during the owner's own turn lasts until the owner's next turn, with no extra context", () => {
  const ownTurn = castShield(startTurnOnce(mage(), "auto", 2), { round: 2, mode: "auto" });
  assert.equal(effectiveAc(startTurnOnce(ownTurn, "auto", 2)), 17);
  assert.equal(effectiveAc(startTurnOnce(ownTurn, "auto", 3)), 12);
});

test("first turn: a reaction used before the combatant's first turn ends when that turn starts", () => {
  // The combatant at the top of round 1 never gets a forward step into round 1; its first start is round 2.
  const top = castShield(mage(), { round: 1, mode: "auto" });
  assert.equal(effectiveAc(startTurnOnce(top, "auto", 2)), 12);
  // A later combatant shields during round 1 before its own first turn: that turn still ends Shield.
  const later = castShield(mage(), { round: 1, mode: "auto" });
  assert.equal(effectiveAc(startTurnOnce(later, "auto", 1)), 12);
  // A combatant without any reaction data gets the marker, so a later reaction survives Previous/Next.
  const fresh = startTurnOnce(mage(), "auto", 1);
  assert.equal(reactionOf(startTurnOnce(markReaction(fresh, 1), "auto", 1)).used, true);
});

test("the turn marker survives every reaction change and a Firestore round trip", () => {
  const started = startTurnOnce(mage(), "auto", 2);
  const changes = [
    castShield(started, { round: 2, mode: "auto" }),
    markReaction(started, 2),
    resetReaction(castShield(started, { round: 2, mode: "auto" })),
    endEffect(castShield(started, { round: 2, mode: "auto" }), "shield"),
    startTurn(started, "auto"),
  ];
  for (const c of changes) {
    const shielded = reactionOf(c).used ? c : castShield(c, { round: 2, mode: "auto" });
    const back = JSON.parse(JSON.stringify(shielded)) as Combatant;
    assert.equal(reactionOf(startTurnOnce(back, "auto", 2)).used, true);
  }
});

test("manual and pending turn starts never clear anything; manual still records the start", () => {
  const manual = castShield(mage(), { round: 2, mode: "manual" });
  const started = startTurnOnce(manual, "manual", 3);
  assert.equal(effectiveAc(started), 17);
  assert.equal(reactionOf(started).used, true);
  // Switching the campaign to auto mid-round does not replay the start that already happened.
  assert.equal(reactionOf(startTurnOnce(started, "auto", 3)).used, true);
  // Manual effects stay in auto mode too.
  assert.equal(effectiveAc(startTurnOnce(started, "auto", 4)), 17);
  const autoShield = castShield(mage(), { round: 2, mode: "auto" });
  assert.equal(startTurnOnce(autoShield, "pending", 3), autoShield);
  assert.equal(effectiveAc(startTurnOnce(startTurnOnce(autoShield, "pending", 3), "auto", 3)), 12);
});

test("old data without a turn marker behaves like before: the forward step starts the turn", () => {
  const legacy = { ...mage(), reaction: { used: true, round: 2, effects: [{ id: "shield", bonus: 5, ends: "turn", round: 2 }] } } as Combatant;
  const fresh = startTurnOnce(legacy, "auto", 2);
  assert.equal(effectiveAc(fresh), 12);
  assert.equal(reactionOf(fresh).used, false);
  // Corrupt markers are ignored rather than trusted.
  for (const bad of ["2", 2.5, -1, null]) {
    const c = { ...legacy, reaction: { ...legacy.reaction!, turnRound: bad } } as unknown as Combatant;
    assert.equal(effectiveAc(startTurnOnce(c, "auto", 2)), 12);
  }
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
