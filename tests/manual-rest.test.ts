import test from "node:test";
import assert from "node:assert/strict";
import { manualRestItems, manualRestPatch, withRequirements, type RestState } from "../src/lib/manualRest.ts";

const tired: RestState = {
  currentHp: 4, tempHp: 3, deathSaves: { success: 1, fail: 2 }, hitDiceUsed: 3,
  slotsUsed: { "1": 2, pact: 1 }, spellCasts: { "Misty Step": 1 }, concentration: "Bless",
  usesUsed: { Rage: 2, "Second Wind": 1, Untouched: 1 }, exhaustion: 2,
};
// The automatic Long Rest result for the sheet above (same shape the sheet computes today).
const longAuto: Partial<RestState> = {
  currentHp: 20, tempHp: 0, deathSaves: { success: 0, fail: 0 }, hitDiceUsed: 1,
  slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { Untouched: 1 }, exhaustion: 1,
};
const ids = (items: { id: string }[]) => items.map(i => i.id);

test("splits an automatic rest into separately selectable ordinary effects", () => {
  const items = manualRestItems(tired, longAuto);
  assert.deepEqual(ids(items), ["hp", "tempHp", "deathSaves", "hitDice", "slots", "casts", "concentration", "features", "exhaustion"]);
  assert.deepEqual(items.find(i => i.id === "hp")?.from, 4);
  assert.deepEqual(items.find(i => i.id === "hp")?.to, 20);
  assert.deepEqual(items.find(i => i.id === "slots")?.from, 3);
  assert.deepEqual(items.find(i => i.id === "features")?.counters,
    [{ key: "Rage", from: 2, to: 0 }, { key: "Second Wind", from: 1, to: 0 }]);
  assert.ok(items.every(i => i.requires.length === 0));
});

test("nothing chosen changes nothing; each choice writes only its own fields", () => {
  assert.deepEqual(manualRestPatch(tired, longAuto, []), {});
  assert.deepEqual(manualRestPatch(tired, longAuto, ["hp"]), { currentHp: 20 });
  assert.deepEqual(manualRestPatch(tired, longAuto, ["features", "exhaustion"]),
    { usesUsed: { Untouched: 1 }, exhaustion: 1 });
  // Untouched counters and fields of unchosen effects keep their manual values.
  const patch = manualRestPatch(tired, longAuto, ["slots"]);
  assert.deepEqual(patch, { slotsUsed: {} });
  assert.equal("usesUsed" in patch, false);
});

test("all chosen equals the automatic rest", () => {
  const all = ids(manualRestItems(tired, longAuto));
  assert.deepEqual(manualRestPatch(tired, longAuto, all), longAuto);
});

test("nothing to recover yields no items", () => {
  const fresh = { ...tired, ...longAuto } as RestState;
  assert.deepEqual(manualRestItems(fresh, longAuto), []);
  // Zero counters and empty slot levels are not shown as recovery.
  assert.deepEqual(manualRestItems({ ...fresh, usesUsed: { Untouched: 1, Rage: 0 }, slotsUsed: { "2": 0 } }, longAuto), []);
});

test("spell grants are an indivisible bundle with slots, casts and concentration (firestore.rules initiateReset)", () => {
  const current = { ...tired, usesUsed: { ...tired.usesUsed, "Magic Initiate": 1, "lr:circle-slots": 1 } };
  const items = manualRestItems(current, longAuto);
  const grants = items.find(i => i.id === "spellGrants");
  assert.deepEqual(grants?.requires, ["slots", "casts", "concentration"]);
  assert.deepEqual(grants?.counters?.map(c => c.key), ["Magic Initiate", "lr:circle-slots"]);
  assert.deepEqual(items.find(i => i.id === "features")?.counters?.map(c => c.key), ["Rage", "Second Wind"]);
  assert.deepEqual([...withRequirements(items, ["spellGrants"])].sort(), ["casts", "concentration", "slots", "spellGrants"]);
  assert.deepEqual(manualRestPatch(current, longAuto, ["spellGrants"]), {
    slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { Rage: 2, "Second Wind": 1, Untouched: 1 },
  });
  // Features alone never touch the spell grant claims.
  assert.deepEqual(manualRestPatch(current, longAuto, ["features"]).usesUsed,
    { Untouched: 1, "Magic Initiate": 1, "lr:circle-slots": 1 });
});

