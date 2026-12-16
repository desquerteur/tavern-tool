import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { barbarianRage } = await import("../src/rules/barbarianRage.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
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
const { ragePatch, claimRage } = await import("../src/lib/barbarianRagePlay.ts");
hooks.deregister();

const hero = { id: "b", ownerId: "player", className: "Barbarian", level: 15, ruleset: "5e-2024",
  currentHp: 10, maxHp: 40, tempHp: 3, usesUsed: { Rage: 3, other: 2 }, concentration: "Bless" } as SurvivalSheet;
const classic = { ...hero, ruleset: "5e-2014" as const };
const mixed: SurvivalSheet = { ...hero, className: "Rogue", level: 20, progression: {
  order: ["Rogue", "Barbarian"], last: "Barbarian", levels: { Rogue: 14, Barbarian: 6 },
  secondary: { Barbarian: { features: [], spells: [] } },
} };

test("Rage uses the Barbarian track for the pool, damage and initiative unlock", () => {
  for (const [level, max, damage] of [[1, 2, 2], [3, 3, 2], [6, 4, 2], [9, 4, 3], [12, 5, 3],
    [15, 5, 3], [16, 5, 4], [17, 6, 4], [20, 6, 4]]) {
    const pool = barbarianRage({ ...hero, level, usesUsed: { Rage: max } })!;
    assert.equal(pool.max, max);
    assert.equal(pool.damage, damage);
    assert.equal(pool.available, false);
    assert.equal(pool.recover, level >= 15);
  }
  assert.equal(barbarianRage(mixed)?.damage, 2);
  assert.equal(barbarianRage(mixed)?.max, 4);
  assert.throws(() => ragePatch(mixed, "recover"));
  assert.deepEqual(ragePatch(mixed, "start"), { usesUsed: { Rage: 4, other: 2 }, concentration: "" });
  assert.throws(() => ragePatch({ ...mixed, usesUsed: { Rage: 4 } }, "start"));
  assert.deepEqual(ragePatch({ ...hero, usesUsed: undefined, concentration: "" }, "start"), { usesUsed: { Rage: 1 } });
});

test("2014 level 20 has no counter and can still end concentration", () => {
  const unlimited = { ...classic, level: 20 };
  assert.equal(barbarianRage(unlimited)?.unlimited, true);
  assert.deepEqual(ragePatch(unlimited, "start"), { concentration: "" });
  assert.deepEqual(ragePatch({ ...unlimited, concentration: "" }, "start"), {});
  assert.throws(() => ragePatch(unlimited, "recover"));
  assert.deepEqual(ragePatch({ ...classic, level: 19 }, "start"), { usesUsed: { Rage: 4, other: 2 }, concentration: "" });
});

test("heavy armor blocks only revised entry, not initiative recovery or legacy entry", () => {
  const armor = { equipped: true, armor: { type: "heavy", ac: 18 } } as const;
  for (const gear of [{ equipment: ["Chain Mail +1"] }, { items: [armor] as SurvivalSheet["items"] }]) {
    const heavy = { ...hero, ...gear };
    assert.equal(barbarianRage(heavy)?.heavy, true);
    assert.equal(barbarianRage(heavy)?.available, false);
    assert.throws(() => ragePatch(heavy, "start"));
    assert.equal(barbarianRage(heavy)?.recover, true);
    assert.equal(barbarianRage({ ...classic, ...gear })?.available, true);
  }
  assert.equal(barbarianRage({ ...hero, equipment: ["Shield", "Half Plate"],
    items: [{ ...armor, equipped: false }] as SurvivalSheet["items"] })?.heavy, false);
});

test("Persistent Rage refills spent uses only once per Long Rest and never breaks concentration", () => {
  const patch = ragePatch(hero, "recover");
  assert.deepEqual(patch, { usesUsed: { Rage: 0, "Persistent Rage": 1, other: 2 } });
  assert.throws(() => ragePatch(classic, "recover"));
  assert.throws(() => ragePatch({ ...hero, usesUsed: {} }, "recover"));
  const spent = { ...hero, usesUsed: { Rage: 2, "Persistent Rage": 1 } };
  assert.throws(() => ragePatch(spent, "recover"));
  assert.deepEqual(rechargeShort(spent), { Rage: 1 });
  assert.deepEqual(rechargeLong(spent), {});
  assert.equal(barbarianRage({ ...hero, usesUsed: { ...rechargeLong(spent), Rage: 1 } })?.recover, true);
});

test("invalid tracks, counters and health cannot grant either action", () => {
  for (const c of [{ ...hero, className: "Rogue" }, { ...mixed, level: 19 }, { ...hero, level: 21 },
    { ...hero, usesUsed: null as never }, { ...hero, usesUsed: [] as never },
    { ...hero, currentHp: 41 }, { ...hero, currentHp: 0 }, { ...hero, maxHp: NaN },
    { ...hero, tempHp: -1 }, { ...hero, exhaustion: 6 }, { ...hero, deathSaves: { success: 0, fail: 3 } },
    ...[null, -1, 0.5, 6, "1"].map(n => ({ ...hero, usesUsed: { Rage: n as number } })),
    ...[null, -1, 0.5, 2, "1"].map(n => ({ ...hero, usesUsed: { Rage: 1, "Persistent Rage": n as number } }))]) {
    assert.equal(barbarianRage(c), undefined);
    assert.throws(() => ragePatch(c, "start"));
    assert.throws(() => ragePatch(c, "recover"));
  }
  assert.throws(() => ragePatch(hero, "other" as never));
});

function transaction(current: SurvivalSheet, id = "b") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { current, writes }, id } as unknown as DocumentReference };
}

