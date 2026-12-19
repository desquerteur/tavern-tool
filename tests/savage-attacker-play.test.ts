import test from "node:test";
import assert from "node:assert/strict";
import { clearSavage, newSavageTurn, savageArmed, savageChoice, savageDefault, savageOf, setSavageArmed, setSavagePending,
  takeSavagePending, pickSavage, subscribeSavage, dropStaleSavage } from "../src/lib/savageAttackerPlay.ts";

const policy = (campaign: string | null, rolls: boolean) => JSON.stringify([campaign, rolls]);

test("campaign roll benefits offer Savage Attacker by default; solo and manual campaigns need an opt-in", () => {
  assert.equal(savageDefault({ campaignId: "c1", demo: false, rollBenefits: true }), true);
  assert.equal(savageDefault({ campaignId: "c1", demo: false, rollBenefits: false }), false);
  assert.equal(savageDefault({ campaignId: null, demo: false, rollBenefits: true }), false);
  assert.equal(savageDefault({ campaignId: "c1", demo: true, rollBenefits: true }), false);
});

test("a local opt-out or opt-in holds only for the policy it was made under", () => {
  const actor = "u/a1";
  clearSavage(actor);
  assert.equal(savageArmed(savageOf(actor), policy("c1", true), true), true);
  setSavageArmed(actor, policy("c1", true), false);
  assert.equal(savageArmed(savageOf(actor), policy("c1", true), true), false);
  // The DM turns roll benefits off: the old opt-out no longer applies, the new default (off) does.
  assert.equal(savageArmed(savageOf(actor), policy("c1", false), false), false);
  setSavageArmed(actor, policy("c1", false), true);
  assert.equal(savageArmed(savageOf(actor), policy("c1", false), false), true);
  // Back on: the manual opt-in is not carried over either.
  assert.equal(savageArmed(savageOf(actor), policy("c1", true), true), true);
  clearSavage(actor);
});

test("one use per turn until the player starts a new turn explicitly", () => {
  const actor = "u/a2";
  clearSavage(actor);
  const p = policy(null, true);
  setSavageArmed(actor, p, true);
  setSavagePending(actor, { draw: "d", label: "Longsword", min: 1, scope: "s" });
  assert.equal(savageOf(actor).used, true, "the use is consumed when the dice are drawn");
  assert.equal(savageArmed(savageOf(actor), p, false), false, "a pending draw cannot be drawn again");
  const taken = takeSavagePending(actor, "s");
  assert.equal(taken?.draw, "d");
  assert.equal(savageOf(actor).used, true);
  assert.equal(savageOf(actor).pending, undefined);
  assert.equal(takeSavagePending(actor, "s"), undefined, "a second commit cannot emit another event");
  assert.equal(savageArmed(savageOf(actor), p, false), false);
  setSavageArmed(actor, p, true);
  assert.equal(savageArmed(savageOf(actor), p, false), false, "arming is ignored once used");
  newSavageTurn(actor);
  assert.equal(savageOf(actor).used, false);
  assert.equal(savageArmed(savageOf(actor), p, false), false, "a solo opt-in is consumed by the hit");
  assert.equal(savageArmed(savageOf(actor), policy("c1", true), true), true);
  clearSavage(actor);
});

test("a new turn cannot discard a pending draw", () => {
  const actor = "u/a3";
  clearSavage(actor);
  setSavagePending(actor, { draw: 1, label: "Axe", min: 1, scope: "s" });
  newSavageTurn(actor);
  assert.equal(savageOf(actor).pending?.draw, 1);
  assert.equal(savageOf(actor).used, true);
  setSavagePending(actor, { draw: 2, label: "Axe", min: 1, scope: "s" });
  assert.equal(savageOf(actor).pending?.draw, 1, "a pending draw is never replaced");
  clearSavage(actor);
});

test("a used turn cannot draw again, even through a direct pending write", () => {
  const actor = "u/a5";
  clearSavage(actor);
  setSavagePending(actor, { draw: 1, label: "Axe", min: 1, scope: "s" });
  takeSavagePending(actor, "s");
  setSavagePending(actor, { draw: 2, label: "Axe", min: 1, scope: "s" });
  assert.equal(savageOf(actor).pending, undefined);
  assert.equal(savageOf(actor).used, true);
  clearSavage(actor);
});

test("a draw made under another campaign or viewer is dropped without an event and without restoring the use", () => {
  const actor = "u/a6";
  clearSavage(actor);
  setSavagePending(actor, { draw: 1, label: "Axe", min: 1, scope: "campaign-a|viewer-1" });
  assert.equal(takeSavagePending(actor, "campaign-b|viewer-1"), undefined);
  assert.equal(savageOf(actor).pending, undefined);
  assert.equal(savageOf(actor).used, true);
  setSavagePending(actor, { draw: 2, label: "Axe", min: 1, scope: "x" });
  dropStaleSavage(actor, "x");
  assert.equal(savageOf(actor).pending, undefined, "used turn blocks the second draw");
  newSavageTurn(actor);
  setSavagePending(actor, { draw: 3, label: "Axe", min: 1, scope: "x" });
  dropStaleSavage(actor, "x");
  assert.equal(savageOf(actor).pending?.draw, 3, "a matching scope keeps the draw");
  dropStaleSavage(actor, "y");
  assert.equal(savageOf(actor).pending, undefined);
  assert.equal(savageOf(actor).used, true);
  clearSavage(actor);
});

test("preselect the better set only with campaign roll benefits, an explicit pick always wins", () => {
  const actor = "u/a4";
  clearSavage(actor);
  setSavagePending(actor, { draw: 0, label: "Mace", min: 1, scope: "s" });
  assert.equal(savageChoice(savageOf(actor).pending!, 1, true), 1);
  assert.equal(savageChoice(savageOf(actor).pending!, 1, false), undefined);
  pickSavage(actor, 0);
  assert.equal(savageChoice(savageOf(actor).pending!, 1, true), 0);
  assert.equal(savageChoice(savageOf(actor).pending!, 1, false), 0);
  clearSavage(actor);
});

test("state is per actor and notifies subscribers", () => {
  let calls = 0;
  const stop = subscribeSavage(() => { calls++; });
  setSavageArmed("u/x", policy(null, true), true);
  assert.equal(savageArmed(savageOf("u/y"), policy(null, true), false), false);
  newSavageTurn("u/x");
  stop();
  setSavageArmed("u/x", policy(null, true), true);
  assert.equal(calls, 2);
  clearSavage("u/x");
  // Unchanged snapshots stay identical for useSyncExternalStore.
  assert.equal(savageOf("u/z"), savageOf("u/z"));
});
