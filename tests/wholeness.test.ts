import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { wholeness } = await import("../src/rules/wholeness.ts");
const key = "Wholeness of Body";
const monk = { id: "m", ownerId: "player", className: "Monk", subclass: "Warrior of the Open Hand",
  level: 6, ruleset: "5e-2024", abilities: { wis: 16 }, currentHp: 10, maxHp: 61, tempHp: 3 } as SurvivalSheet;
const classic: SurvivalSheet = { ...monk, ruleset: "5e-2014", subclass: "Way of the Open Hand" };
const mixed: SurvivalSheet = { ...monk, className: "Rogue", subclass: "Thief", level: 17, progression: {
  order: ["Rogue", "Monk"], last: "Monk", levels: { Rogue: 11, Monk: 6 },
  secondary: { Monk: { features: [], spells: [], subclass: monk.subclass } },
} };
const equipped: SurvivalSheet = { ...mixed, items: [{ id: "1", name: "Charm", qty: 1, category: "magic",
  equipped: true, effects: [{ kind: "ability", ability: "wis", mode: "bonus", value: 4 }] }] };

test("only the edition's Open Hand subclass grants healing at Monk level six", () => {
  for (const c of [{ ...monk, level: 5 }, { ...classic, level: 5 }, { ...monk, className: "Fighter" },
    { ...monk, subclass: classic.subclass }, { ...classic, subclass: monk.subclass }, { ...mixed, level: 18 },
    { ...mixed, progression: { ...mixed.progression!, levels: { Rogue: 12, Monk: 5 } } },
    { ...mixed, subclass: monk.subclass, progression: { ...mixed.progression!,
      secondary: { Monk: { features: [], spells: [] } } } }]) assert.equal(wholeness(c), undefined);
  assert.deepEqual(wholeness(equipped), { old: false, level: 6, max: 5, used: 0, die: 8, wis: 5, available: true });
});

test("losing a Wisdom bonus never refunds spent uses or makes the sheet unusable", () => {
  const spent = { [key]: 4 };
  assert.equal(wholeness({ ...equipped, usesUsed: spent })?.available, true);
  assert.deepEqual(wholeness({ ...mixed, usesUsed: spent }),
    { old: false, level: 6, max: 3, used: 4, die: 8, wis: 3, available: false });
});

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const doc = () => { throw new Error("solo sheets never read a campaign"); };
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
const { wholenessPatch, claimWholeness } = await import("../src/lib/wholenessPlay.ts");
hooks.deregister();

test("classic healing uses three times Monk level once and caps at the exhausted HP maximum", () => {
  const secondary = { ...mixed, ruleset: classic.ruleset, progression: { ...mixed.progression!,
    secondary: { Monk: { features: [], spells: [], subclass: classic.subclass } } } };
  const usesUsed = { [key]: 1 };
  assert.deepEqual(wholenessPatch(secondary), { currentHp: 28, usesUsed });
  assert.equal(wholeness(classic)?.max, 1);
  assert.deepEqual(wholenessPatch({ ...classic, exhaustion: 4, currentHp: 24 }), { currentHp: 30, usesUsed });
  assert.throws(() => wholenessPatch({ ...classic, usesUsed }));
  assert.throws(() => wholenessPatch(classic, 1));
});

test("revised healing uses the supplied Martial Arts face plus effective Wisdom, minimum one", () => {
  for (const [level, die] of [[6, 8], [10, 8], [11, 10], [16, 10], [17, 12]]) {
    assert.equal(wholenessPatch({ ...monk, level }, die).currentHp, 13 + die);
    assert.throws(() => wholenessPatch({ ...monk, level }, die + 1));
  }
  assert.deepEqual(wholenessPatch({ ...equipped, usesUsed: { other: 2, [key]: 4 } }, 8),
    { currentHp: 23, usesUsed: { other: 2, [key]: 5 } });
  assert.equal(wholenessPatch({ ...monk, currentHp: 60, exhaustion: 5 }, 8).currentHp, 61);
  const low = { ...monk, abilities: { ...monk.abilities, wis: 6 } };
  assert.equal(wholeness(low)?.max, 1);
  assert.equal(wholenessPatch(low, 1).currentHp, 11);
  for (const face of [undefined, null, "1", 0, 1.5, NaN, 9]) assert.throws(() => wholenessPatch(mixed, face as number));
});

test("down, dead, full, spent and malformed sheets cannot spend a use", () => {
  for (const c of [{ ...monk, currentHp: 0 }, { ...monk, currentHp: 61 }, { ...classic, exhaustion: 4, currentHp: 30 },
    { ...monk, exhaustion: 6 }, { ...monk, deathSaves: { success: 0, fail: 3 } }, { ...monk, usesUsed: { [key]: 3 } },
    { ...monk, currentHp: -1 }, { ...monk, maxHp: NaN }, { ...monk, tempHp: -1 }, { ...monk, exhaustion: 1.5 },
    { ...monk, deathSaves: { success: 4, fail: 1 } }, { ...monk, abilities: { ...monk.abilities, wis: NaN } },
    { ...equipped, abilities: { ...monk.abilities, wis: 0 } }, { ...monk, items: null as never },
    { ...monk, usesUsed: [] as never }, { ...monk, usesUsed: null as never },
    ...[null, -1, 0.5, "1"].map(n => ({ ...monk, usesUsed: { [key]: n as number } }))]) {
    assert.ok(!wholeness(c)?.available);
    assert.throws(() => wholenessPatch(c, c.ruleset === "5e-2014" ? undefined : 4));
  }
});

function transaction(snapshots: SurvivalSheet[], id = "m") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("retries reuse the roll, changing only this counter, HP and timestamp", async () => {
  const { target, writes } = transaction([mixed, { ...mixed, usesUsed: { other: 4 } }]);
  await claimWholeness(target, mixed, 4);
  const fields = [["usesUsed", key], 1, "currentHp", 17, "updatedAt"];
  assert.deepEqual(writes.map(args => args.slice(0, -1)), [fields, fields]);
});

test("stale identity, subclass, progression, stats, equipment, health or use count aborts before writing", async () => {
  for (const patch of [{ ownerId: "other" }, { id: "other" }, { campaignId: "next" }, { subclass: "Other" },
    { ruleset: "5e-2014" as const }, { level: 18 }, { progression: { ...mixed.progression!, last: "Rogue" } },
    { abilities: { ...mixed.abilities, wis: 17 } }, { items: [] }, { items: equipped.items }, { currentHp: 9 }, { maxHp: 60 },
    { tempHp: 2 }, { exhaustion: 1 }, { deathSaves: { success: 1, fail: 0 } }, { usesUsed: { [key]: 1 } }]) {
    const { target, writes } = transaction([{ ...mixed, ...patch }]);
    await assert.rejects(claimWholeness(target, mixed, 4));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimWholeness(transaction([mixed], "other").target, mixed, 4));
});
