import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { Character } from "../src/lib/types";

// Firestore stand-in: one sheet, one campaign; every write is merged and counted.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (db, path, id) => ({ path, id });
        export const serverTimestamp = () => "server-time";
        export const runTransaction = (db, callback) => callback({
          get: async ref => ({ data: () => ref.path === "campaigns" ? db.campaign : db.current }),
          update: (_, fields) => {
            db.current = { ...db.current, ...fields };
            db.writes++;
          },
        });
      `,
    };
    return next(url, context);
  },
});
const { rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { ARCANE_RECOVERY, LAND_CIRCLE, LAND_SLOT_RECOVERY } = await import("../src/rules/druidLand.ts");
const { restRecovery } = await import("../src/lib/restPolicy.ts");
const { commitLandTerrain, finishLandRecoveryRest, landChoiceSnapshot, recoveryRestPatch } = await import("../src/lib/landPlay.ts");
const { commitHunterChoice, hunterSnapshot } = await import("../src/lib/hunterPlay.ts");
const { localeStore } = await import("../src/i18n/locale.ts");
hooks.deregister();
localeStore.choose("en");

const points = "Sorcery Points";
const restoration = "Sorcerous Restoration";
const off = { defaultOn: true, overrides: { resources: false } };
const party = (automation?: unknown) => ({
  ownerId: "dm", members: ["dm", "player"], settings: { ...(automation !== undefined && { automation }) },
});
const target = (db: object) => ({ id: "sheet", firestore: db, parent: { parent: { id: "player" } } }) as unknown as DocumentReference;

// Land Druid 6 / Wizard 3 / Warlock 1 / Sorcerer 5: every Short Rest choice plus Pact Magic.
function mixed(campaignId?: string) {
  return {
    ownerId: "player", ruleset: "5e-2024", className: "Druid", subclass: LAND_CIRCLE, level: 15,
    ...(campaignId && { campaignId }),
    progression: {
      order: ["Druid", "Wizard", "Warlock", "Sorcerer"], last: "Sorcerer",
      levels: { Druid: 6, Wizard: 3, Warlock: 1, Sorcerer: 5 },
      secondary: { Wizard: { features: [], spells: [] }, Warlock: { features: [], spells: [] },
        Sorcerer: { features: [], spells: [] } },
    },
    usesUsed: { [points]: 5, "Wild Shape": 2, custom: 3 },
    slotsUsed: { 1: 3, 2: 2, pact: 1 },
  } as unknown as Character & { usesUsed: Record<string, number>; slotsUsed: Record<string, number> };
}

test("rest recovery follows the live resources area; solo sheets keep the shown mode", () => {
  for (const shown of [true, false]) {
    assert.equal(restRecovery(null, undefined, shown), shown);
    assert.equal(restRecovery(undefined, { automation: off }, shown), shown);
  }
  // Legacy campaigns without a policy, and other areas switched off, stay automatic.
  assert.equal(restRecovery("party", {}, true), true);
  assert.equal(restRecovery("party", undefined, true), true);
  assert.equal(restRecovery("party", { automation: { defaultOn: true, overrides: { items: false } } }, true), true);
  assert.equal(restRecovery("party", { automation: { defaultOn: false, overrides: { resources: true } } }, true), true);
  assert.equal(restRecovery("party", { automation: off }, false), false);
  assert.equal(restRecovery("party", { automation: { defaultOn: false, overrides: {} } }, false), false);
  // A dialog opened under the other mode never commits.
  assert.throws(() => restRecovery("party", { automation: off }, true), /rest rules have changed/);
  assert.throws(() => restRecovery("party", {}, false), /rest rules have changed/);
});

test("a manual Short Rest keeps only the chosen recoveries and their claims", () => {
  const current = mixed();
  const before = structuredClone(current);
  const pointsOnly = recoveryRestPatch(current, {}, rechargeShort, {}, 1, false);
  assert.deepEqual(pointsOnly, { usesUsed: { [points]: 4, [restoration]: 1, "Wild Shape": 2, custom: 3 } });
  const slots = recoveryRestPatch(current, { 1: 1 }, rechargeShort, { 2: 1 }, 2, false);
  // Pact Magic is not a chosen recovery, so its slot stays expended.
  assert.deepEqual(slots.slotsUsed, { 1: 2, 2: 1, pact: 1 });
  assert.deepEqual(slots.usesUsed, { [points]: 3, [restoration]: 1, [LAND_SLOT_RECOVERY]: 1,
    [ARCANE_RECOVERY]: 1, "Wild Shape": 2, custom: 3 });
  assert.deepEqual(current, before);
  const druid = { ownerId: "player", ruleset: "5e-2024", className: "Druid", subclass: LAND_CIRCLE, level: 6,
    slotsUsed: { 1: 3 } } as never;
  assert.deepEqual(recoveryRestPatch(druid, { 1: 1 }, rechargeShort, {}, 0, false).slotsUsed, { 1: 2 });
  // Tireless is automated recovery too.
  const ranger = { className: "Sorcerer", ruleset: "5e-2024", level: 15, exhaustion: 1, usesUsed: { [points]: 3 },
    progression: { order: ["Sorcerer", "Ranger"], levels: { Sorcerer: 5, Ranger: 10 },
      last: "Ranger", secondary: { Ranger: { features: [], spells: [] } } } } as never;
  assert.equal("exhaustion" in recoveryRestPatch(ranger, {}, rechargeShort, {}, 2, false), false);
  assert.equal(recoveryRestPatch(ranger, {}, rechargeShort, {}, 2).exhaustion, 0);
  // The choice is still validated as a whole.
  assert.throws(() => recoveryRestPatch(current, {}, rechargeShort, {}, 0, false));
  assert.throws(() => recoveryRestPatch(current, { 1: 3 }, rechargeShort, { 1: 1 }, 1, false));
});

test("the live Short Rest transaction rechecks the DM's resources switch", async () => {
  const db = { current: mixed("party"), campaign: party(off), writes: 0 };
  const rest = (auto?: boolean) => finishLandRecoveryRest(target(db), "player", "party", { 1: 1 }, rechargeShort, {}, 1,
    ...(auto === undefined ? [] : [auto]) as [boolean?]);
  // A caller that still shows automatic recovery fails closed.
  await assert.rejects(rest(), /rest rules have changed/);
  assert.equal(db.writes, 0);
  await rest(false);
  assert.equal(db.writes, 1);
  assert.deepEqual(db.current.slotsUsed, { 1: 2, 2: 2, pact: 1 });
  assert.deepEqual(db.current.usesUsed, { [points]: 4, [restoration]: 1, [LAND_SLOT_RECOVERY]: 1, "Wild Shape": 2, custom: 3 });
  // DM switched back on while the manual dialog was open.
  const on = { current: mixed("party"), campaign: party(), writes: 0 };
  await assert.rejects(finishLandRecoveryRest(target(on), "player", "party", { 1: 1 }, rechargeShort, {}, 0, false), /rest rules have changed/);
  assert.equal(on.writes, 0);
  // Legacy and normal on flows are unchanged.
  await finishLandRecoveryRest(target(on), "player", "party", { 1: 1 }, rechargeShort);
  assert.deepEqual(on.current.slotsUsed, { 1: 2, 2: 2, pact: 0 });
  assert.equal(on.current.usesUsed["Wild Shape"], 1);
  const solo = { current: mixed(), campaign: undefined, writes: 0 };
  await finishLandRecoveryRest(target(solo), "player", null, {}, rechargeShort, {}, 1);
  assert.deepEqual(solo.current.slotsUsed, { 1: 3, 2: 2, pact: 0 });
});

function landDruid(over: Record<string, unknown> = {}) {
  return {
    ownerId: "player", campaignId: "party", ruleset: "5e-2024", className: "Druid", subclass: LAND_CIRCLE, level: 3,
    landTerrain: "Arid", currentHp: 1, maxHp: 20, ...over,
  } as unknown as Character;
}

test("a self-declared Land Long Rest never applies automated recovery when the DM turned it off", async () => {
  const recovery = { longRestHp: "all", longRestHitDice: "half" } as const;
  let calls = 0;
  const longRest = () => { calls++; return { currentHp: 20, slotsUsed: {} }; };
  const db = { current: landDruid(), campaign: party(off), writes: 0 };
  const expected = landChoiceSnapshot(db.current);
  await assert.rejects(commitLandTerrain(target(db), expected, "Polar", longRest, recovery), /rest rules have changed/);
  assert.equal(db.writes, 0);
  assert.equal(calls, 0);
  // Only an explicit whole-rest confirmation in manual mode can combine recovery and terrain.
  await commitLandTerrain(target(db), expected, "Polar", longRest, recovery, "manual-full-rest");
  assert.equal(db.writes, 1);
  assert.equal(calls, 1);
  assert.equal(db.current.landTerrain, "Polar");
  assert.equal(db.current.currentHp, 20);
  assert.equal(db.current.landRestAt, "server-time");
  // After the DM's party rest, the released terrain choice is not a recovery and stays available.
  const released = { current: landDruid({ landRestCampaign: "party" }), campaign: party(off), writes: 0 };
  await commitLandTerrain(target(released), landChoiceSnapshot(released.current), "Polar");
  assert.equal(released.current.landTerrain, "Polar");
  assert.equal(released.current.landRestCampaign, null);
  // Normal on flow keeps the full rest.
  const on = { current: landDruid(), campaign: party(), writes: 0 };
  await commitLandTerrain(target(on), landChoiceSnapshot(on.current), "Polar", longRest, recovery);
  assert.equal(on.current.currentHp, 20);
  assert.equal(on.current.landRestAt, "server-time");
  await assert.rejects(commitLandTerrain(target({ ...on, current: landDruid() }), landChoiceSnapshot(landDruid()),
    "Polar", longRest, recovery, "manual-full-rest"), /rest rules have changed/);
});

function hunter(over: Record<string, unknown> = {}) {
  return {
    ownerId: "player", campaignId: "party", ruleset: "5e-2024", className: "Ranger", subclass: "Hunter", level: 15,
    hunterChoices: { prey: "Horde Breaker", defense: "Escape the Horde" }, currentHp: 1, ...over,
  } as unknown as Character;
}

test("Hunter rests keep the chosen swap but skip automated recovery when resources are off", async () => {
  const draft = { prey: "Colossus Slayer", defense: "Multiattack Defense" } as const;
  const timings: unknown[] = [];
  const restPatch = (_: Character, timing?: unknown) => { timings.push(timing); return { currentHp: 99 }; };
  for (const mode of ["short", "long"] as const) {
    const db = { current: hunter(), campaign: party(off), writes: 0 };
    const expected = hunterSnapshot(db.current);
    await assert.rejects(commitHunterChoice(target(db), expected, draft, mode, restPatch), /rest rules have changed/);
    assert.equal(db.writes, 0);
    await commitHunterChoice(target(db), expected, draft, mode, restPatch, false);
    assert.deepEqual(db.current.hunterChoices, draft);
    assert.equal(db.current.hunterRestAt, "server-time");
    assert.equal(db.current.currentHp, 1);
  }
  assert.equal(timings.length, 0);
  // Legacy campaign and solo sheets keep the full rest; a Goliath still gets the table timing.
  const legacy = { current: hunter({ species: "Goliath" }), campaign: { ...party(), settings: { rest: { variant: "heroic" } } }, writes: 0 };
  await commitHunterChoice(target(legacy), hunterSnapshot(legacy.current), draft, "short", restPatch);
  assert.equal(legacy.current.currentHp, 99);
  assert.deepEqual(timings, [{ variant: "heroic" }]);
  const solo = { current: hunter({ campaignId: undefined }), campaign: undefined, writes: 0 };
  await commitHunterChoice(target(solo), hunterSnapshot(solo.current), draft, "long", restPatch);
  assert.equal(solo.current.currentHp, 99);
  // A repair is no rest and ignores the policy.
  const repair = { current: hunter({ hunterChoices: { prey: "Horde Breaker" } }), campaign: party(off), writes: 0 };
  await commitHunterChoice(target(repair), hunterSnapshot(repair.current), draft, "repair", restPatch);
  assert.deepEqual(repair.current.hunterChoices, { prey: "Horde Breaker", defense: "Multiattack Defense" });
  // A campaign sheet without its campaign cannot prove the policy.
  const gone = { current: hunter(), campaign: undefined, writes: 0 };
  await assert.rejects(commitHunterChoice(target(gone), hunterSnapshot(gone.current), draft, "long", restPatch));
  assert.equal(gone.writes, 0);
});
