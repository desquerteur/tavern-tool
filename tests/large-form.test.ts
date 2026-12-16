import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { largeForm } = await import("../src/rules/largeForm.ts");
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
const { largeFormPatch, claimLargeForm } = await import("../src/lib/largeFormPlay.ts");
hooks.deregister();

const base = { id: "g", ownerId: "player", ruleset: "5e-2024", species: "Goliath", className: "Rogue",
  level: 5, maxHp: 40, currentHp: 24, features: ["Giant Ancestry (Goliath)"] } as SurvivalSheet;
const mixed: SurvivalSheet = { ...base, progression: {
  order: ["Rogue", "Fighter"], levels: { Rogue: 3, Fighter: 2 }, last: "Fighter",
  secondary: { Fighter: { features: [], spells: [] } },
}, usesUsed: { "Giant Ancestry": 3 } };
const active = { ...mixed, usesUsed: { "Giant Ancestry": 3, "Large Form": 1, "Large Form:active": 1 } };
const ended = { ...mixed, usesUsed: { "Giant Ancestry": 3, "Large Form": 1, "Large Form:active": 0 } };

test("revised Goliaths unlock at total level five without requiring an ancestry choice or use", () => {
  for (const c of [mixed, base, { ...base, ruleset: undefined }, { ...base, ruleset: "2024" as never, level: 20 }]) {
    assert.deepEqual(largeForm(c), { available: true, active: false });
  }
  for (const patch of [{ ruleset: "5e-2014" }, { ruleset: "unknown" }, { species: "Human" },
    { level: 4 }, { level: 5.5 }, { level: 21 }, { progression: null }, { progression: mixed.progression, level: 6 }]) {
    const c = { ...base, ...patch } as SurvivalSheet;
    assert.equal(largeForm(c), undefined);
    assert.throws(() => largeFormPatch(c, true));
  }
});

test("ending Large Form retains its one use, independent of Giant Ancestry", () => {
  assert.deepEqual(largeFormPatch(mixed, true), { usesUsed: active.usesUsed });
  assert.deepEqual(largeForm(active), { active: true, available: false });
  assert.deepEqual(largeFormPatch(active, false), { usesUsed: ended.usesUsed });
  assert.deepEqual(largeForm(ended), { active: false, available: false });
  assert.throws(() => largeFormPatch(mixed, false));
  assert.throws(() => largeFormPatch(active, true));
  assert.throws(() => largeFormPatch(ended, false));
  assert.throws(() => largeFormPatch(ended, true));
  assert.deepEqual(mixed.usesUsed, { "Giant Ancestry": 3 });
});

test("invalid or incapacitated health prevents activation, not ending an existing form", () => {
  for (const patch of [{ currentHp: 0 }, { currentHp: 41 }, { maxHp: NaN }, { tempHp: -1 }, { exhaustion: 6 },
    { exhaustion: -1 }, { deathSaves: { fail: 3, success: 0 } }, { deathSaves: null }]) {
    const c = { ...mixed, ...patch } as SurvivalSheet;
    assert.ok(!largeForm(c)?.available);
    assert.throws(() => largeFormPatch(c, true));
    assert.deepEqual(largeFormPatch({ ...active, ...patch } as SurvivalSheet, false), { usesUsed: ended.usesUsed });
  }
});

test("invalid counters and an active form without a spend fail closed", () => {
  for (const usesUsed of [null, [], { "Large Form:active": 1 },
    ...[null, -1, 0.5, 2, "1"].flatMap(n => [{ "Large Form": n }, { "Large Form": 1, "Large Form:active": n }])]) {
    const c = { ...base, usesUsed } as SurvivalSheet;
    assert.equal(largeForm(c), undefined);
    assert.throws(() => largeFormPatch(c, true));
    assert.throws(() => largeFormPatch(c, false));
  }
});

function transaction(snapshots: (SurvivalSheet | undefined)[], id = "g") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("retry preserves other counters; start atomically writes both flags and end only clears active", async () => {
  const start = transaction([base, { ...base, usesUsed: { "Giant Ancestry": 1 } }]);
  await claimLargeForm(start.target, base, true);
  const fields = [["usesUsed", "Large Form"], 1, ["usesUsed", "Large Form:active"], 1, "updatedAt"];
  assert.deepEqual(start.writes.map(args => args.slice(0, -1)), [fields, fields]);
  const end = transaction([active]);
  await claimLargeForm(end.target, active, false);
  assert.deepEqual(end.writes.map(args => args.slice(0, -1)), [[["usesUsed", "Large Form:active"], 0, "updatedAt"]]);
});

test("stale identity, class tracks, species, health and counters abort activation", async () => {
  for (const patch of [{ id: "other" }, { ownerId: "other" }, { campaignId: "other" }, { ruleset: "5e-2014" as const },
    { progression: { ...mixed.progression!, last: "Rogue" } }, { species: "Human" }, { currentHp: 23 }, { maxHp: 41 },
    { tempHp: 1 }, { exhaustion: 1 }, { deathSaves: { success: 1, fail: 0 } }, { usesUsed: ended.usesUsed }]) {
    const { target, writes } = transaction([{ ...mixed, ...patch }]);
    await assert.rejects(claimLargeForm(target, mixed, true));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimLargeForm(transaction([undefined]).target, mixed, true));
  await assert.rejects(claimLargeForm(transaction([mixed], "other").target, mixed, true));
});

test("a competing start, end or rest invalidates a retry", async () => {
  for (const [original, next, start] of [[mixed, active, true], [active, ended, false], [active, mixed, false]] as const) {
    const { target, writes } = transaction([original, next]);
    await assert.rejects(claimLargeForm(target, original, start));
    assert.equal(writes.length, 1); // Only the discarded first attempt queued a write.
  }
});
