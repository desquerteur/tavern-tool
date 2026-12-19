import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";

const { loadRules } = await import("../src/rules/index.ts");
const { spellPools, classLevels } = await import("../src/rules/multiclass.ts");
const { sheetClasses } = await import("../src/rules/sheetProgression.ts");
const { LAND_CIRCLE, landRecoveryOptions, arcaneRecoveryOptions, recoverRestSlots } =
  await import("../src/rules/druidLand.ts");
const rules = await loadRules("5e-2024");
const legacy = await loadRules("5e-2014");

const druid = { ownerId: "player", className: "Druid", level: 5, ruleset: "5e-2024",
  slotsUsed: { wildResurgence: 1 } } as SheetCharacter;
const mixed: SheetCharacter = { ...druid, className: "Wizard", level: 10, progression: {
  order: ["Wizard", "Druid", "Warlock"], last: "Druid", levels: { Wizard: 3, Druid: 6, Warlock: 1 },
  secondary: { Druid: { features: [], spells: [], subclass: LAND_CIRCLE }, Warlock: { features: [], spells: [] } },
} };

test("Wild Resurgence increases live grade 1 capacity only, independent of spent slots", () => {
  for (const c of [druid, mixed]) {
    const base = spellPools(rules, classLevels(c));
    for (const count of [0, 4, 5]) {
      const current = { ...c, slotsUsed: { ...c.slotsUsed, 1: count } };
      assert.deepEqual(sheetClasses(current, rules).slots, base.map(row =>
        row.key === "1" ? { ...row, total: 5 } : row));
      assert.equal(current.slotsUsed[1], count);
    }
    assert.deepEqual(spellPools(rules, classLevels(c)), base);
    assert.deepEqual(sheetClasses({ ...c, slotsUsed: {} }, rules).slots, base);
  }
});

test("ineligible tracks and malformed markers cannot grant extra capacity", () => {
  const lower = { ...mixed, progression: { ...mixed.progression!, levels: { Wizard: 5, Druid: 4, Warlock: 1 } } };
  for (const c of [lower, { ...druid, level: 4 }, { ...druid, className: "Wizard" },
    { ...mixed, ruleset: "5e-2014" as const },
    ...[undefined, 0, -1, 0.5, 2, null, "1"].map(value => ({ ...druid, slotsUsed: { wildResurgence: value as number } }))]) {
    const engine = c.ruleset === "5e-2014" ? legacy : rules;
    assert.deepEqual(sheetClasses(c, engine).slots, spellPools(engine, classLevels(c)));
  }
});

test("both Short Rest budgets accept five spent slots and preserve the grant while refreshing Pact Magic", () => {
  const land = { ...druid, level: 6, subclass: LAND_CIRCLE, slotsUsed: { wildResurgence: 1, 1: 5 } };
  assert.deepEqual(recoverRestSlots(land, { 1: 1 }, {}), { wildResurgence: 1, 1: 4 });
  const c = { ...mixed, slotsUsed: { wildResurgence: 1, 1: 5, pact: 1 } };
  for (const options of [landRecoveryOptions, arcaneRecoveryOptions]) {
    assert.deepEqual(options(c), [{ key: "1", spellLevel: 1, used: 5 }]);
    assert.deepEqual(options({ ...c, slotsUsed: { 1: 5 } }), []);
    assert.deepEqual(options({ ...c, slotsUsed: { wildResurgence: 1, 1: 6 } }), []);
  }
  const slotsUsed = recoverRestSlots(c, { 1: 3 }, { 1: 2 });
  assert.deepEqual(slotsUsed, { wildResurgence: 1, 1: 0, pact: 0 });
  assert.equal(sheetClasses({ ...c, slotsUsed }, rules).slots.find(row => row.key === "1")?.total, 5);
  assert.throws(() => recoverRestSlots(c, { wildResurgence: 1 }, {}));
});

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const increment = amount => ({ increment: amount });
        export const doc = (db, path, id) => ({ path, id });
        export const runTransaction = (db, callback) => callback({
          get: async () => ({ data: () => db.current }),
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { claimWildCompanion } = await import("../src/lib/wildCompanionPlay.ts");
hooks.deregister();

test("Wild Companion can pay with the fifth slot, but not after a Long Rest or exhaustion", async () => {
  const current = { ...druid, slotsUsed: { wildResurgence: 1, 1: 4 } };
  const db = { current: current as SheetCharacter, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  const row = { key: "1", label: "Level 1", spellLevel: 1, total: 5 };
  await claimWildCompanion(target, current, row, undefined, true);
  assert.deepEqual(db.writes[0].slice(-2), [["slotsUsed", "1"], 5]);
  db.current = { ...current, slotsUsed: { wildResurgence: 1, 1: 5 } };
  await assert.rejects(claimWildCompanion(target, db.current, row, undefined, true));
  db.current = { ...current, slotsUsed: {} };
  await assert.rejects(claimWildCompanion(target, druid, row, undefined, true));
  assert.equal(db.writes.length, 1);
});
