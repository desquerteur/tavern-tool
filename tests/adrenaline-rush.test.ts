import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");

const orc = { id: "orc", ownerId: "player", ruleset: "5e-2024", species: "Orc", className: "Rogue",
  level: 1, speed: 30, currentHp: 10, maxHp: 10, tempHp: 0 } as SurvivalSheet;
const mixed: SurvivalSheet = { ...orc, level: 9, progression: {
  order: ["Rogue", "Fighter"], levels: { Rogue: 4, Fighter: 5 }, last: "Fighter",
  secondary: { Fighter: { features: [], spells: [] } },
}, tempHp: 7, usesUsed: { "Adrenaline Rush": 3, other: 2 } };

// Replay the transaction callback with fresh snapshots, inspecting the exact Firestore field paths.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const doc = () => { throw new Error("solo sheets read no campaign"); };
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
const { adrenalineRush } = await import("../src/rules/adrenalineRush.ts");
const { adrenalinePatch, claimAdrenaline } = await import("../src/lib/adrenalineRushPlay.ts");
hooks.deregister();

function transaction(snapshots: (SurvivalSheet | undefined)[], id = "orc") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("only revised Orcs get proficiency uses and temp HP, based on total level", () => {
  for (const c of [{ ...orc, ruleset: "5e-2014" as const }, { ...orc, species: "Half-Orc" },
    { ...orc, species: "Human", features: ["Adrenaline Rush"] }]) assert.equal(adrenalineRush(c), undefined);
  for (const [level, max] of [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6], [20, 6]]) {
    const c = { ...orc, level };
    assert.deepEqual(adrenalineRush(c), { max, used: 0, available: true });
    assert.deepEqual(adrenalinePatch(c, "replace"), { tempHp: max, usesUsed: { "Adrenaline Rush": 1 } });
  }
  assert.equal(adrenalineRush({ ...orc, ruleset: undefined })?.max, 2);
  assert.deepEqual(adrenalineRush(mixed), { max: 4, used: 3, available: true });
});

test("keeping or replacing existing temp HP costs one use, never stacks, and either rest restores the pool", () => {
  const usesUsed = { "Adrenaline Rush": 4, other: 2 };
  assert.deepEqual(adrenalinePatch(mixed, "keep"), { usesUsed });
  assert.deepEqual(adrenalinePatch(mixed, "replace"), { usesUsed, tempHp: 4 });
  assert.throws(() => adrenalinePatch(orc, "keep"));
  assert.throws(() => adrenalinePatch(mixed, "stack" as never));
  for (const c of [mixed, { ...orc, level: 9 }]) {
    const spent = { ...c, usesUsed };
    assert.equal(adrenalineRush(spent)?.available, false);
    assert.throws(() => adrenalinePatch(spent, "replace"));
    assert.deepEqual(rechargeShort(spent), { "Adrenaline Rush": 0 });
    assert.deepEqual(rechargeLong(spent), { other: 2 });
  }
});

test("incapacitated, malformed and inconsistent sheets cannot spend", () => {
  for (const patch of [{ currentHp: 0 }, { currentHp: 11 }, { currentHp: NaN }, { maxHp: 0 },
    { deathSaves: { fail: 3, success: 0 } }, { deathSaves: { fail: 0, success: 4 } }, { exhaustion: 6 },
    { exhaustion: -1 }, { tempHp: -2 }, { speed: -1 }, { speed: 0.5 }, { level: 10 }, { progression: null },
    { ruleset: "unknown" }, { usesUsed: null }, { usesUsed: [] },
    ...[null, -1, 0.5, "1", 5].map(n => ({ usesUsed: { "Adrenaline Rush": n } }))]) {
    const c = { ...mixed, ...patch } as SurvivalSheet;
    assert.ok(!adrenalineRush(c)?.available);
    assert.throws(() => adrenalinePatch(c, "replace"));
  }
});

test("retry writes only the selected counter, timestamp and optional replacement in one update", async () => {
  for (const choice of ["keep", "replace"] as const) {
    const { target, writes } = transaction([mixed, { ...mixed, usesUsed: { ...mixed.usesUsed, other: 3 } }]);
    await claimAdrenaline(target, mixed, choice);
    const fields = [["usesUsed", "Adrenaline Rush"], 4, ...(choice === "keep" ? [] : ["tempHp", 4]), "updatedAt"];
    assert.deepEqual(writes.map(args => args.slice(0, -1)), [fields, fields]);
  }
});

test("stale identity, progression, species, movement, health or counter cancels the transaction", async () => {
  for (const patch of [{ id: "other" }, { ownerId: "other" }, { campaignId: "other" }, { ruleset: "5e-2014" as const },
    { progression: { ...mixed.progression!, last: "Rogue" } }, { species: "Human" }, { speed: 25 }, { exhaustion: 1 },
    { currentHp: 9 }, { maxHp: 11 }, { tempHp: 8 }, { deathSaves: { success: 1, fail: 0 } },
    { usesUsed: { "Adrenaline Rush": 2 } }, { usesUsed: { "Adrenaline Rush": 4 } }]) {
    const { target, writes } = transaction([{ ...mixed, ...patch }]);
    await assert.rejects(claimAdrenaline(target, mixed, "replace"));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimAdrenaline(transaction([undefined]).target, mixed, "keep"));
  await assert.rejects(claimAdrenaline(transaction([mixed], "other").target, mixed, "keep"));
  await assert.rejects(claimAdrenaline(transaction([orc]).target, orc, "keep"));
});
