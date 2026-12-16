import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import type { MonkChoice } from "../src/rules/monkInitiative";

const { monkInitiative } = await import("../src/rules/monkInitiative.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const focus = "Focus Points";
const ki = "Ki Points";
const metabolism = "Uncanny Metabolism";
const perfect = { kind: "perfect" } as const;
const heal = { kind: "metabolism", rolled: 5 } as const;
const monk = { id: "m", ownerId: "player", className: "Monk", level: 15, ruleset: "5e-2024",
  currentHp: 10, maxHp: 40, tempHp: 3, usesUsed: { [focus]: 13, other: 2 } } as SurvivalSheet;
const classic = { ...monk, ruleset: "5e-2014" as const, level: 20, usesUsed: { [ki]: 20 } };
const mixed: SurvivalSheet = { ...monk, className: "Rogue", level: 18, progression: {
  order: ["Rogue", "Monk"], last: "Monk", levels: { Rogue: 14, Monk: 4 },
  secondary: { Monk: { features: [], spells: [] } },
}, usesUsed: { [focus]: 4 } };
const down = { ...mixed, currentHp: 0, deathSaves: { success: 2, fail: 1 } };

test("only level 20 classic Monks with no Ki left regain four", () => {
  assert.equal(monkInitiative({ ...classic, level: 19, usesUsed: { [ki]: 19 } }), undefined);
  assert.deepEqual(monkInitiative(classic), { level: 20, old: true, key: ki, spent: 20,
    die: 10, metabolism: false, perfect: 4, used: false });
  assert.equal(monkInitiative({ ...classic, usesUsed: { [ki]: 19 } })?.perfect, 0);
});

test("revised Martial Arts thresholds and secondary Monk levels control recovery", () => {
  assert.equal(monkInitiative({ ...monk, level: 1, usesUsed: {} }), undefined);
  for (const [level, die] of [[2, 6], [4, 6], [5, 8], [10, 8], [11, 10], [16, 10], [17, 12], [20, 12]]) {
    assert.equal(monkInitiative({ ...monk, level, usesUsed: {} })?.die, die);
  }
  assert.deepEqual(monkInitiative(mixed), { level: 4, old: false, key: focus, spent: 4,
    die: 6, metabolism: true, perfect: 0, used: false });
});

test("Perfect Focus restores to four at Monk 15+, even after Metabolism", () => {
  assert.equal(monkInitiative({ ...monk, level: 14 })?.perfect, 0);
  for (const remaining of [0, 1, 2, 3, 4, 5]) {
    const pool = monkInitiative({ ...monk, usesUsed: { [focus]: 15 - remaining, [metabolism]: 1 } });
    assert.equal(pool?.perfect, Math.max(0, 4 - remaining));
    assert.equal(pool?.used, true);
    assert.equal(pool?.metabolism, false);
  }
});

test("invalid tracks, counters, HP, exhaustion and death saves prevent recovery", () => {
  for (const c of [{ ...monk, className: "Rogue" }, { ...mixed, level: 19 }, { ...monk, level: 21 },
    { ...monk, usesUsed: null as never }, { ...monk, usesUsed: [] as never },
    { ...monk, currentHp: 41 }, { ...monk, currentHp: -1 }, { ...monk, maxHp: NaN },
    { ...monk, tempHp: -1 }, { ...monk, exhaustion: 6 }, { ...monk, exhaustion: 1.5 },
    { ...down, deathSaves: { success: 0, fail: 3 } }, { ...down, deathSaves: { success: 4, fail: 1 } },
    ...[null, -1, 0.5, 16, "1"].map(n => ({ ...monk, usesUsed: { [focus]: n as number } })),
    ...[null, -1, 0.5, 2, "1"].map(n => ({ ...monk, usesUsed: { [metabolism]: n as number } }))]) {
    assert.equal(monkInitiative(c), undefined);
  }
});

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
const { monkPatch, claimMonk } = await import("../src/lib/monkInitiativePlay.ts");
hooks.deregister();

test("perfect recoveries change only the point pool", () => {
  assert.deepEqual(monkPatch(classic, perfect), { usesUsed: { [ki]: 16 } });
  assert.deepEqual(monkPatch(monk, perfect), { usesUsed: { [focus]: 11, other: 2 } });
  assert.throws(() => monkPatch({ ...monk, usesUsed: { [focus]: 11 } }, perfect));
  assert.throws(() => monkPatch(mixed, perfect));
  assert.throws(() => monkPatch(classic, heal));
});

test("Metabolism heals by Monk level plus the die, resets saves at zero and respects the cap", () => {
  const usesUsed = { [focus]: 0, [metabolism]: 1 };
  assert.deepEqual(monkPatch(down, heal), { currentHp: 9, deathSaves: { success: 0, fail: 0 }, usesUsed });
  assert.deepEqual(monkPatch({ ...mixed, currentHp: 39 }, heal), { currentHp: 40, usesUsed });
  assert.deepEqual(monkPatch({ ...mixed, currentHp: 40 }, heal), { usesUsed });
  const spent = { ...mixed, usesUsed: { ...usesUsed, [focus]: 2 } };
  assert.throws(() => monkPatch(spent, heal));
  assert.deepEqual(rechargeShort(spent), { [focus]: 0 });
  assert.deepEqual(rechargeLong(spent), {});
});

test("requires spent Focus and a valid die even at full HP", () => {
  assert.throws(() => monkPatch({ ...monk, usesUsed: {} }, heal));
  for (const choice of [null, { kind: "other", rolled: 1 },
    ...[0, 1.5, 7, NaN, "1"].map(rolled => ({ ...heal, rolled }))]) {
    assert.throws(() => monkPatch({ ...mixed, currentHp: 40 }, choice as MonkChoice));
  }
});

function transaction(current: SurvivalSheet, id = "m") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { current, writes }, id } as unknown as DocumentReference };
}

test("atomic writes patch only changed fields, leaving concurrent edits to other counters intact", async () => {
  const a = transaction({ ...down, usesUsed: { ...down.usesUsed, other: 4 } });
  await claimMonk(a.target, down, heal);
  assert.deepEqual(a.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 0,
    ["usesUsed", metabolism], 1, "currentHp", 9, "deathSaves", { success: 0, fail: 0 }, "updatedAt"]]);
  const b = transaction(monk);
  await claimMonk(b.target, monk, perfect);
  assert.deepEqual(b.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 11, "updatedAt"]]);
});

test("stale identity, class progression, health or either counter abort the claim", async () => {
  for (const patch of [{ ownerId: "other" }, { id: "other" }, { campaignId: "next" },
    { ruleset: "5e-2014" as const }, { level: 17 }, { progression: { ...mixed.progression!, last: "Rogue" } },
    { currentHp: 2 }, { maxHp: 41 }, { tempHp: 2 }, { exhaustion: 1 }, { deathSaves: { success: 1, fail: 1 } },
    { deathSaves: { success: 2, fail: 2 } }, { usesUsed: { [focus]: 3 } },
    { usesUsed: { [focus]: 4, [metabolism]: 1 } }]) {
    const { target, writes } = transaction({ ...down, ...patch });
    await assert.rejects(claimMonk(target, down, heal));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimMonk(transaction(monk, "other").target, monk, perfect));
  const spent = transaction({ ...monk, usesUsed: { ...monk.usesUsed, [metabolism]: 1 } });
  await assert.rejects(claimMonk(spent.target, monk, perfect));
});
