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
        // Only Eldritch Mind saves read a campaign; these characters never do.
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

const key = "Relentless Endurance";
const hero: SurvivalSheet = { ...DEMO_CASTER, id: "orc", ownerId: "player", ruleset: revised.id, species: "Orc",
  className: "Barbarian", level: 11, currentHp: 10, maxHp: 40, tempHp: 3, usesUsed: { other: 2 } };
const damage = (amount = 13) => ({ kind: "damage", amount, critical: false } as const);
const options = { bonus: 0, advantage: false, disadvantage: false, endurance: true };
const reset = { success: 0, fail: 0 };

test("the player can decline, spend Endurance without rolling, or choose Rage but never both", t => {
  const random = t.mock.method(Math, "random", () => 0.99);
  assert.deepEqual(resolveHpChange(hero, revised, damage()).patch, { currentHp: 0, tempHp: 0, deathSaves: reset });
  const result = resolveHpChange(hero, revised, damage(), options);
  assert.deepEqual(result.patch, { currentHp: 1, tempHp: 0, deathSaves: reset, usesUsed: { other: 2, [key]: 1 } });
  assert.equal(result.endurance, true);
  assert.equal(result.roll, undefined);
  assert.throws(() => resolveHpChange(hero, revised, damage(), { ...options, relentless: true }));
  assert.equal(random.mock.callCount(), 0);
  const rage = resolveHpChange(hero, revised, damage(), { ...options, endurance: false, relentless: true });
  assert.equal(rage.patch.currentHp, 22);
  assert.deepEqual(rage.patch.usesUsed, { other: 2, "Relentless Rage": 1 });
});

const { canEndure } = await import("../src/rules/relentlessEndurance.ts");
const { concentrationCheck } = await import("../src/rules/concentration.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");

for (const R of [classic, revised]) {
  const c = { ...hero, ruleset: R.id, species: R === classic ? "Half-Orc" : "Orc" };
  test(R.id + ": only the matching species can survive a nonfatal drop after temporary HP", () => {
    assert.equal(canEndure(c, R, damage()), true);
    assert.equal(canEndure({ ...c, usesUsed: undefined }, R, { ...damage(52), critical: true }), true);
    assert.equal(canEndure({ ...c, usesUsed: { [key]: 0 } }, R, damage()), true);
    assert.equal(canEndure(c, R === classic ? revised : classic, damage()), false);
    for (const action of [damage(0), damage(3), damage(12), damage(53), { kind: "correct", amount: 0 } as const,
      { kind: "heal", amount: 1 } as const, { kind: "temp", amount: 3 } as const, { kind: "stabilize" } as const]) {
      assert.equal(canEndure(c, R, action), false);
      assert.throws(() => resolveHpChange(c, R, action, options));
    }
    for (const edit of [{ species: R === classic ? "Orc" : "Half-Orc" }, { species: "Elf" }, { currentHp: 0 },
      { currentHp: -1 }, { tempHp: -1 }, { exhaustion: 6 }, { deathSaves: { fail: 3, success: 0 } },
      ...[1, 2, null, -1, 0.1, "0"].map(n => ({ usesUsed: { [key]: n as number } }))]) {
      assert.equal(canEndure({ ...c, ...edit }, R, damage()), false);
      assert.throws(() => resolveHpChange({ ...c, ...edit }, R, damage(), options));
    }
  });

  test(R.id + ": concentration is checked against full damage only when staying conscious", t => {
    const caster = { ...c, className: "Ranger", level: 13, concentration: "Hunter's Mark", tempHp: 20 };
    assert.equal(concentrationCheck(caster, R, damage(30), options)?.kind, "end");
    const check = concentrationCheck(caster, R, damage(30), options, true);
    assert.equal(check?.kind, R === revised ? "protected" : "save");
    const random = t.mock.method(Math, "random", () => 0);
    const result = resolveHpChange(caster, R, damage(30), options);
    assert.deepEqual(result.check, check);
    assert.equal(result.patch.currentHp, 1);
    assert.equal(result.patch.concentration, R === revised ? undefined : "");
    assert.equal(random.mock.callCount(), R === revised ? 0 : 1);
    const success = resolveHpChange({ ...caster, concentration: "Fly" }, R, damage(30), { ...options, bonus: 20 });
    assert.equal(success.check?.kind === "save" && success.check.dc, 15);
    assert.equal(success.patch.concentration, undefined);
  });

  test(R.id + ": multiclass Endurance recharges on a long rest, independently of Rage attempts", () => {
    const mixed: SurvivalSheet = { ...c, className: "Ranger", level: 14, progression: {
      order: ["Ranger", "Barbarian"], last: "Barbarian", levels: { Ranger: 3, Barbarian: 11 },
      secondary: { Barbarian: { features: [], spells: [] } },
    }, usesUsed: { other: 2, "Relentless Rage": 1 } };
    const spent = { ...mixed, ...resolveHpChange(mixed, R, damage(), options).patch };
    const short = { ...spent, usesUsed: { ...spent.usesUsed, ...rechargeShort(spent) } };
    assert.equal(canEndure(short, R, damage()), false);
    assert.deepEqual(short.usesUsed, { other: 2, "Relentless Rage": 0, [key]: 1 });
    assert.deepEqual(rechargeLong(short), { other: 2 });
    assert.equal(canEndure({ ...short, usesUsed: rechargeLong(short) }, R, damage()), true);
  });
}

test("legacy exhaustion reduces the instant death threshold", () => {
  const c = { ...hero, ruleset: classic.id, species: "Half-Orc", exhaustion: 4 };
  assert.equal(canEndure(c, classic, damage(32)), true);
  assert.equal(canEndure(c, classic, damage(33)), false);
});

function db(current: SurvivalSheet, retry = false) {
  const writes: Record<string, unknown>[] = [];
  return { writes, ref: { id: hero.id, firestore: { current, writes, retry } } as unknown as DocumentReference };
}

const caster = { ...hero, className: "Wizard", concentration: "Fly", spellCasts: { Fly: 1 } };

test("retry reuses the concentration roll and writes only the relevant counter alongside HP and spell", async t => {
  const random = t.mock.method(Math, "random", () => 0);
  const { ref, writes } = db({ ...caster, usesUsed: { other: 3 } }, true);
  await claimHpChange(ref, caster, revised, damage(), options);
  assert.equal(random.mock.callCount(), 1);
  assert.equal(writes.length, 2);
  for (const write of writes) assert.deepEqual(write, {
    currentHp: 1, tempHp: 0, deathSaves: reset, concentration: "", "usesUsed.Relentless Endurance": 1, updatedAt: write.updatedAt,
  });
});

test("stale species, counter, damage or concentration inputs never write a partial result", async () => {
  for (const edit of [{ ownerId: "other" }, { ruleset: classic.id }, { currentHp: 9 }, { tempHp: 1 }, { maxHp: 41 },
    { species: "Elf" }, { usesUsed: { [key]: 1 } }, { usesUsed: { [key]: 0 } }, { concentration: "" },
    { spellCasts: { Fly: 2 } }, { abilities: { ...hero.abilities, con: 20 } }, { exhaustion: 1 }]) {
    const { ref, writes } = db({ ...caster, ...edit });
    await assert.rejects(claimHpChange(ref, caster, revised, damage(), options));
    assert.deepEqual(writes, []);
  }
});
