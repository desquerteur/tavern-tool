import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { Character } from "../src/lib/types";

const { pactRecovery, pactRecoveryPatch } = await import("../src/rules/pactRecovery.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const cunning = "Magical Cunning";
const master = "Eldritch Master";
const warlock = { ownerId: "player", className: "Warlock", level: 11, slotsUsed: { pact: 3 } } as Character;

function mixed() {
  return {
    ...warlock, className: "Wizard", level: 20,
    progression: {
      order: ["Wizard", "Warlock"], last: "Warlock", levels: { Wizard: 9, Warlock: 11 },
      secondary: { Warlock: { features: [], spells: [] } },
    },
    slotsUsed: { 1: 4, pact: 3, custom: 2 },
    usesUsed: { "Arcane Recovery": 1, "Mystic Arcanum 6": 1, custom: 4 },
  };
}

test("Cunning halves the maximum rounded up, capped by spent, and upgrades in place at 20", () => {
  for (let level = 1; level <= 20; level++) {
    for (let spent = 0; spent <= (level === 1 ? 1 : level < 11 ? 2 : level < 17 ? 3 : 4); spent++) {
      const current = { ...warlock, level, slotsUsed: { pact: spent } };
      assert.deepEqual(pactRecovery(current), level < 2 ? undefined : {
        key: cunning, level, spent, used: false, amount: Math.min(spent, level < 11 ? 1 : level < 20 ? 2 : 4),
      });
      assert.deepEqual(pactRecovery({ ...current, ruleset: "5e-2014" }), level < 20 ? undefined
        : { key: master, level, spent, used: false, amount: spent });
    }
  }
  assert.equal(pactRecovery({ ...warlock, slotsUsed: undefined })?.amount, 0);
});

test("secondary Warlock uses class level; only the Pact pool and feature claim change", () => {
  const c = mixed();
  const expected = pactRecovery(c)!;
  assert.deepEqual(expected, { key: cunning, level: 11, spent: 3, used: false, amount: 2 });
  const patch = pactRecoveryPatch(c, expected);
  assert.deepEqual(patch, {
    slotsUsed: { 1: 4, pact: 1, custom: 2 },
    usesUsed: { "Arcane Recovery": 1, "Mystic Arcanum 6": 1, custom: 4, [cunning]: 1 },
  });
  assert.deepEqual(c, mixed());
  assert.equal(pactRecovery({ ...c, ruleset: "5e-2014" }), undefined);
});

test("manual and automatic claims share one Long Rest reset, including the 2024 capstone", () => {
  for (const c of [mixed(), { ...warlock, level: 20 }, { ...warlock, level: 20, ruleset: "5e-2014" as const }]) {
    const expected = pactRecovery(c)!;
    const used = { ...c, usesUsed: { [expected.key]: 1, custom: 3 } };
    assert.deepEqual(pactRecovery(used), { ...expected, used: true, amount: 0 });
    assert.throws(() => pactRecoveryPatch(used, expected));
    assert.equal(rechargeShort(used)[expected.key], undefined);
    assert.deepEqual(rechargeLong(used), { custom: 3 });
  }
});

test("custom classes, malformed tracks or counters, empty pools and stale offers cannot spend a use", () => {
  const expected = pactRecovery(warlock)!;
  for (const c of [
    { ...warlock, className: "Custom" }, { ...mixed(), level: 19 }, { ...warlock, level: 21 },
    ...[-1, 0.5, 4, NaN, "1", null].map(pact => ({ ...warlock, slotsUsed: { pact } })),
    ...[-1, 0.5, 2, NaN, "0", null].map(n => ({ ...warlock, usesUsed: { [cunning]: n } })),
    { ...warlock, usesUsed: [] }, { ...warlock, usesUsed: null }, { ...warlock, usesUsed: new Date() },
  ]) {
    assert.equal(pactRecovery(c as Character), undefined);
    assert.throws(() => pactRecoveryPatch(c as Character, expected));
  }
  for (const stale of [{ level: 12 }, { key: master }, { amount: 1 }, { spent: 2 }, { used: true }]) {
    assert.throws(() => pactRecoveryPatch(warlock, { ...expected, ...stale }));
  }
  const empty = { ...warlock, slotsUsed: {} };
  assert.throws(() => pactRecoveryPatch(empty, pactRecovery(empty)!));
});

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (_, collection, id) => collection + "/" + id;
        export const runTransaction = (db, callback) => callback({
          get: async path => ({ data: () => path === "campaigns/table" ? db.table : db.current }),
          update: (_, fields) => { db.current = { ...db.current, ...fields }; db.writes++; },
        });
      `,
    };
    return next(url, context);
  },
});
const { claimPactRecovery } = await import("../src/lib/pactRecoveryPlay.ts");
hooks.deregister();

test("transaction checks the latest sheet, DM membership and duplicate clicks without invoking rest policy", async () => {
  const current: ReturnType<typeof mixed> = { ...mixed(), campaignId: "table" };
  const expected = pactRecovery(current)!;
  const db = { current, writes: 0, table: { ownerId: "dm", members: ["dm", "player", "other"],
    settings: { rest: { playersMayRest: false } } } };
  const target = { parent: { parent: { id: "player" } }, firestore: db } as unknown as DocumentReference;
  const claim = (actor: string) => claimPactRecovery(target, actor, "table", expected);
  await assert.rejects(claim("other"));
  await assert.rejects(claimPactRecovery(target, "player", null, expected));
  db.current = { ...current, ownerId: "other" };
  await assert.rejects(claim("other"));
  db.current = { ...current, slotsUsed: { ...current.slotsUsed, pact: 2 } };
  await assert.rejects(claim("player"));
  db.current = current;
  for (const members of [["dm"], ["player"]]) {
    db.table.members = members;
    await assert.rejects(claim("dm"));
  }
  assert.equal(db.writes, 0);
  db.table.members = ["dm", "player"];
  await claim("dm");
  await assert.rejects(claim("player"));
  assert.equal(db.writes, 1);
  assert.equal(db.current.slotsUsed.pact, 1);
  db.current = current;
  await claim("player");
  assert.equal(db.writes, 2);
  db.current = mixed();
  await assert.rejects(claimPactRecovery(target, "dm", null, expected));
  await claimPactRecovery(target, "player", null, expected);
  assert.equal(db.writes, 3);
});
