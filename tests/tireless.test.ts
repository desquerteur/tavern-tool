import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const ranger = { id: "r", ownerId: "player", className: "Ranger", ruleset: "5e-2024",
  level: 10, abilities: { wis: 16 }, currentHp: 60, maxHp: 60, tempHp: 0 } as SurvivalSheet;
const mixed: SurvivalSheet = { ...ranger, className: "Rogue", level: 14, progression: {
  order: ["Rogue", "Ranger"], last: "Ranger", levels: { Rogue: 4, Ranger: 10 },
  secondary: { Ranger: { features: [], spells: [] } },
} };
const equipped: SurvivalSheet = { ...mixed, items: [{ id: "1", name: "Charm", qty: 1, category: "magic",
  equipped: true, effects: [{ kind: "ability", ability: "wis", mode: "bonus", value: 4 }] }] };
const protectedRanger = { ...mixed, tempHp: 6, usesUsed: { Tireless: 2 } };
const spent = { ...protectedRanger, usesUsed: { Tireless: 3, other: 2 } };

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
const { tireless } = await import("../src/rules/tireless.ts");
const { tirelessPatch, claimTireless, claimTirelessReplacement } = await import("../src/lib/tirelessPlay.ts");
hooks.deregister();

function transaction(snapshots: (SurvivalSheet | undefined)[], id = "r") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("Tireless requires 2024 Ranger level ten, not total level or feature text", () => {
  for (const c of [{ ...ranger, ruleset: "5e-2014" as const }, { ...ranger, level: 9 }, { ...mixed, level: 15 },
    { ...mixed, progression: { ...mixed.progression!, levels: { Rogue: 5, Ranger: 9 } } },
    { ...ranger, className: "Rogue", features: ["Tireless"] }]) assert.equal(tireless(c), undefined);
  assert.deepEqual(tireless(ranger), { level: 10, wis: 3, max: 3, used: 0, available: true });
  assert.deepEqual(tireless(equipped), { level: 10, wis: 5, max: 5, used: 0, available: true });
});

test("legacy sheets without a ruleset use the default 2024 edition", () => {
  assert.deepEqual(tirelessPatch({ ...ranger, ruleset: undefined }, 2), { usesUsed: { Tireless: 1 }, tempHp: 5 });
});

test("d8 plus effective Wisdom grants at least one temp HP and spends one use even at full HP", () => {
  const low = { ...ranger, abilities: { ...ranger.abilities, wis: 6 } };
  assert.equal(tireless(low)?.max, 1);
  assert.deepEqual(tirelessPatch(low, 1), { usesUsed: { Tireless: 1 }, tempHp: 1 });
  const usesUsed = { Tireless: 4, other: 2 };
  assert.deepEqual(tirelessPatch({ ...equipped, usesUsed }, 8), { usesUsed: { Tireless: 5, other: 2 }, tempHp: 13 });
  assert.deepEqual(tireless({ ...mixed, usesUsed }), { level: 10, wis: 3, max: 3, used: 4, available: false });
  for (const face of [null, undefined, "1", 0, 1.5, 9, NaN]) assert.throws(() => tirelessPatch(protectedRanger, face as number));
});

test("down, dead, spent and malformed sheets cannot spend a use", () => {
  for (const c of [spent, { ...ranger, currentHp: 0 }, { ...ranger, exhaustion: 6 },
    { ...ranger, deathSaves: { success: 0, fail: 3 } }, { ...ranger, currentHp: 61 }, { ...ranger, maxHp: NaN },
    { ...ranger, exhaustion: -1 }, { ...ranger, tempHp: -2 }, { ...ranger, deathSaves: { success: 4, fail: 0 } },
    { ...equipped, abilities: { ...ranger.abilities, wis: 0 } }, { ...ranger, items: null as never },
    { ...ranger, usesUsed: null as never }, { ...ranger, usesUsed: [] as never },
    ...[null, -1, 0.5, "1"].map(n => ({ ...ranger, usesUsed: { Tireless: n as number } }))]) {
    assert.ok(!tireless(c)?.available);
    assert.throws(() => tirelessPatch(c, 4));
  }
});

test("without temp HP retries apply the original roll atomically, preserving other counters", async () => {
  const { target, writes } = transaction([mixed, { ...mixed, usesUsed: { other: 3 } }]);
  await claimTireless(target, mixed, 4);
  const fields = [["usesUsed", "Tireless"], 1, "tempHp", 7, "updatedAt"];
  assert.deepEqual(writes.map(args => args.slice(0, -1)), [fields, fields]);
});

test("existing temp HP never stack or change automatically; replacing after the last use spends nothing", async () => {
  for (const [face, amount] of [[1, 4], [8, 11]]) {
    assert.deepEqual(tirelessPatch(protectedRanger, face), { usesUsed: { Tireless: 3 } });
    const first = transaction([protectedRanger]);
    await claimTireless(first.target, protectedRanger, face);
    assert.deepEqual(first.writes.map(args => args.slice(0, -1)), [[["usesUsed", "Tireless"], 3, "updatedAt"]]);
    const second = transaction([spent, { ...spent, usesUsed: { Tireless: 3, other: 4 } }]);
    await claimTirelessReplacement(second.target, protectedRanger, face);
    const fields = ["tempHp", amount, "updatedAt"];
    assert.deepEqual(second.writes.map(args => args.slice(0, -1)), [fields, fields]);
  }
});

test("both phases reject changed identity, class, stats, equipment, health, roll bounds and wrong use count", async () => {
  for (const [claim, snapshot] of [[claimTireless, protectedRanger], [claimTirelessReplacement, spent]] as const) {
    for (const patch of [{ ownerId: "other" }, { id: "other" }, { campaignId: "next" }, { subclass: "Other" },
      { className: "Bard" }, { ruleset: "5e-2014" as const }, { level: 15 }, { features: ["New"] },
      { progression: { ...mixed.progression!, last: "Rogue" } }, { abilities: { ...ranger.abilities, wis: 17 } },
      { items: equipped.items }, { equipment: ["Charm"] }, { currentHp: 59 }, { maxHp: 61 }, { tempHp: 5 },
      { exhaustion: 1 }, { deathSaves: { success: 1, fail: 0 } }, { usesUsed: { Tireless: 1 } }, { usesUsed: { Tireless: 4 } }]) {
      const { target, writes } = transaction([{ ...snapshot, ...patch }]);
      await assert.rejects(claim(target, protectedRanger, 4));
      assert.deepEqual(writes, []);
    }
    await assert.rejects(claim(transaction([undefined]).target, protectedRanger, 4));
    await assert.rejects(claim(transaction([snapshot], "other").target, protectedRanger, 4));
    await assert.rejects(claim(transaction([snapshot]).target, protectedRanger, 9));
  }
  await assert.rejects(claimTireless(transaction([spent]).target, protectedRanger, 4));
  await assert.rejects(claimTirelessReplacement(transaction([protectedRanger]).target, protectedRanger, 4));
  await assert.rejects(claimTirelessReplacement(transaction([{ ...ranger, usesUsed: { Tireless: 1 } }]).target, ranger, 4));
});
