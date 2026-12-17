import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const dwarf = { id: "dwarf", ownerId: "player", ruleset: "5e-2024", species: "Dwarf", className: "Bard",
  level: 1, currentHp: 10, maxHp: 10, tempHp: 0 } as SurvivalSheet;
const mixed: SurvivalSheet = { ...dwarf, level: 9, progression: {
  order: ["Bard", "Fighter"], levels: { Bard: 4, Fighter: 5 }, last: "Fighter",
  secondary: { Fighter: { features: [], spells: [] } },
}, usesUsed: { Stonecunning: 3, other: 2 } };
const hill: SurvivalSheet = { ...mixed, species: "Hill Dwarf", ruleset: "5e-2014" };

const { STONE_KEY, isStonecunningEligible, stonecunning, stoneHistory } = await import("../src/rules/stonecunning.ts");

test("revised Dwarves have one use per point of total proficiency regardless of Speed", () => {
  assert.equal(STONE_KEY, "Stonecunning");
  for (const [level, max] of [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6], [20, 6]]) {
    assert.deepEqual(stonecunning({ ...dwarf, level }), { max, used: 0, available: true });
  }
  assert.deepEqual(stonecunning({ ...mixed, speed: 0 }), { max: 4, used: 3, available: true });
  for (const ruleset of [undefined, "2024" as never]) assert.equal(stonecunning({ ...dwarf, ruleset })?.max, 2);
  for (const patch of [hill, { species: "Hill Dwarf" }, { species: "Human", features: ["Stonecunning"] },
    { ruleset: "5e-2014" }, { ruleset: "unknown" }, { level: 0 }, { level: 2.5 }, { level: 21 }]) {
    const c = { ...dwarf, ...patch } as SurvivalSheet;
    assert.equal(isStonecunningEligible(c), false);
    assert.equal(stonecunning(c), undefined);
  }
});

test("legacy stonework History replaces Jack, proficiency or expertise with twice total PB", () => {
  for (const patch of [{}, { skillProficiencies: ["History"] }, { skillProficiencies: ["History"], expertise: ["History"] }]) {
    assert.equal(stoneHistory({ ...hill, ...patch }, 19, 1), 13);
  }
  assert.equal(stoneHistory({ ...hill, ruleset: "2014" as never }, 7, -1), 5);
  for (const patch of [dwarf, { species: "Dwarf" }, { ruleset: undefined }, { ruleset: "5e-2024" },
    { ruleset: "unknown" }, { level: 10 }, { progression: null }]) {
    assert.equal(stoneHistory({ ...hill, ...patch } as SurvivalSheet, 14, 0), undefined);
  }
  for (const [score, bonus] of [[0, 0], [31, 0], [2.5, 1], [10, NaN], [10, 0.5], [10, Number.MAX_SAFE_INTEGER]]) {
    assert.equal(stoneHistory(hill, score, bonus), undefined);
  }
});

// Replay the transaction callback with fresh snapshots, inspecting the exact Firestore field paths.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const runTransaction = async (db, callback) => {
          for (const current of db.snapshots) await callback({
            get: async () => ({ data: () => current }),
            update: (_, ...args) => db.writes.push(args),
          });
        };
      `,
    };
    return next(url, context);
  },
});
const { stonePatch, claimStone } = await import("../src/lib/stonecunningPlay.ts");
hooks.deregister();

function transaction(snapshots: (SurvivalSheet | undefined)[], id = "dwarf") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("spending keeps unrelated counters and sets no active marker", () => {
  assert.deepEqual(stonePatch(dwarf), { usesUsed: { Stonecunning: 1 } });
  const patch = stonePatch(mixed);
  assert.deepEqual(patch, { usesUsed: { Stonecunning: 4, other: 2 } });
  assert.equal(mixed.usesUsed?.Stonecunning, 3);
  assert.equal(stonecunning({ ...mixed, ...patch })?.available, false);
  assert.throws(() => stonePatch({ ...mixed, ...patch }));
});

test("ineligible, incapacitated, malformed and inconsistent sheets cannot spend", () => {
  for (const patch of [hill, { currentHp: 0 }, { currentHp: 11 }, { currentHp: NaN }, { maxHp: 0 },
    { deathSaves: { fail: 3, success: 0 } }, { deathSaves: { fail: 0, success: 4 } }, { exhaustion: 6 },
    { exhaustion: -1 }, { tempHp: -2 }, { level: 10 }, { progression: null }, { usesUsed: null }, { usesUsed: [] },
    ...[null, -1, 0.5, "1", 5].map(n => ({ usesUsed: { Stonecunning: n } }))]) {
    const c = { ...mixed, ...patch } as SurvivalSheet;
    assert.ok(!stonecunning(c)?.available);
    assert.throws(() => stonePatch(c));
  }
});

test("retries preserve unrelated changes, writing only Stonecunning and the timestamp", async () => {
  const { target, writes } = transaction([mixed, { ...mixed, speed: 5, usesUsed: { Stonecunning: 3, other: 9 } }]);
  await claimStone(target, mixed);
  const fields = [["usesUsed", "Stonecunning"], 4, "updatedAt"];
  assert.deepEqual(writes.map(args => args.slice(0, -1)), [fields, fields]);
  assert.ok(writes.every(args => Number.isSafeInteger(args.at(-1))));
});

test("stale identity, progression, species, health or counter cancels the transaction", async () => {
  for (const patch of [{ id: "other" }, { ownerId: "other" }, { campaignId: "other" }, { ruleset: "5e-2014" as const },
    { progression: { ...mixed.progression!, last: "Bard" } }, { species: "Human" }, { exhaustion: 1 },
    { currentHp: 9 }, { maxHp: 11 }, { tempHp: 8 }, { deathSaves: { success: 1, fail: 0 } },
    { usesUsed: { Stonecunning: 2 } }, { usesUsed: { Stonecunning: 4 } }]) {
    const { target, writes } = transaction([{ ...mixed, ...patch }]);
    await assert.rejects(claimStone(target, mixed));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimStone(transaction([undefined]).target, mixed));
  await assert.rejects(claimStone(transaction([mixed], "other").target, mixed));
  await assert.rejects(claimStone(transaction([hill]).target, hill));
  const retry = transaction([mixed, { ...mixed, usesUsed: { Stonecunning: 4 } }]);
  await assert.rejects(claimStone(retry.target, mixed));
  assert.equal(retry.writes.length, 1);
});
