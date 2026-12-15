import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { ChannelAction } from "../src/rules/clericChannel";

const { clericChannel } = await import("../src/rules/clericChannel.ts");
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
const { channelPatch, claimChannel } = await import("../src/lib/clericChannelPlay.ts");
hooks.deregister();

const key = "Channel Divinity";
const secondaryKey = key + ":Cleric";
const cleric = { ownerId: "player", className: "Cleric", level: 2, ruleset: "5e-2024",
  abilities: { wis: 16 } } as SheetCharacter;
const mixed: SheetCharacter = { ...cleric, className: "Paladin", level: 13, progression: {
  order: ["Paladin", "Cleric"], last: "Cleric", levels: { Paladin: 8, Cleric: 5 },
  secondary: { Cleric: { subclass: "Life Domain", features: [], spells: [] } },
}, usesUsed: { [key]: 2, [secondaryKey]: 1, other: 3 } };
const equipped: SheetCharacter = { ...mixed, items: [{ id: "1", name: "Charm", qty: 1, category: "magic",
  equipped: true, effects: [{ kind: "ability", ability: "wis", mode: "bonus", value: 2 }] }] };

test("Channel Divinity scales by revised Cleric level and Life Domain thresholds", () => {
  assert.deepEqual(clericChannel(cleric), { key, level: 2, max: 2, used: 0, wisdom: 3, dc: 13,
    sparkDice: 1, searDice: 0, preserve: 0, supreme: false });
  for (const [level, max, sparkDice] of [[2, 2, 1], [3, 2, 1], [4, 2, 1], [5, 2, 1], [6, 3, 1],
    [7, 3, 2], [12, 3, 2], [13, 3, 3], [16, 3, 3], [17, 3, 3], [18, 4, 4], [20, 4, 4]]) {
    const power = clericChannel({ ...cleric, level, subclass: "Life Domain" })!;
    assert.equal(power.max, max);
    assert.equal(power.sparkDice, sparkDice);
    assert.equal(power.searDice, level < 5 ? 0 : 3);
    assert.equal(power.preserve, level < 3 ? 0 : level * 5);
    assert.equal(power.supreme, level >= 17);
  }
  assert.equal(clericChannel({ ...cleric, level: 20 })?.supreme, false);
  const low = clericChannel({ ...cleric, level: 5, abilities: { ...cleric.abilities, wis: 8 } })!;
  assert.equal(low.wisdom, -1);
  assert.equal(low.searDice, 1);
});

test("secondary Cleric uses its own subclass and pool, total proficiency and effective Wisdom", () => {
  assert.deepEqual(clericChannel(equipped), { key: secondaryKey, level: 5, max: 2, used: 1, wisdom: 4, dc: 17,
    sparkDice: 1, searDice: 4, preserve: 25, supreme: false });
  const unrelated = { ...mixed, subclass: "Life Domain", progression: { ...mixed.progression!,
    secondary: { Cleric: { features: [], spells: [] } } } };
  assert.equal(clericChannel(unrelated)?.preserve, 0);
  assert.throws(() => channelPatch(unrelated, "preserve"));
  for (const action of ["heal", "radiant", "necrotic", "turn", "sear", "preserve"] as const) {
    const patch = channelPatch(mixed, action);
    assert.deepEqual(patch, { usesUsed: { [key]: 2, [secondaryKey]: 2, other: 3 } });
    assert.throws(() => channelPatch({ ...mixed, ...patch }, action));
  }
});

test("invalid tracks, counters and unavailable actions cannot spend", () => {
  for (const c of [{ ...cleric, level: 1 }, { ...cleric, ruleset: "5e-2014" as const },
    { ...cleric, className: "Paladin", level: 10 }, { ...mixed, level: 12 },
    { ...cleric, usesUsed: null as never }, { ...cleric, usesUsed: [] as never },
    ...[null, -1, 0.5, 3, "1"].map(n => ({ ...cleric, usesUsed: { [key]: n as number } }))]) {
    assert.equal(clericChannel(c), undefined);
    assert.throws(() => channelPatch(c, "turn"));
  }
  for (const action of ["preserve", "sear", "unknown", "constructor"]) {
    assert.throws(() => channelPatch(cleric, action as ChannelAction));
  }
  assert.deepEqual(channelPatch(cleric, "turn"), { usesUsed: { [key]: 1 } });
});

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (expected: SheetCharacter, action: ChannelAction) =>
    claimChannel(target, expected, action) };
}

test("Firestore changes only the Cleric charge and timestamp despite independent updates", async () => {
  const tx = transaction({ ...mixed, concentration: "Bless", usesUsed: { ...mixed.usesUsed, [key]: 1 } });
  await tx.claim(mixed, "sear");
  assert.equal(tx.writes.length, 1);
  const stamp = tx.writes[0].at(-1);
  assert.equal(typeof stamp, "number");
  assert.deepEqual(tx.writes[0], [["usesUsed", secondaryKey], 2, "updatedAt", stamp]);
});

test("transaction rejects stale source, score, equipment and duplicate claims before writing", async () => {
  for (const current of [undefined, { ...mixed, ownerId: "other" }, { ...mixed, features: ["changed"] },
    { ...mixed, progression: undefined }, { ...mixed, abilities: { ...mixed.abilities, wis: 17 } }, equipped,
    { ...mixed, usesUsed: {} }, { ...mixed, ...channelPatch(mixed, "turn") }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(mixed, "preserve"));
    assert.deepEqual(tx.writes, []);
  }
  const tx = transaction(cleric);
  await assert.rejects(tx.claim(cleric, "sear"));
  assert.deepEqual(tx.writes, []);
});
