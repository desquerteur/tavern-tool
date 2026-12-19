import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { HandsChoice } from "../src/rules/layOnHands";

const { layOnHands, handsCost } = await import("../src/rules/layOnHands.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const key = "Lay on Hands";
const paladin = { ownerId: "player", className: "Paladin", level: 1, ruleset: "5e-2024",
  maxHp: 19, currentHp: 6, tempHp: 2 } as SheetCharacter;
const classic = { ...paladin, ruleset: "5e-2014" as const, level: 14, exhaustion: 4 };
const mixed: SheetCharacter = { ...paladin, className: "Cleric", level: 16, progression: {
  order: ["Cleric", "Paladin"], last: "Paladin", levels: { Cleric: 3, Paladin: 13 },
  secondary: { Paladin: { features: [], spells: [] } },
}, usesUsed: { [key]: 52, other: 3 } };
const empty: HandsChoice = { self: true, heal: 0, diseases: 0, poisons: 0, conditions: [] };
const heal = { ...empty, heal: 3 };

test("the shared counter follows Paladin level, not total level, and clears only on long rest", () => {
  assert.deepEqual(layOnHands(paladin), { old: false, level: 1, max: 5, used: 0, missing: 13, conditions: ["Poisoned"] });
  assert.deepEqual(layOnHands(mixed), { old: false, level: 13, max: 65, used: 52, missing: 13, conditions: ["Poisoned"] });
  assert.deepEqual(rechargeShort(mixed), {});
  assert.deepEqual(rechargeLong(mixed), { other: 3 });
});

test("2014: exhaustion halves the heal cap; each cure costs five instead of healing", () => {
  const pool = layOnHands(classic)!;
  assert.deepEqual(pool, { old: true, level: 14, max: 70, used: 0, missing: 3, conditions: [] });
  assert.equal(handsCost(pool, heal), 3);
  assert.equal(handsCost(pool, { ...heal, heal: 4 }), 0);
  assert.equal(handsCost(pool, { ...heal, self: false, heal: 70 }), 70);
  assert.equal(handsCost(pool, { ...empty, diseases: 2, poisons: 3 }), 25);
  assert.equal(handsCost(pool, { ...heal, poisons: 1 }), 0);
  assert.equal(handsCost(pool, { ...empty, conditions: ["Poisoned"] }), 0);
});

test("2024: combine healing and Poisoned; Restoring Touch adds six distinct options at Paladin 14", () => {
  const pool = layOnHands(mixed)!;
  assert.equal(handsCost(pool, { ...heal, heal: 8, conditions: ["Poisoned"] }), 13);
  assert.equal(handsCost(pool, { ...heal, heal: 9, conditions: ["Poisoned"] }), 0);
  assert.equal(handsCost(pool, { ...empty, conditions: ["Stunned"] }), 0);
  const upgraded = layOnHands({ ...paladin, level: 14 })!;
  const conditions = ["Poisoned", "Blinded", "Charmed", "Deafened", "Frightened", "Paralyzed", "Stunned"];
  assert.equal(handsCost(upgraded, { ...heal, conditions }), 38);
  assert.equal(handsCost(upgraded, { ...empty, conditions: ["Paralyzed"] }), 5);
  for (const invalid of [{ diseases: 1 }, { poisons: 1 }, { conditions: ["Poisoned", "Poisoned"] },
    { conditions: ["Exhaustion"] }, { conditions: ["Poisoned", "unknown"] }]) {
    assert.equal(handsCost(upgraded, { ...heal, ...invalid }), 0);
  }
});

test("malformed tracks, counters, HP and choices fail closed", () => {
  for (const c of [{ ...paladin, className: "Wizard" }, { ...mixed, level: 15 }, { ...paladin, level: 0 },
    { ...paladin, currentHp: -1 }, { ...paladin, maxHp: NaN }, { ...paladin, usesUsed: null as never },
    { ...paladin, usesUsed: [] as never }, ...[null, -1, 0.5, 6, "1"].map(n =>
      ({ ...paladin, usesUsed: { [key]: n as number } }))]) assert.equal(layOnHands(c), undefined);
  const pool = layOnHands(classic)!;
  for (const invalid of [null, empty, { ...empty, heal: -1 }, { ...empty, heal: 0.5 }, { ...empty, heal: NaN },
    { ...empty, diseases: -1, poisons: 2 }, { ...empty, diseases: 1.5 }, { ...empty, poisons: Infinity },
    { ...heal, self: "no" }, { ...heal, heal: "1" }, { ...heal, conditions: null }]) {
    assert.equal(handsCost(pool, invalid as HandsChoice), 0);
  }
});

test("sparse choices do not charge for missing conditions", () => {
  assert.equal(handsCost(layOnHands(paladin)!, { ...empty, conditions: new Array(1) }), 0);
});

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const doc = () => { throw new Error("solo sheets never read a campaign"); };
        export const runTransaction = (db, callback) => callback({
          get: async () => ({ data: () => db.current }),
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { handsPatch, claimHands } = await import("../src/lib/layOnHandsPlay.ts");
hooks.deregister();

const down = { ...mixed, currentHp: 0, deathSaves: { success: 2, fail: 1 } };
const combined = { ...heal, conditions: ["Poisoned"] };

test("only self healing affects HP or death saves; conditions and other targets stay manual", () => {
  assert.deepEqual(handsPatch(mixed, combined), { usesUsed: { [key]: 60, other: 3 }, currentHp: 9 });
  assert.deepEqual(handsPatch(down, combined), { usesUsed: { [key]: 60, other: 3 }, currentHp: 3,
    deathSaves: { success: 0, fail: 0 } });
  assert.deepEqual(handsPatch(down, { ...combined, heal: 0 }), { usesUsed: { [key]: 57, other: 3 } });
  assert.deepEqual(handsPatch(down, { ...combined, self: false }), { usesUsed: { [key]: 60, other: 3 } });
  assert.throws(() => handsPatch(mixed, empty));
  assert.throws(() => handsPatch({ ...mixed, usesUsed: { [key]: 65 } }, heal));
  assert.throws(() => handsPatch({ ...paladin, className: "Cleric" }, heal));
});

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (expected: SheetCharacter, choice: HandsChoice) =>
    claimHands(target, expected, choice) };
}

test("Firestore spends and heals in one narrow write, preserving unrelated sheet changes", async () => {
  const tx = transaction({ ...down, concentration: "Bless", usesUsed: { ...down.usesUsed, other: 1 } });
  await tx.claim(down, combined);
  assert.equal(tx.writes.length, 1);
  const stamp = tx.writes[0].at(-1);
  assert.equal(typeof stamp, "number");
  assert.deepEqual(tx.writes[0], [["usesUsed", key], 60, "currentHp", 3, "deathSaves", { success: 0, fail: 0 },
    "updatedAt", stamp]);
  const cure = transaction(classic);
  await cure.claim(classic, { ...empty, poisons: 2, diseases: 1 });
  assert.deepEqual(cure.writes, [[["usesUsed", key], 15, "updatedAt", cure.writes[0].at(-1)]]);
});

test("stale source, pool, HP, exhaustion and death saves abort without writing", async () => {
  for (const current of [undefined, { ...classic, ownerId: "other" }, { ...classic, level: 13 },
    { ...classic, features: ["changed"] }, { ...classic, ruleset: "5e-2024" as const },
    { ...classic, usesUsed: { [key]: 1 } }, { ...classic, currentHp: 5 }, { ...classic, maxHp: 20 },
    { ...classic, exhaustion: 3 }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(classic, heal));
    assert.deepEqual(tx.writes, []);
  }
  const tx = transaction({ ...down, deathSaves: { success: 2, fail: 2 } });
  await assert.rejects(tx.claim(down, heal));
  assert.deepEqual(tx.writes, []);
});
