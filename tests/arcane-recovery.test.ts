import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { Character } from "../src/lib/types";

const { ARCANE_RECOVERY, LAND_CIRCLE, LAND_RECOVERY, LAND_SLOT_RECOVERY, arcaneRecoveryBudget,
  arcaneRecoveryOptions, recoverRestSlots } = await import("../src/rules/druidLand.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { loadRules } = await import("../src/rules/index.ts");
await loadRules("5e-2014");

// Exercise the real transaction callback against fresh sheet and campaign snapshots.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (_, collection, id) => collection + "/" + id;
        export const serverTimestamp = () => "<server>";
        export const runTransaction = (db, callback) => callback({
          get: async ref => ({ data: () => db.docs.get(ref) }),
          update: (ref, fields) => {
            db.docs.set(ref, { ...db.docs.get(ref), ...fields });
            db.writes.push(fields);
          },
        });
      `,
    };
    return next(url, context);
  },
});
const { finishLandRecoveryRest } = await import("../src/lib/landPlay.ts");
const { commitHunterChoice, hunterSnapshot } = await import("../src/lib/hunterPlay.ts");
hooks.deregister();

function mixed(ruleset: Character["ruleset"] = "5e-2024") {
  return {
    ownerId: "player", campaignId: "party", className: "Druid", subclass: LAND_CIRCLE, level: 10, ruleset,
    progression: {
      order: ["Druid", "Wizard", "Warlock"], last: "Wizard", levels: { Druid: 6, Wizard: 3, Warlock: 1 },
      secondary: { Wizard: { features: [], spells: [] }, Warlock: { features: [], spells: [] } },
    },
    slotsUsed: { 1: 3, 2: 2, 3: 1, 4: 1, pact: 1 },
  } as Character;
}

test("Arcane Recovery uses Wizard levels only and excludes levels above 5 in both editions", () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    const wizard = { className: "Wizard", ruleset, level: 11, slotsUsed: { 1: 2, 5: 1, 6: 1 } };
    for (let level = 1; level <= 20; level++) {
      assert.equal(arcaneRecoveryBudget({ ...wizard, level }), Math.ceil(level / 2));
    }
    assert.equal(arcaneRecoveryBudget({ ...wizard, className: "Sorcerer" }), 0);
    assert.deepEqual(arcaneRecoveryOptions(wizard).map(row => row.key), ["1", "5"]);
    assert.deepEqual(recoverRestSlots(wizard, {}, { 1: 1, 5: 1 }), { 1: 1, 5: 0, 6: 1 });
    for (const bad of [{}, { 1: 0 }, { 1: -1 }, { 1: 1.5 }, { 1: 3 }, { 1: 2, 5: 1 }, { 6: 1 }, { 2: 1 }]) {
      assert.throws(() => recoverRestSlots(wizard, {}, bad as Record<string, number>));
    }
    const c = mixed(ruleset);
    assert.equal(arcaneRecoveryBudget(c), 2);
    assert.deepEqual(arcaneRecoveryOptions(c).map(row => row.key), ["1", "2"]);
    delete c.progression!.levels.Wizard;
    assert.equal(arcaneRecoveryBudget(c), 0);
    assert.throws(() => recoverRestSlots(c, {}, { 1: 1 }));
  }
});

test("both features can recover the same grade but cannot double-count or borrow budget", () => {
  const c = mixed();
  const before = structuredClone(c);
  assert.deepEqual(recoverRestSlots(c, { 1: 1, 2: 1 }, { 2: 1 }), { 1: 2, 2: 0, 3: 1, 4: 1, pact: 0 });
  assert.throws(() => recoverRestSlots(c, { 1: 2 }, { 1: 2 }));
  assert.throws(() => recoverRestSlots(c, { 1: 1 }, { 3: 1 }));
  assert.throws(() => recoverRestSlots(c, { 4: 1 }, { 1: 1 }));
  assert.throws(() => recoverRestSlots(c, { 3: 1 }, { pact: 1 }));
  assert.deepEqual(c, before);
});

test("daily reset stays manual in 2014; 2024 recharges only on a Long Rest", () => {
  assert.equal(ARCANE_RECOVERY, "Arcane Recovery");
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    const c = { ...mixed(ruleset), usesUsed: { [ARCANE_RECOVERY]: 1, [LAND_SLOT_RECOVERY]: 1 } };
    assert.deepEqual(arcaneRecoveryOptions(c), []);
    assert.deepEqual(rechargeShort(c), {});
    assert.deepEqual(rechargeLong(c), ruleset === "5e-2014" ? { [ARCANE_RECOVERY]: 1 } : {});
  }
});

function transaction() {
  const db = { docs: new Map<unknown, unknown>(), writes: [] as Record<string, unknown>[] };
  const target = { firestore: db, parent: { parent: { id: "player" } } } as unknown as DocumentReference;
  const campaign = { ownerId: "dm", members: ["dm", "player"], settings: { rest: { playersMayRest: false } } };
  db.docs.set("campaigns/party", campaign);
  db.docs.set(target, { ...mixed(), usesUsed: { "Wild Shape": 2, [LAND_RECOVERY]: 1, custom: 3 } });
  const rest = (land: Record<string, number>, arcane?: Record<string, number>, actor = "dm") =>
    finishLandRecoveryRest(target, actor, "party", land, rechargeShort, arcane);
  return { db, target, rest };
}

test("the DM can claim both features atomically, preserving other counters and rejecting a replay", async () => {
  const { db, rest } = transaction();
  await rest({ 1: 1 }, { 1: 1 });
  assert.deepEqual(db.writes[0].slotsUsed, { 1: 1, 2: 2, 3: 1, 4: 1, pact: 0 });
  assert.deepEqual(db.writes[0].usesUsed, {
    "Wild Shape": 1, [LAND_RECOVERY]: 1, custom: 3, [ARCANE_RECOVERY]: 1, [LAND_SLOT_RECOVERY]: 1,
  });
  await assert.rejects(rest({}, { 1: 1 }));
  await assert.rejects(rest({ 1: 1 }));
  assert.equal(db.writes.length, 1);
});

test("selecting one feature leaves the other available for another rest", async () => {
  const { db, rest } = transaction();
  await rest({}, { 2: 1 });
  assert.deepEqual(db.writes[0].usesUsed, { "Wild Shape": 1, [LAND_RECOVERY]: 1, custom: 3, [ARCANE_RECOVERY]: 1 });
  await assert.rejects(rest({ 3: 1 }, { 2: 1 }));
  await rest({ 3: 1 });
  assert.deepEqual(db.writes[1].slotsUsed, { 1: 3, 2: 1, 3: 0, 4: 1, pact: 0 });
  assert.equal(db.writes.length, 2);
});

test("locked, stale or overlapping choices cannot apply even the ordinary rest changes", async () => {
  const { db, rest, target } = transaction();
  await assert.rejects(rest({}, { 2: 1 }, "player"), /nicht auslösen/);
  await assert.rejects(rest({ 1: 2 }, { 1: 2 }));
  db.docs.set(target, { ...mixed(), slotsUsed: { 3: 1, pact: 1 } });
  await assert.rejects(rest({ 3: 1 }, { 2: 1 }));
  db.docs.set(target, { ...mixed(), campaignId: "other" });
  await assert.rejects(rest({}, { 1: 1 }), /nicht mehr aktuell/);
  assert.equal(db.writes.length, 0);
});

test("individual spell recovery uses live rest duration to expire Large Form", async () => {
  for (const variant of ["standard", "heroic"]) {
    const { db, rest, target } = transaction();
    db.docs.set(target, { ...mixed(), species: "Goliath", usesUsed: { "Large Form": 1, "Large Form:active": 1 } });
    db.docs.set("campaigns/party", { ownerId: "dm", members: ["dm", "player"], settings: { rest: { variant } } });
    await rest({}, { 1: 1 });
    assert.deepEqual(db.writes[0].usesUsed, {
      "Large Form": 1, "Large Form:active": variant === "heroic" ? 1 : 0, [ARCANE_RECOVERY]: 1,
    });
  }
});

test("Hunter swaps use the campaign's live duration for Large Form", async () => {
  for (const variant of ["standard", "heroic"]) {
    const { db, target } = transaction();
    const sheet = { ...mixed(), className: "Ranger", subclass: "Hunter", progression: undefined,
      hunterChoices: { prey: "Colossus Slayer", defense: "Escape the Horde" }, species: "Goliath",
      usesUsed: { "Large Form": 1, "Large Form:active": 1 } } as Character & { usesUsed: Record<string, number> };
    db.docs.set(target, sheet);
    db.docs.set("campaigns/party", { settings: { rest: { variant } } });
    await commitHunterChoice<typeof sheet>(target, hunterSnapshot(sheet), { prey: "Horde Breaker" }, "short",
      (current, timing) => ({ usesUsed: { ...current.usesUsed, ...rechargeShort(current, timing) } }));
    assert.deepEqual(db.writes[0].usesUsed, { "Large Form": 1, "Large Form:active": variant === "heroic" ? 1 : 0 });
  }
});
