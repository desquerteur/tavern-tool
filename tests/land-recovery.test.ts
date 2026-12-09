import assert from "node:assert/strict";
import { test } from "node:test";
import { LAND_CIRCLE, LAND_RECOVERY, LAND_SLOT_RECOVERY, landRecoveryBudget, landRecoveryOptions, recoverLandSlots } from "../src/rules/druidLand";
import type { Character } from "../src/lib/types";

const land = (level: number, ruleset: Character["ruleset"] = "5e-2024") => ({
  className: "Druid", subclass: LAND_CIRCLE, level, ruleset,
});

test("Natural Recovery unlocks at 2014 Druid 2 and 2024 Druid 6; half level rounds up", () => {
  assert.equal(landRecoveryBudget(land(1, "5e-2014")), 0);
  assert.equal(landRecoveryBudget(land(2, "5e-2014")), 1);
  assert.equal(landRecoveryBudget(land(5)), 0);
  assert.equal(landRecoveryBudget(land(6)), 3);
  assert.equal(landRecoveryBudget(land(7)), 4);
  assert.equal(landRecoveryBudget({ ...land(20), subclass: "Other" }), 0);
  assert.equal(landRecoveryBudget({ ...land(20), className: "Wizard" }), 0);
});

test("Restoration consumes only chosen expended slots and rejects invalid choices as a whole", () => {
  const ch = { ...land(11), slotsUsed: { 1: 2, 2: 1, 3: 1, 5: 1, 6: 1 } };
  assert.deepEqual(landRecoveryOptions(ch).map(row => row.spellLevel), [1, 2, 3, 5]);
  assert.deepEqual(recoverLandSlots(ch, { 1: 1, 5: 1 }), { 1: 1, 2: 1, 3: 1, 5: 0, 6: 1 });
  for (const bad of [{}, { 1: 0 }, { 1: -1 }, { 1: 1.5 }, { 1: 3 }, { 4: 1 }, { 6: 1 }, { 2: 1, 5: 1 }]) {
    assert.throws(() => recoverLandSlots(ch, bad as Record<string, number>));
  }
  assert.throws(() => recoverLandSlots({ ...land(2, "5e-2014"), slotsUsed: { 2: 1 } }, { 2: 1 }));
});

test("The free spell and slot recovery have independent long-rest use keys", () => {
  const ch = { ...land(6), slotsUsed: { 3: 1 } };
  assert.deepEqual(recoverLandSlots({ ...ch, usesUsed: { [LAND_RECOVERY]: 1 } }, { 3: 1 }), { 3: 0 });
  assert.throws(() => recoverLandSlots({ ...ch, usesUsed: { [LAND_SLOT_RECOVERY]: 1 } }, { 3: 1 }));
  assert.deepEqual(recoverLandSlots({ ...ch, usesUsed: {} }, { 3: 1 }), { 3: 0 });
});
