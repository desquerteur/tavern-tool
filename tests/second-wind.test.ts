import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { WindChoice } from "../src/rules/secondWind";

const { secondWind } = await import("../src/rules/secondWind.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const key = "Second Wind";
const fighter = { ownerId: "player", className: "Fighter", level: 1, ruleset: "5e-2024",
  maxHp: 29, currentHp: 6, tempHp: 3 } as SheetCharacter;
const classic = { ...fighter, ruleset: "5e-2014" as const, level: 10, exhaustion: 4 };
const mixed: SheetCharacter = { ...fighter, className: "Rogue", level: 12, progression: {
  order: ["Rogue", "Fighter"], last: "Fighter", levels: { Rogue: 8, Fighter: 4 },
  secondary: { Fighter: { features: [], spells: [] } },
}, usesUsed: { [key]: 2, other: 3 } };

test("only revised Fighters unlock Tactical Mind at 2 and Shift at 5; capacity rises at 4 and 10", () => {
  assert.deepEqual(secondWind(classic), { old: true, level: 10, used: 0, max: 1, mind: false, shift: false });
  for (const [level, max, mind, shift] of [[1, 2, false, false], [2, 2, true, false], [3, 2, true, false],
    [4, 3, true, false], [5, 3, true, true], [9, 3, true, true], [10, 4, true, true]] as const) {
    assert.deepEqual(secondWind({ ...fighter, level }), { old: false, level, used: 0, max, mind, shift });
  }
});

test("secondary Fighter track sets capacity and unlocks; short rests recover one, long rests all", () => {
  assert.deepEqual(secondWind(mixed), { old: false, level: 4, used: 2, max: 3, mind: true, shift: false });
  assert.deepEqual(rechargeShort(mixed), { [key]: 1 });
  assert.deepEqual(rechargeLong(mixed), { other: 3 });
  const spent = { ...classic, usesUsed: { [key]: 1 } };
  assert.deepEqual(rechargeShort(spent), { [key]: 0 });
  assert.deepEqual(rechargeLong(spent), {});
});

test("non-Fighters, invalid levels, broken progressions and malformed counters have no pool", () => {
  for (const c of [{ ...fighter, className: "Rogue" }, { ...mixed, level: 11 }, { ...fighter, level: 0 },
    { ...fighter, usesUsed: null as never }, { ...fighter, usesUsed: [] as never },
    ...[null, -1, 0.5, 3, "1"].map(n => ({ ...fighter, usesUsed: { [key]: n as number } }))]) {
    assert.equal(secondWind(c), undefined);
  }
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
const { windPatch, claimWind } = await import("../src/lib/secondWindPlay.ts");
hooks.deregister();

const heal = { kind: "heal", rolled: 1 } as const;
const mind = { kind: "mind", rolled: 6 } as const;
const miss = { ...mind, needed: 7 };
const down = { ...mixed, currentHp: 0, deathSaves: { success: 2, fail: 1 } };

test("healing adds Fighter level only, preserves other counters and clears death saves from zero", () => {
  assert.deepEqual(windPatch(mixed, heal), { usesUsed: { [key]: 3, other: 3 }, currentHp: 11 });
  assert.deepEqual(windPatch(down, { ...heal, rolled: 10 }), {
    usesUsed: { [key]: 3, other: 3 }, currentHp: 14, deathSaves: { success: 0, fail: 0 },
  });
});

test("classic exhaustion caps healing even before engine load; full and above-cap HP never decrease", () => {
  assert.deepEqual(windPatch(classic, heal), { usesUsed: { [key]: 1 }, currentHp: 14 });
  const revised = { ...classic, ruleset: "5e-2024" as const };
  assert.equal(windPatch(revised, heal).currentHp, 17);
  for (const c of [{ ...classic, currentHp: 20 }, { ...revised, currentHp: 29 }, { ...revised, currentHp: 28 }]) {
    const patch = windPatch(c, heal);
    assert.deepEqual(patch.usesUsed, { [key]: 1 });
    assert.equal(patch.currentHp ?? c.currentHp, c.ruleset === "5e-2014" ? 20 : 29);
  }
});

test("Tactical Mind compares the raw die, spends on ties or manual checks, and never heals", () => {
  assert.deepEqual(windPatch(down, miss), {});
  assert.deepEqual(windPatch(down, { ...mind, needed: 6 }), { usesUsed: { [key]: 3, other: 3 } });
  assert.deepEqual(windPatch(down, mind), { usesUsed: { [key]: 3, other: 3 } });
  assert.throws(() => windPatch(fighter, mind));
  assert.throws(() => windPatch(classic, mind));
  for (const choice of [heal, mind, miss]) assert.throws(() => windPatch({ ...mixed, usesUsed: { [key]: 3 } }, choice));
});

test("reject malformed choices, raw d10s, gaps and healing inputs", () => {
  for (const choice of [null, { kind: "other", rolled: 1 }, ...[0, -1, 0.5, 11, NaN, "1"].flatMap(rolled =>
    [{ ...heal, rolled }, { ...mind, rolled }]), ...[0, -1, null, 0.5, "1", Infinity, 2 ** 53].map(needed =>
    ({ ...mind, needed }))]) assert.throws(() => windPatch(mixed, choice as WindChoice));
  for (const c of [{ ...mixed, currentHp: -1 }, { ...mixed, currentHp: 1.5 }, { ...mixed, maxHp: 0 },
    { ...mixed, maxHp: NaN }, { ...classic, exhaustion: NaN }]) assert.throws(() => windPatch(c, heal));
});

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (expected: SheetCharacter, choice: WindChoice) =>
    claimWind(target, expected, choice) };
}

test("one narrow atomic update per spend; unrelated counters and HP during checks remain untouched", async () => {
  const tx = transaction({ ...down, usesUsed: { [key]: 2, other: 1 } });
  await tx.claim(down, heal);
  assert.deepEqual(tx.writes, [[["usesUsed", key], 3, "currentHp", 5, "deathSaves", { success: 0, fail: 0 },
    "updatedAt", tx.writes[0].at(-1)]]);
  const check = transaction(mixed);
  await check.claim(down, miss);
  assert.deepEqual(check.writes, []);
  await check.claim(down, mind);
  assert.deepEqual(check.writes, [[["usesUsed", key], 3, "updatedAt", check.writes[0].at(-1)]]);
});

test("stale owner, progression, edition or counter rejects even a no-charge check", async () => {
  for (const current of [undefined, { ...mixed, ownerId: "other" }, { ...mixed, features: ["changed"] },
    { ...mixed, progression: { ...mixed.progression!, levels: { Rogue: 7, Fighter: 5 } } },
    { ...mixed, ruleset: "5e-2014" as const }, { ...mixed, usesUsed: { [key]: 1 } }]) {
    const tx = transaction(current);
    for (const choice of [heal, mind, miss]) await assert.rejects(tx.claim(mixed, choice));
    assert.deepEqual(tx.writes, []);
  }
});

test("reject healing with changed HP, exhaustion or death saves", async () => {
  for (const current of [{ ...down, currentHp: 1 }, { ...down, maxHp: 30 }, { ...down, exhaustion: 1 },
    { ...down, deathSaves: { success: 2, fail: 2 } }, { ...down, deathSaves: { success: 1, fail: 1 } }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(down, heal));
    assert.deepEqual(tx.writes, []);
  }
});