test("single atomic writes leave unrelated counters and recovery concentration untouched", async () => {
  const a = transaction({ ...hero, usesUsed: { Rage: 3, other: 4 } });
  await claimRage(a.target, hero, "start");
  assert.deepEqual(a.writes.map(args => args.slice(0, -1)), [[["usesUsed", "Rage"], 4, "concentration", "", "updatedAt"]]);
  const b = transaction(hero);
  await claimRage(b.target, hero, "recover");
  assert.deepEqual(b.writes.map(args => args.slice(0, -1)), [[["usesUsed", "Rage"], 0,
    ["usesUsed", "Persistent Rage"], 1, "updatedAt"]]);
  const unlimited = { ...classic, level: 20 };
  const c = transaction(unlimited);
  await claimRage(c.target, unlimited, "start");
  assert.deepEqual(c.writes.map(args => args.slice(0, -1)), [["concentration", "", "updatedAt"]]);
  const free = { ...unlimited, concentration: "" };
  const d = transaction(free);
  await claimRage(d.target, free, "start");
  assert.deepEqual(d.writes, []);
});

test("fresh snapshot must agree on identity, class, health, armor, concentration and counters", async () => {
  for (const patch of [{ ownerId: "other" }, { id: "other" }, { campaignId: "next" },
    { ruleset: "5e-2014" as const }, { level: 17 }, { progression: mixed.progression },
    { currentHp: 2 }, { maxHp: 41 }, { tempHp: 2 }, { exhaustion: 1 }, { deathSaves: { success: 1, fail: 1 } },
    { concentration: "Fly" }, { spellCasts: { [hero.concentration!]: 2 } }, { usesUsed: { Rage: 2 } }, { usesUsed: { Rage: 3, "Persistent Rage": 1 } }]) {
    const { target, writes } = transaction({ ...hero, ...patch });
    await assert.rejects(claimRage(target, hero, "start"));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimRage(transaction(hero, "other").target, hero, "start"));
  await assert.rejects(claimRage(transaction({ ...classic, equipment: ["Plate"] }).target, classic, "start"));
  await assert.rejects(claimRage(transaction({ ...hero, usesUsed: { Rage: 4 } }).target, hero, "recover"));
});
