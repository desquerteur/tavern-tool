import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { draconicFlight, isFlightEligible } = await import("../src/rules/largeForm.ts");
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
const { flightPatch, claimFlight } = await import("../src/lib/largeFormPlay.ts");
hooks.deregister();

const base = { id: "d", ownerId: "player", ruleset: "5e-2024", species: "Dragonborn", className: "Rogue",
  level: 5, maxHp: 40, currentHp: 24, features: [], usesUsed: { "Breath Weapon": 3 } } as SurvivalSheet;
const mixed: SurvivalSheet = { ...base, progression: {
  order: ["Rogue", "Fighter"], levels: { Rogue: 3, Fighter: 2 }, last: "Fighter",
  secondary: { Fighter: { features: [], spells: [] } },
} };
const active = { ...mixed, usesUsed: { "Breath Weapon": 3, "Draconic Flight": 1, "Draconic Flight:active": 1 } };
const ended = { ...mixed, usesUsed: { ...active.usesUsed, "Draconic Flight:active": 0 } };

test("revised Dragonborn unlock flight at character level five independent of breath and ancestry", () => {
  for (const c of [base, mixed, { ...base, ruleset: undefined }, { ...base, ruleset: "2024" as never, level: 20,
    features: ["Draconic Ancestry: Red (Dragonborn)"] }]) {
    assert.ok(isFlightEligible(c));
    assert.deepEqual(draconicFlight(c), { available: true, active: false });
  }
  for (const patch of [{ species: "Goliath" }, { ruleset: "5e-2014" }, { ruleset: "2014" }, { ruleset: "unknown" },
    { level: 4 }, { level: 5.5 }, { level: 21 }, { progression: null }, { progression: mixed.progression, level: 6 }]) {
    const c = { ...base, ...patch } as SurvivalSheet;
    assert.equal(draconicFlight(c), undefined);
    assert.throws(() => flightPatch(c, true));
  }
});

test("retracting wings ends flight without restoring the use or touching breath", () => {
  assert.deepEqual(flightPatch(mixed, true), { usesUsed: active.usesUsed });
  assert.deepEqual(draconicFlight(active), { active: true, available: false });
  assert.deepEqual(flightPatch(active, false), { usesUsed: ended.usesUsed });
  assert.deepEqual(draconicFlight(ended), { active: false, available: false });
  assert.throws(() => flightPatch(mixed, false));
  assert.throws(() => flightPatch(active, true));
  assert.throws(() => flightPatch(ended, true));
  assert.throws(() => flightPatch(ended, false));
});

test("incapacitated or malformed health blocks starting, never clearing persisted wings", () => {
  for (const patch of [{ currentHp: 0, tempHp: 5 }, { currentHp: 41 }, { maxHp: NaN }, { tempHp: -1 },
    { exhaustion: 6 }, { deathSaves: { fail: 3, success: 0 } }, { deathSaves: null }]) {
    assert.throws(() => flightPatch({ ...mixed, ...patch } as SurvivalSheet, true));
    assert.deepEqual(flightPatch({ ...active, ...patch } as SurvivalSheet, false), { usesUsed: ended.usesUsed });
  }
});

test("corrupt flight flags cannot start a second flight or issue a spend", () => {
  for (const usesUsed of [null, [], { "Draconic Flight:active": 1 }, { "Draconic Flight": -1 },
    { "Draconic Flight": "1" }, { "Draconic Flight": 1, "Draconic Flight:active": 2 }]) {
    const c = { ...base, usesUsed } as SurvivalSheet;
    assert.equal(draconicFlight(c), undefined);
    assert.throws(() => flightPatch(c, true));
    assert.throws(() => flightPatch(c, false));
  }
});

function transaction(...snapshots: SurvivalSheet[]) {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id: "d" } as unknown as DocumentReference };
}

test("flight transactions write only flight paths and allow clearing after HP changes", async () => {
  const start = transaction({ ...mixed, usesUsed: { "Breath Weapon": 1 } });
  await claimFlight(start.target, mixed, true);
  assert.deepEqual(start.writes.map(args => args.slice(0, -1)), [
    [["usesUsed", "Draconic Flight"], 1, ["usesUsed", "Draconic Flight:active"], 1, "updatedAt"],
  ]);
  const end = transaction({ ...active, currentHp: 0 });
  await claimFlight(end.target, active, false);
  assert.deepEqual(end.writes.map(args => args.slice(0, -1)), [[["usesUsed", "Draconic Flight:active"], 0, "updatedAt"]]);
});

test("competing flight, rest and character changes invalidate retries", async () => {
  for (const [original, next, start] of [[mixed, active, true], [active, ended, false], [active, mixed, false],
    [mixed, { ...mixed, currentHp: 23 }, true], [mixed, { ...mixed, species: "Goliath" }, true],
    [mixed, { ...mixed, ownerId: "other" }, true]] as const) {
    const { target, writes } = transaction(original, next);
    await assert.rejects(claimFlight(target, original, start));
    assert.equal(writes.length, 1);
  }
});