test("without a spell grant claim the Natural Recovery counter is an ordinary feature", () => {
  const current = { ...tired, usesUsed: { ...tired.usesUsed, "lr:circle-slots": 1 } };
  const items = manualRestItems(current, longAuto);
  assert.equal(items.some(i => i.id === "spellGrants"), false);
  assert.ok(items.find(i => i.id === "features")?.counters?.some(c => c.key === "lr:circle-slots"));
});

test("a pending Hit Dice choice needs the cleared magic state in the same write (firestore.rules recoveryOk)", () => {
  const auto = { ...longAuto, hitDiceSpent: { 8: 1, 10: 1 }, hitDiceUsed: 2, pendingHitDiceRecovery: 1 };
  const current = { ...tired, hitDiceSpent: { 8: 2, 10: 1 }, pendingHitDiceRecovery: 0 };
  const dice = manualRestItems(current, auto).find(i => i.id === "hitDice");
  assert.deepEqual(dice?.requires, ["slots", "casts", "concentration"]);
  assert.deepEqual(manualRestPatch(current, auto, ["hitDice"]), {
    hitDiceSpent: { 8: 1, 10: 1 }, hitDiceUsed: 2, pendingHitDiceRecovery: 1, slotsUsed: {}, spellCasts: {}, concentration: "",
  });
  // Effectively cleared magic is no separate effect, yet a leftover 0 entry is normalised to the
  // exact empty map the rule compares; already-empty fields are not rewritten.
  const clean = { ...current, slotsUsed: { "1": 0 }, spellCasts: {}, concentration: "" };
  const cleanItems = manualRestItems(clean, auto);
  assert.deepEqual(cleanItems.find(i => i.id === "hitDice")?.requires, []);
  assert.deepEqual(manualRestPatch(clean, auto, ["hitDice"]),
    { hitDiceSpent: { 8: 1, 10: 1 }, hitDiceUsed: 2, pendingHitDiceRecovery: 1, slotsUsed: {} });
});

test("short rest: pact slots, short-rest counters and Tireless stay separate", () => {
  const current: RestState = { currentHp: 5, tempHp: 0, slotsUsed: { "1": 1, pact: 2 }, usesUsed: { "Second Wind": 1 }, exhaustion: 2 };
  const auto = { exhaustion: 1, slotsUsed: { "1": 1, pact: 0 }, usesUsed: { "Second Wind": 0 } };
  const items = manualRestItems(current, auto);
  assert.deepEqual(ids(items), ["slots", "features", "exhaustion"]);
  assert.deepEqual(manualRestPatch(current, auto, ["slots"]), { slotsUsed: { "1": 1, pact: 0 } });
});

test("refuses to apply an effect that changed since the player saw it", () => {
  const seen = manualRestItems(tired, longAuto);
  const later = { ...tired, currentHp: 9 };
  assert.throws(() => manualRestPatch(later, { ...longAuto }, ["hp"], seen), /changed|geändert/);
  // An unchosen effect may change meanwhile.
  assert.deepEqual(manualRestPatch(later, longAuto, ["slots"], seen), { slotsUsed: {} });
  // A chosen effect that no longer applies is also refused.
  assert.throws(() => manualRestPatch({ ...tired, slotsUsed: {} }, longAuto, ["slots"], seen), /changed|geändert/);
});

test("ignores unknown or absent choices", () => {
  assert.deepEqual(manualRestPatch(tired, { currentHp: 20 }, ["slots", "nope" as never]), {});
});

test("healing from 0 HP resets death saving throws with it (SRD: regaining HP ends dying)", () => {
  const dying = { ...tired, currentHp: 0 };
  const items = manualRestItems(dying, longAuto);
  assert.deepEqual(items.find(i => i.id === "hp")?.requires, ["deathSaves"]);
  assert.deepEqual(manualRestPatch(dying, longAuto, ["hp"]), { currentHp: 20, deathSaves: { success: 0, fail: 0 } });
  // Death saves alone stay selectable.
  assert.deepEqual(manualRestPatch(dying, longAuto, ["deathSaves"]), { deathSaves: { success: 0, fail: 0 } });
});
