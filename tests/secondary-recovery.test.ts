import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import type { Character } from "../src/lib/types";

const { mayRecoverAtRest, naturalRecoveryPatch } = await import("../src/lib/landPlay.ts");
const { LAND_CIRCLE, LAND_RECOVERY, LAND_SLOT_RECOVERY, landRecoveryBudget, landRecoveryOptions, recoverLandSlots } =
  await import("../src/rules/druidLand.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");

function secondary(level = 6, ruleset: Character["ruleset"] = "5e-2024") {
  return {
    ownerId: "player", className: "Wizard", subclass: "Evoker", level: level + 5, ruleset,
    progression: {
      order: ["Wizard", "Druid", "Warlock"], last: "Warlock", levels: { Wizard: 4, Druid: level, Warlock: 1 },
      secondary: {
        Druid: { subclass: LAND_CIRCLE, landTerrain: "Arid", spells: [], features: [] },
        Warlock: { spells: [], features: [] },
      },
    },
  } as Character;
}

test("recovery requires the actual Land track and its edition-specific Druid level", () => {
  assert.equal(landRecoveryBudget(secondary(1, "5e-2014")), 0);
  assert.equal(landRecoveryBudget(secondary(2, "5e-2014")), 1);
  assert.equal(landRecoveryBudget(secondary(2, "2014" as Character["ruleset"])), 1);
  assert.throws(() => naturalRecoveryPatch(secondary(6, "2014" as Character["ruleset"]), "Blur", 2, true));
  assert.equal(landRecoveryBudget(secondary(5)), 0);
  assert.equal(landRecoveryBudget(secondary(6)), 3);
  assert.equal(landRecoveryBudget(secondary(7)), 4);
  const wrong = secondary();
  wrong.subclass = LAND_CIRCLE;
  wrong.progression!.secondary.Druid.subclass = "Other";
  assert.equal(landRecoveryBudget(wrong), 0);
  const primary = { ...secondary(), className: "Druid", subclass: LAND_CIRCLE, landTerrain: "Polar" as const,
    progression: { order: ["Druid", "Wizard"], last: "Wizard", levels: { Druid: 6, Wizard: 5 },
      secondary: { Wizard: { features: [], spells: [] } } } };
  assert.equal(landRecoveryBudget(primary), 3);
  assert.equal(naturalRecoveryPatch(primary, "Fog Cloud", 1, true).concentration, "Fog Cloud");
  for (const broken of [primary, secondary()]) {
    delete broken.progression!.levels.Druid;
    assert.equal(landRecoveryBudget(broken), 0);
    assert.throws(() => naturalRecoveryPatch(broken, "Fog Cloud", 1, true));
  }
});

test("combined slots use the shared capacity but only the Druid budget; stale choices fail atomically", () => {
  const c = { ...secondary(7), slotsUsed: { 1: 2, 4: 3, 5: 1, 6: 1, pact: 1 } };
  assert.deepEqual(landRecoveryOptions(c).map(row => row.key), ["1", "4"]);
  assert.deepEqual(recoverLandSlots(c, { 4: 1 }), { ...c.slotsUsed, 4: 2 });
  assert.throws(() => recoverLandSlots(c, { 1: 1, 4: 1 }));
  assert.throws(() => recoverLandSlots(c, { pact: 1 }));
  assert.throws(() => recoverLandSlots({ ...c, slotsUsed: { 1: 1 } }, { 1: 2 }));
  assert.throws(() => recoverLandSlots({ ...c, usesUsed: { [LAND_SLOT_RECOVERY]: 1 } }, { 4: 1 }));
  assert.equal(c.slotsUsed[4], 3);
});

test("a retry validates current terrain, Druid level, grade and concentration against the catalogue", () => {
  const c = secondary();
  assert.throws(() => naturalRecoveryPatch(c, "Fire Bolt", 1, false));
  assert.throws(() => naturalRecoveryPatch(c, "Blur", 1, true));
  assert.throws(() => naturalRecoveryPatch(c, "Blur", 2, false));
  assert.throws(() => naturalRecoveryPatch(c, "Blight", 4, false));
  assert.throws(() => naturalRecoveryPatch(secondary(5), "Blur", 2, true));
  assert.throws(() => naturalRecoveryPatch(secondary(6, "5e-2014"), "Blur", 2, true));
  c.landTerrain = "Arid";
  c.progression!.secondary.Druid.landTerrain = "Polar";
  assert.throws(() => naturalRecoveryPatch(c, "Blur", 2, true));
  assert.equal(naturalRecoveryPatch(c, "Fog Cloud", 1, true).concentration, "Fog Cloud");
});

test("free casts and slot recovery preserve other sheet data and reset independently of short-rest counters", () => {
  const c = { ...secondary(), slotsUsed: { 3: 1 }, concentration: "Web", spellCasts: { Blur: 2, Shield: 3 },
    usesUsed: { [LAND_SLOT_RECOVERY]: 1, "Wild Shape": 2, custom: 3 } };
  const patch = naturalRecoveryPatch(c, "Blur", 2, true);
  assert.deepEqual(patch, { usesUsed: { ...c.usesUsed, [LAND_RECOVERY]: 1 },
    spellCasts: { Blur: 3, Shield: 3 }, concentration: "Blur" });
  const saved = { ...c, ...patch };
  assert.throws(() => naturalRecoveryPatch(saved, "Burning Hands", 1, false), /bereits verbraucht/);
  assert.deepEqual(rechargeShort(saved), { "Wild Shape": 1 });
  assert.deepEqual(rechargeLong(saved), { custom: 3 });
  const castFirst = { ...c, ...naturalRecoveryPatch({ ...c, usesUsed: {} }, "Burning Hands", 1, false) };
  assert.equal(castFirst.concentration, "Web");
  assert.deepEqual(recoverLandSlots(castFirst, { 3: 1 }), { 3: 0 });
});

test("individual rests require the owner or current DM, membership and live player permission", () => {
  const c = secondary();
  assert.equal(mayRecoverAtRest(c, "player"), true);
  assert.equal(mayRecoverAtRest(c, "dm"), false);
  c.campaignId = "party";
  const campaign = { ownerId: "dm", members: ["dm", "player", "other"] };
  assert.equal(mayRecoverAtRest(c, "player"), false);
  assert.equal(mayRecoverAtRest(c, "other", campaign), false);
  assert.equal(mayRecoverAtRest(c, "player", campaign), true);
  const locked = { ...campaign, settings: { rest: { playersMayRest: false } } };
  assert.equal(mayRecoverAtRest(c, "player", locked), false);
  assert.equal(mayRecoverAtRest(c, "dm", locked), true);
  assert.equal(mayRecoverAtRest(c, "dm", { ...locked, members: ["dm"] }), false);
});
