import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { SlotRow } from "../src/rules/types";

const { wildCompanion } = await import("../src/rules/wildCompanion.ts");
const { RECALL } = await import("../src/rules/featEligibility.ts");
const { rechargeShort, rechargeLong } = await import("../src/rules/sheetProgression.ts");
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const increment = amount => ({ increment: amount });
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

const druid = { ownerId: "player", className: "Druid", level: 2, ruleset: "5e-2024" } as SheetCharacter;
const mixed: SheetCharacter = { ...druid, className: "Warlock", level: 6, progression: {
  order: ["Warlock", "Druid"], last: "Druid", levels: { Warlock: 4, Druid: 2 },
  secondary: { Druid: { features: [], spells: [] } },
} };
const normal = { key: "1", label: "Level 1", spellLevel: 1, total: 3 };
const pact = { key: "pact", label: "Pact Slots (Level 2)", spellLevel: 2, total: 2 };
const depleted = { ...mixed, usesUsed: { "Wild Shape": 2 } };

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (expected: SheetCharacter, row?: SlotRow, roll?: number) =>
    claimWildCompanion(target, expected, row, roll) };
}

function checkWrites(writes: unknown[][], ...cost: unknown[]) {
  assert.equal(writes.length, 1);
  const fields = writes[0];
  const stamp = fields[fields.indexOf("updatedAt") + 1];
  assert.equal(typeof stamp, "number");
  assert.deepEqual(fields, [["spellCasts", "Find Familiar"], { increment: 1 }, "updatedAt", stamp, ...cost]);
}

test("Wild Companion requires a valid revised Druid track and shares Wild Shape and its rest resets", () => {
  for (const c of [{ ...druid, level: 1 }, { ...druid, className: "Wizard" },
    { ...druid, ruleset: "5e-2014" as const }, { ...mixed, level: 7 },
    { ...mixed, progression: { ...mixed.progression!, levels: { Warlock: 5, Druid: 1 } } }]) {
    assert.equal(wildCompanion(c), undefined);
  }
  assert.deepEqual(wildCompanion(mixed), { max: 2, used: 0, remaining: 2 });
  assert.equal(wildCompanion({ ...druid, level: 6 })?.max, 3);
  assert.equal(wildCompanion({ ...druid, level: 17 })?.max, 4);
  assert.equal(wildCompanion(depleted)?.remaining, 0);
  assert.equal(wildCompanion({ ...depleted, usesUsed: rechargeShort(depleted) })?.remaining, 1);
  assert.equal(wildCompanion({ ...depleted, usesUsed: rechargeLong(depleted) })?.remaining, 2);
  for (const value of [-1, 0.5, 3, NaN, null, "1"]) {
    assert.equal(wildCompanion({ ...druid, usesUsed: { "Wild Shape": value as number } }), undefined);
  }
});

test("only one selected payment and Find Familiar are written, preserving concentration and other pools", async () => {
  const shape = transaction({ ...mixed, concentration: "Bless", slotsUsed: { pact: 2 }, spellCasts: { "Find Familiar": 1 } });
  await shape.claim(mixed);
  checkWrites(shape.writes, ["usesUsed", "Wild Shape"], 1);
  for (const row of [normal, pact]) {
    const c = { ...depleted, slotsUsed: { [row.key]: 1 } };
    const slot = transaction(c);
    await slot.claim(c, row);
    checkWrites(slot.writes, ["slotsUsed", row.key], 2);
  }
});

test("stale actions, malformed or exhausted pools and forged rows never write", async () => {
  for (const current of [undefined, depleted, { ...mixed, ownerId: "other" }, { ...mixed, features: ["changed"] },
    { ...mixed, usesUsed: { "Wild Shape": 1 } }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(mixed));
    assert.deepEqual(tx.writes, []);
  }
  const tx = transaction(depleted);
  await assert.rejects(tx.claim(depleted));
  await assert.rejects(tx.claim(depleted, { ...normal, total: 4 }));
  await assert.rejects(tx.claim(depleted, { ...pact, spellLevel: 1 }));
  await assert.rejects(tx.claim(depleted, { ...normal, key: "9" }));
  await assert.rejects(tx.claim(depleted, normal, 1));
  assert.deepEqual(tx.writes, []);
  for (const value of [1, 2, 0.5, -1, null]) {
    const c = { ...mixed, slotsUsed: { pact: value as number } };
    const slot = transaction(c);
    await assert.rejects(slot.claim(value === 1 ? mixed : c, pact));
    assert.deepEqual(slot.writes, []);
  }
});

test("Boon of Spell Recall requires an eligible slot and valid d4; a match still needs a free slot", async () => {
  const epic = { ...druid, level: 19, features: [RECALL + " (Feat)"] };
  const row = { ...normal, total: 4 };
  const saved = transaction(epic);
  await saved.claim(epic, row, 1);
  checkWrites(saved.writes);
  const paid = transaction(epic);
  await paid.claim(epic, row, 4);
  checkWrites(paid.writes, ["slotsUsed", "1"], 1);
  const invalid = transaction(epic);
  await assert.rejects(invalid.claim(epic, undefined, 1));
  await assert.rejects(invalid.claim(epic, row));
  await assert.rejects(invalid.claim(epic, row, 5));
  assert.deepEqual(invalid.writes, []);
  const full = { ...epic, slotsUsed: { "1": 4 } };
  await assert.rejects(transaction(full).claim(full, row, 1));
});
