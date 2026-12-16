import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { FighterAction } from "../src/rules/fighterActions";

const { fighterAction } = await import("../src/rules/fighterActions.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const surge = "Action Surge";
const reroll = "Indomitable";
const actions = [surge, reroll] as const;
const fighter = { ownerId: "player", className: "Fighter", level: 17, ruleset: "5e-2024",
  abilities: { str: 16, dex: 10, con: 12, int: 9, wis: 14, cha: 10 }, savingThrows: ["str", "con"],
  equipment: [], items: [{ id: "ring", name: "Ring of Protection", qty: 1, category: "magic", equipped: true }],
} as SheetCharacter;
const mixed: SheetCharacter = { ...fighter, className: "Rogue", progression: {
  order: ["Rogue", "Fighter"], last: "Fighter", levels: { Rogue: 4, Fighter: 13 },
  secondary: { Fighter: { features: [], spells: [] } },
}, usesUsed: { [reroll]: 1, other: 3 } };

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
const { fighterActionPatch, claimFighterAction } = await import("../src/lib/fighterActionPlay.ts");
hooks.deregister();

test("both editions unlock and expand each pool at the Fighter thresholds; only revised rerolls add level", () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    const old = ruleset === "5e-2014";
    for (const [level, extra, saves] of [[1, 0, 0], [2, 1, 0], [8, 1, 0], [9, 1, 1], [12, 1, 1],
      [13, 1, 2], [16, 1, 2], [17, 2, 3], [20, 2, 3]]) {
      const c = { ...fighter, ruleset, level };
      assert.deepEqual(fighterAction(c, surge), extra ? { level, old, max: extra, used: 0, bonus: 0 } : undefined);
      assert.deepEqual(fighterAction(c, reroll), saves ? { level, old, max: saves, used: 0, bonus: old ? 0 : level } : undefined);
    }
  }
});

test("secondary Fighter uses its own level; short rest returns Surge only and long rest clears both", () => {
  assert.deepEqual(fighterAction(mixed, reroll), { level: 13, old: false, max: 2, used: 1, bonus: 13 });
  assert.equal(fighterAction(mixed, surge)?.max, 1);
  const spent = { ...mixed, usesUsed: { [surge]: 1, [reroll]: 2, other: 3 } };
  assert.deepEqual(rechargeShort(spent), { [surge]: 0 });
  assert.deepEqual(rechargeLong(spent), { other: 3 });
});

test("reject non-Fighters, invalid levels, broken tracks, malformed counters and unrelated feature keys", () => {
  for (const key of actions) {
    for (const c of [{ ...fighter, className: "Rogue" }, { ...mixed, level: 16 }, { ...fighter, level: 21 },
      { ...fighter, usesUsed: null as never }, { ...fighter, usesUsed: [] as never }, { ...fighter, usesUsed: new Date() as never },
      ...[null, -1, 0.5, 4, "1"].map(n => ({ ...fighter, usesUsed: { [key]: n as number } }))]) {
      assert.equal(fighterAction(c, key), undefined);
      assert.throws(() => fighterActionPatch(c, key));
    }
  }
  assert.equal(fighterAction(fighter, "Second Wind" as FighterAction), undefined);
});

test("spend one use without disturbing siblings; exhausted features remain visible but not spendable", () => {
  for (const key of actions) {
    const patch = fighterActionPatch(mixed, key);
    assert.deepEqual(patch, { usesUsed: key === surge ? { [surge]: 1, [reroll]: 1, other: 3 } : { [reroll]: 2, other: 3 } });
    const spent = { ...mixed, ...patch };
    assert.equal(fighterAction(spent, key)?.used, key === surge ? 1 : 2);
    assert.throws(() => fighterActionPatch(spent, key));
  }
});

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (key: FighterAction) => claimFighterAction(target, mixed, key) };
}

test("claims update only the selected counter and timestamp despite unrelated edits or reordered map fields", async () => {
  for (const key of actions) {
    const tx = transaction({ ...mixed, currentHp: 1, usesUsed: { [reroll]: 1, other: 8 },
      abilities: { cha: 10, wis: 14, int: 9, con: 12, dex: 10, str: 16 } });
    await tx.claim(key);
    assert.equal(typeof tx.writes[0].at(-1), "number");
    assert.deepEqual(tx.writes, [[["usesUsed", key], key === surge ? 1 : 2, "updatedAt", tx.writes[0].at(-1)]]);
  }
});

test("missing character, changed source, invalid or stale counter all reject without writing", async () => {
  for (const key of actions) {
    for (const current of [undefined, { ...mixed, ownerId: "other" }, { ...mixed, id: "different" }, { ...mixed, features: ["changed"] },
      { ...mixed, progression: { ...mixed.progression!, levels: { Rogue: 3, Fighter: 14 } } },
      { ...mixed, ruleset: "5e-2014" as const }, { ...mixed, usesUsed: { [key]: -1 } },
      { ...mixed, usesUsed: { [key]: key === surge ? 1 : 0 } }]) {
      const tx = transaction(current);
      await assert.rejects(tx.claim(key));
      assert.deepEqual(tx.writes, []);
    }
  }
});

test("Indomitable rejects stale save inputs while Surge stays independent of them", async () => {
  for (const current of [{ ...mixed, abilities: { ...mixed.abilities, wis: 12 } }, { ...mixed, savingThrows: [] },
    { ...mixed, exhaustion: 1 }, { ...mixed, equipment: ["Cloak"] },
    { ...mixed, items: [{ ...mixed.items![0], equipped: false }] }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(reroll));
    assert.deepEqual(tx.writes, []);
    await tx.claim(surge);
  }
});
