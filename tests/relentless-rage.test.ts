import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import { DEMO_CASTER } from "../src/pages/sheetData.ts";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { loadRules } = await import("../src/rules/index.ts");
const revised = await loadRules("5e-2024");
const classic = await loadRules("5e-2014");
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        // Only Eldritch Mind saves read a campaign; a Barbarian never does.
        export const doc = () => { throw new Error("unexpected campaign read"); };
        export const runTransaction = async (db, callback) => {
          const run = () => callback({
            get: async () => ({ data: () => db.current }),
            update: (_, data) => db.writes.push(data),
          });
          if (db.retry) await run();
          return run();
        };
      `,
    };
    return next(url, context);
  },
});
const { claimHpChange, resolveHpChange } = await import("../src/lib/hitPointPlay.ts");
hooks.deregister();

const key = "Relentless Rage";
const hero: SurvivalSheet = { ...DEMO_CASTER, id: "b", ownerId: "player", ruleset: revised.id, className: "Barbarian",
  level: 11, currentHp: 10, maxHp: 40, tempHp: 3, usesUsed: { Rage: 4, other: 2 }, savingThrows: ["con"] };
const damage = (amount = 13) => ({ kind: "damage", amount, critical: false } as const);
const options = { bonus: 0, advantage: false, disadvantage: false, relentless: true };
const reset = { success: 0, fail: 0 };

test("only an explicit attempt rolls; a natural 1 can succeed and preserves unrelated counters", t => {
  const random = t.mock.method(Math, "random", () => 0);
  const ordinary = resolveHpChange(hero, revised, damage());
  assert.deepEqual(ordinary.patch, { currentHp: 0, tempHp: 0, deathSaves: reset });
  assert.equal(ordinary.roll, undefined);
  const result = resolveHpChange(hero, revised, damage(), { ...options, bonus: 3 });
  assert.equal(result.roll?.nat1, true);
  assert.equal(result.roll?.total, 10);
  assert.equal(result.check, null);
  assert.equal(result.relentless?.dc, 10);
  assert.deepEqual(result.patch, { currentHp: 22, tempHp: 0, deathSaves: reset, usesUsed: { ...hero.usesUsed, [key]: 1 } });
  assert.equal(random.mock.callCount(), 1);
});

const { relentlessRage } = await import("../src/rules/relentlessRage.ts");
const mixed: SurvivalSheet = { ...hero, className: "Warlock", level: 17,
  features: ["Eldritch Mind (Eldritch Invocation)"], progression: {
    order: ["Warlock", "Barbarian"], last: "Barbarian", levels: { Warlock: 6, Barbarian: 11 },
    secondary: { Barbarian: { features: [], spells: [] } },
  } };

for (const R of [classic, revised]) {
  const c = { ...hero, ruleset: R.id };
  test(R.id + ": must drop from positive HP after temp HP without dying outright", () => {
    for (const action of [damage(3), damage(12), damage(53), { kind: "correct", amount: 0 } as const,
      { kind: "heal", amount: 1 } as const, { kind: "temp", amount: 3 } as const, { kind: "stabilize" } as const]) {
      assert.equal(relentlessRage(c, R, action), null);
      assert.throws(() => resolveHpChange(c, R, action, options));
    }
    for (const edit of [{ currentHp: 0 }, { concentration: "Fly" }, { className: "Druid" },
      { level: 10 }, { progression: mixed.progression }, { exhaustion: 6 }]) {
      assert.equal(relentlessRage({ ...c, ...edit }, R, damage()), null);
    }
    assert.equal(relentlessRage(c, R, damage(52))?.hp, R === classic ? 1 : 22);
    assert.equal(relentlessRage({ ...c, maxHp: 15 }, R, damage())?.hp, R === classic ? 1 : 15);
    assert.equal(relentlessRage({ ...c, equipment: ["Plate"] }, R, damage())?.hp, R === classic ? 1 : undefined);
  });

  test(R.id + ": class HP, total proficiency, effective CON, save items and exhaustion; no Eldritch Mind", () => {
    const caster: SurvivalSheet = { ...mixed, ruleset: R.id, exhaustion: 3, items: [
      { id: "1", name: "Charm", qty: 1, category: "magic", equipped: true, effects: [
        { kind: "ability", ability: "con", mode: "set", value: 19 }, { kind: "save", value: 1 },
        { kind: "save", ability: "con", value: 2 }, { kind: "save", ability: "wis", value: 3 },
      ] },
    ] };
    const check = relentlessRage(caster, R, damage(), { ...options, bonus: -1 });
    assert.equal(check?.bonus, R === revised ? 6 : 12);
    assert.equal(check?.mode, R === revised ? "normal" : "dis");
    assert.equal(check?.hp, R === revised ? 22 : 1);
    assert.equal(relentlessRage(caster, R, damage(), { ...options, advantage: true })?.mode, R === revised ? "adv" : "normal");
    assert.equal(relentlessRage({ ...caster, level: 16, progression: { ...caster.progression!,
      levels: { Warlock: 6, Barbarian: 10 } } }, R, damage()), null);
  });
}

test("legacy exhaustion reduces the instant-death threshold; unlimited Rage still tracks attempts", t => {
  t.mock.method(Math, "random", () => 0.99);
  const c = { ...hero, ruleset: classic.id, level: 20, exhaustion: 4, usesUsed: undefined };
  assert.equal(relentlessRage(c, classic, damage(33)), null);
  const result = resolveHpChange(c, classic, damage(32), options);
  assert.deepEqual(result.patch, { currentHp: 1, tempHp: 0, deathSaves: reset, usesUsed: { [key]: 1 } });
});

test("even a natural 20 can fail; attempts increase DC without a cap", t => {
  t.mock.method(Math, "random", () => 0.999);
  const c = { ...hero, usesUsed: { ...hero.usesUsed, [key]: 5 } };
  const result = resolveHpChange(c, revised, damage(), options);
  assert.equal(result.relentless?.dc, 35);
  assert.equal(result.roll?.nat20, true);
  assert.deepEqual(result.patch, { currentHp: 0, tempHp: 0, deathSaves: reset, usesUsed: { ...hero.usesUsed, [key]: 6 } });
});

test("reject malformed attempts and invalid situational bonuses", () => {
  for (const n of [null, -1, 0.5, "1", Number.MAX_SAFE_INTEGER]) {
    const c = { ...hero, usesUsed: { [key]: n as number } };
    assert.equal(relentlessRage(c, revised, damage()), null);
    assert.throws(() => resolveHpChange(c, revised, damage(), options));
  }
  for (const bonus of [NaN, 0.5, 100, -100]) {
    assert.throws(() => resolveHpChange(hero, revised, damage(), { ...options, bonus }));
  }
});

function db(current: SurvivalSheet, retry = false) {
  const writes: Record<string, unknown>[] = [];
  return { writes, ref: { id: hero.id, firestore: { current, writes, retry } } as unknown as DocumentReference };
}

test("retry uses the original roll and writes only the relevant counter alongside HP", async t => {
  const random = t.mock.method(Math, "random", () => 0.9);
  const { ref, writes } = db({ ...hero, usesUsed: { ...hero.usesUsed, other: 3 } }, true);
  const result = await claimHpChange(ref, hero, revised, damage(), options);
  assert.equal(random.mock.callCount(), 1);
  assert.equal(result.relentless?.dc, 10);
  assert.equal(writes.length, 2);
  for (const write of writes) assert.deepEqual(write, {
    currentHp: 22, tempHp: 0, deathSaves: reset, "usesUsed.Relentless Rage": 1, updatedAt: write.updatedAt,
  });
});

test("stale health, progression, save, armor or Rage inputs abort before any write", async () => {
  for (const edit of [{ ownerId: "other" }, { ruleset: classic.id }, { currentHp: 9 }, { tempHp: 1 }, { maxHp: 41 },
    { deathSaves: reset }, { concentration: "Fly" }, { level: 12 }, { progression: mixed.progression }, { exhaustion: 1 },
    { abilities: { ...hero.abilities, con: 20 } }, { items: [] }, { savingThrows: [] }, { features: [] },
    { equipment: ["Plate"] }, { usesUsed: { Rage: 3 } }, { usesUsed: { Rage: 4, [key]: 1 } },
    { usesUsed: { Rage: 4, "Persistent Rage": 1 } }]) {
    const { ref, writes } = db({ ...hero, ...edit });
    await assert.rejects(claimHpChange(ref, hero, revised, damage(), options));
    assert.deepEqual(writes, []);
  }
});
