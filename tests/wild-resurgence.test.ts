import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";

const { wildResurgence } = await import("../src/rules/wildResurgence.ts");
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const runTransaction = (db, callback) => callback({
          get: async () => ({ data: () => db.current }),
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { claimResurgence, resurgencePatch } = await import("../src/lib/wildResurgencePlay.ts");
hooks.deregister();

const druid = { ownerId: "player", className: "Druid", level: 5, ruleset: "5e-2024" } as SheetCharacter;
const mixed: SheetCharacter = { ...druid, className: "Warlock", level: 9, progression: {
  order: ["Warlock", "Druid"], last: "Druid", levels: { Warlock: 4, Druid: 5 },
  secondary: { Druid: { features: [], spells: [] } },
} };
const depleted = { ...mixed, usesUsed: { "Wild Shape": 2, other: 3 } };

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (expected: SheetCharacter, choice: string) =>
    claimResurgence(target, expected, choice) };
}

test("Wild Resurgence checks revised Druid level, progression and shared counters", () => {
  assert.deepEqual(wildResurgence(druid), { max: 2, used: 0, remaining: 2, granted: false });
  assert.deepEqual(wildResurgence(depleted), { max: 2, used: 2, remaining: 0, granted: false });
  for (const c of [{ ...druid, level: 4 }, { ...druid, ruleset: "5e-2014" as const },
    { ...mixed, level: 8 }, { ...mixed, progression: { ...mixed.progression!, levels: { Warlock: 5, Druid: 4 } } },
    { ...druid, usesUsed: { "Wild Shape": -1 } }, { ...druid, slotsUsed: null as never },
    ...[null, -1, 0.5, 2, "1"].map(value => ({ ...druid, slotsUsed: { wildResurgence: value as number } }))]) {
    assert.equal(wildResurgence(c), undefined);
    assert.throws(() => resurgencePatch(c, "gain"));
  }
});

test("gain adds one slot even at full capacity and never changes spent slots", () => {
  assert.deepEqual(resurgencePatch(druid, "gain"), { usesUsed: { "Wild Shape": 1 }, slotsUsed: { wildResurgence: 1 } });
  const c = { ...mixed, slotsUsed: { "1": 4, pact: 1 }, usesUsed: { "Wild Shape": 1, other: 3 } };
  const gained = { ...c, ...resurgencePatch(c, "gain") };
  assert.deepEqual(gained.slotsUsed, { "1": 4, pact: 1, wildResurgence: 1 });
  assert.deepEqual(gained.usesUsed, depleted.usesUsed);
  assert.equal(wildResurgence(gained)?.granted, true);
  assert.throws(() => resurgencePatch(depleted, "gain"));
  assert.throws(() => resurgencePatch({ ...gained, usesUsed: {} }, "gain"));
  for (const value of [-1, null, 0.5, 5, "1"]) {
    assert.throws(() => resurgencePatch({ ...druid, slotsUsed: { "1": value as number } }, "gain"));
  }
  const restored = resurgencePatch(gained, "1");
  assert.deepEqual(restored, { slotsUsed: { "1": 5, pact: 1, wildResurgence: 1 }, usesUsed: c.usesUsed });
  assert.throws(() => resurgencePatch({ ...depleted, slotsUsed: restored.slotsUsed }, "1"));
});

test("only exhausted Wild Shape can use one available ordinary or Pact slot; no casting or recall", () => {
  for (const key of ["1", "3", "pact"]) {
    const c = { ...depleted, slotsUsed: { [key]: 1, "2": 1 } };
    assert.deepEqual(resurgencePatch(c, key), {
      slotsUsed: { [key]: 2, "2": 1 }, usesUsed: { "Wild Shape": 1, other: 3 },
    });
    assert.throws(() => resurgencePatch(mixed, key));
  }
  for (const key of ["wildResurgence", "0", "4", "constructor", "", "shape"]) {
    assert.throws(() => resurgencePatch(depleted, key));
  }
  for (const value of [2, 3, 0.5, -1, null, "1"]) {
    assert.throws(() => resurgencePatch({ ...depleted, slotsUsed: { pact: value as number } }, "pact"));
  }
});

test("a claim updates just the two selected counters and timestamp", async () => {
  for (const [c, choice, key] of [[mixed, "gain", "wildResurgence"], [depleted, "pact", "pact"],
    [depleted, "1", "1"]] as const) {
    const tx = transaction({ ...c, concentration: "Bless", slotsUsed: { "2": 1 }, spellCasts: { Bless: 1 } });
    await tx.claim(c, choice);
    assert.equal(tx.writes.length, 1);
    const stamp = tx.writes[0].at(-1);
    assert.equal(typeof stamp, "number");
    assert.deepEqual(tx.writes[0], [["usesUsed", "Wild Shape"], 1, ["slotsUsed", key], 1, "updatedAt", stamp]);
  }
});

test("stale, invalid or repeated transactions never spend a second charge", async () => {
  for (const current of [undefined, { ...mixed, ownerId: "other" }, { ...mixed, features: ["changed"] },
    { ...mixed, usesUsed: { "Wild Shape": 1 } }, { ...mixed, slotsUsed: { wildResurgence: 1 } }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(mixed, "gain"));
    assert.deepEqual(tx.writes, []);
  }
  for (const current of [mixed, { ...depleted, slotsUsed: { pact: 1 } },
    { ...depleted, slotsUsed: { wildResurgence: 1 } }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(depleted, "pact"));
    assert.deepEqual(tx.writes, []);
  }
});
