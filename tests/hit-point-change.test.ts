import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import type { HpAction } from "../src/rules/hitPointChange";
import { DEMO_CASTER } from "../src/pages/sheetData.ts";
const { loadRules } = await import("../src/rules/index.ts");

const { hpPatch } = await import("../src/rules/hitPointChange.ts");
const revised = await loadRules("5e-2024");
const classic = await loadRules("5e-2014");
const sheet: SurvivalSheet = { ...DEMO_CASTER, ruleset: revised.id, maxHp: 13, currentHp: 6, tempHp: 4 };
const fallen = { ...sheet, currentHp: 0, deathSaves: { success: 2, fail: 1 } };
const reset = { success: 0, fail: 0 };
const stable = { success: 3, fail: 0 };
const dead = { success: 0, fail: 3 };
const damage = (amount: number, critical = false): HpAction => ({ kind: "damage", amount, critical });
const heal = (amount: number): HpAction => ({ kind: "heal", amount });
const correct = (amount: number): HpAction => ({ kind: "correct", amount });
const temp = (amount: number): HpAction => ({ kind: "temp", amount });
const stabilize = { kind: "stabilize" } as const;

for (const R of [classic, revised]) {
  const standing = { ...sheet, ruleset: R.id };
  const down = { ...fallen, ruleset: R.id };

  test(R.id + ": subtract temp first, and check only overflow for death when falling", () => {
    assert.deepEqual(hpPatch(standing, R, damage(3)), { tempHp: 1 });
    assert.deepEqual(hpPatch(standing, R, damage(5)), { tempHp: 0, currentHp: 5 });
    for (const n of [10, 22]) {
      assert.deepEqual(hpPatch(standing, R, damage(n, true)), { tempHp: 0, currentHp: 0, deathSaves: reset });
    }
    assert.deepEqual(hpPatch(standing, R, damage(23)), { tempHp: 0, currentHp: 0, deathSaves: dead });
  });

  test(R.id + ": damage at zero counts even if temporary HP absorb it", () => {
    assert.deepEqual(hpPatch(down, R, damage(1)), { tempHp: 3, deathSaves: { success: 2, fail: 2 } });
    assert.deepEqual(hpPatch(down, R, damage(2, true)), { tempHp: 2, deathSaves: { success: 2, fail: 3 } });
    const dying = { ...down, tempHp: 0, deathSaves: { success: 0, fail: 2 } };
    assert.deepEqual(hpPatch(dying, R, damage(1, true)), { deathSaves: dead });
    const protectedSheet = { ...down, tempHp: 15, deathSaves: undefined };
    assert.deepEqual(hpPatch(protectedSheet, R, damage(13)), { tempHp: 2, deathSaves: dead });
  });

  test(R.id + ": stabilize once; fresh damage starts a new track", () => {
    assert.deepEqual(hpPatch(down, R, stabilize), { deathSaves: stable });
    const safe = { ...down, deathSaves: stable };
    assert.throws(() => hpPatch(standing, R, stabilize));
    assert.throws(() => hpPatch(safe, R, stabilize));
    assert.deepEqual(hpPatch(safe, R, damage(3, true)), { tempHp: 1, deathSaves: { success: 0, fail: 2 } });
    assert.deepEqual(hpPatch(safe, R, heal(1)), { currentHp: 1, deathSaves: reset });
  });

  test(R.id + ": healing restores real HP; replacing temp HP never heals or stabilizes", () => {
    assert.deepEqual(hpPatch(standing, R, heal(Number.MAX_SAFE_INTEGER)), { currentHp: 13 });
    assert.deepEqual(hpPatch(down, R, heal(5)), { currentHp: 5, deathSaves: reset });
    assert.deepEqual(hpPatch(down, R, temp(20)), { tempHp: 20 });
    assert.deepEqual(hpPatch(down, R, temp(0)), { tempHp: 0 });
  });

  test(R.id + ": only explicit correction can undo death; fatal exhaustion still blocks play", () => {
    for (const state of [{ ...down, deathSaves: dead }, { ...down, exhaustion: 6 }]) {
      for (const action of [heal(1), damage(1), stabilize]) assert.throws(() => hpPatch(state, R, action));
      assert.deepEqual(hpPatch(state, R, correct(0)), { currentHp: 0, deathSaves: reset });
      assert.deepEqual(hpPatch(state, R, correct(4)), { currentHp: 4, deathSaves: reset });
    }
  });
}

test("classic exhaustion halves the cap for healing, correction and both instant-death checks", () => {
  const c = { ...sheet, currentHp: 3, tempHp: 0, exhaustion: 4, ruleset: classic.id };
  assert.deepEqual(hpPatch(c, classic, heal(12)), { currentHp: 6 });
  assert.throws(() => hpPatch(c, classic, correct(7)));
  assert.deepEqual(hpPatch(c, classic, damage(9)), { currentHp: 0, deathSaves: dead });
  assert.deepEqual(hpPatch({ ...c, currentHp: 0 }, classic, damage(6)), { deathSaves: dead });
  assert.deepEqual(hpPatch({ ...c, ruleset: revised.id }, revised, heal(12)), { currentHp: 13 });
  assert.throws(() => hpPatch({ ...c, currentHp: 9 }, classic, heal(1)));
  assert.deepEqual(hpPatch({ ...c, currentHp: 9 }, classic, correct(6)), { currentHp: 6, deathSaves: reset });
});

test("reject invalid action amounts, malformed counters and mismatched rules before changing HP", () => {
  for (const n of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    for (const action of [damage(n), heal(n), correct(n), temp(n)]) assert.throws(() => hpPatch(sheet, revised, action));
  }
  for (const action of [damage(0), heal(0), correct(14)]) assert.throws(() => hpPatch(sheet, revised, action));
  assert.throws(() => hpPatch(sheet, classic, heal(1)));
  for (const edit of [{ currentHp: -1 }, { tempHp: -1 }, { maxHp: 0 }, { exhaustion: -1 },
    { deathSaves: { success: 4, fail: 0 } }, { deathSaves: { success: 0, fail: 0.5 } }]) {
    assert.throws(() => hpPatch({ ...fallen, ...edit }, revised, damage(2)));
  }
});

// Substitute only the Firestore boundary; the claim must validate each snapshot and issue a narrow update.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const runTransaction = async (db, callback) => {
          const run = () => callback({
            get: async ref => ({ data: () => ref.firestore.current }),
            update: (ref, data) => ref.firestore.writes.push(data),
          });
          if (db.retry) await run();
          return run();
        };
      `,
    };
    return next(url, context);
  },
});
const { claimHpChange } = await import("../src/lib/hitPointPlay.ts");
hooks.deregister();

function db(current?: SurvivalSheet, id = sheet.id) {
  const writes: Record<string, unknown>[] = [];
  return { writes, ref: { id, firestore: { current, writes } } as unknown as DocumentReference };
}

test("damage commits HP, temp and saves together without reverting unrelated edits", async () => {
  const expected = { ...sheet, id: undefined }; // Character ids normally live only in the document path.
  const { ref, writes } = db({ ...expected, notes: "new notes", inspiration: true });
  const result = await claimHpChange(ref, expected, revised, damage(23));
  const patch = { currentHp: 0, tempHp: 0, deathSaves: dead };
  assert.deepEqual(result.patch, patch);
  assert.deepEqual(writes, [{ ...patch, updatedAt: writes[0].updatedAt }]);
  assert.ok(Number.isSafeInteger(writes[0].updatedAt));
});

test("stale identity, rules, HP and saves block even a correction, with no writes", async () => {
  for (const edit of [{ ownerId: "other" }, { id: "other" }, { campaignId: "group" }, { ruleset: classic.id },
    { level: 6 }, { maxHp: 14 }, { currentHp: 1 }, { tempHp: 0 }, { exhaustion: 1 },
    { deathSaves: { success: 1, fail: 1 } }, { deathSaves: { success: 2, fail: 2 } }]) {
    const { ref, writes } = db({ ...fallen, ...edit });
    await assert.rejects(claimHpChange(ref, fallen, revised, correct(5)));
    assert.deepEqual(writes, []);
  }
  for (const { ref, writes } of [db(), db(fallen, "other")]) {
    await assert.rejects(claimHpChange(ref, fallen, revised, correct(5)));
    assert.deepEqual(writes, []);
  }
});

const focused = { ...sheet, concentration: "Haste", spellCasts: { Haste: 1 } };
test("all damage checks the opening spell and save inputs, even if concentration started later", async () => {
  for (const edit of [{ concentration: "Fly" }, { concentration: "" }, { spellCasts: { Haste: 2 } },
    { savingThrows: ["con"] }, { abilities: { ...sheet.abilities, con: 20 } }, { items: [] }, { features: ["new"] }]) {
    const { ref, writes } = db({ ...focused, ...edit } as SurvivalSheet);
    await assert.rejects(claimHpChange(ref, focused, revised, damage(1)));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimHpChange(db(focused).ref, sheet, revised, damage(1)));
});

test("roll once on retry; even a natural 20 can lose concentration through temporary HP", async t => {
  const { ref, writes } = db({ ...focused, notes: "changed" });
  Object.assign(ref.firestore, { retry: true });
  const random = t.mock.method(Math, "random", () => 0.999);
  const result = await claimHpChange(ref, focused, revised, damage(1), { bonus: -30, advantage: false, disadvantage: false });
  assert.equal(random.mock.callCount(), 1);
  assert.equal(result.roll?.nat20, true);
  assert.deepEqual(result.patch, { tempHp: 3, concentration: "" });
  assert.equal(writes.length, 2);
  for (const write of writes) assert.deepEqual(write, { ...result.patch, updatedAt: write.updatedAt });
});

test("a natural 1 can pass; falling ends the spell without rolling; corrections never roll", async t => {
  const random = t.mock.method(Math, "random", () => 0);
  const claim = (a: HpAction) => claimHpChange(db(focused).ref, focused, revised, a,
    { bonus: 20, advantage: false, disadvantage: false });
  const pass = await claim(damage(1));
  assert.equal(pass.roll?.nat1, true);
  assert.deepEqual(pass.patch, { tempHp: 3 });
  assert.equal((await claim(damage(10))).patch.concentration, "");
  assert.equal((await claim(correct(0))).patch.concentration, undefined);
  assert.equal(random.mock.callCount(), 1);
});

test("falling to zero ends Draconic Flight without refunding or changing other resources", async () => {
  const active = "Draconic Flight:active";
  const usesUsed = { "Draconic Flight": 1, [active]: 1, "Breath Weapon": 1 };
  const flying = { ...sheet, species: "Dragonborn", level: 5, usesUsed };
  for (const action of [damage(10), damage(25), correct(0)]) {
    const { ref, writes } = db({ ...flying, usesUsed: { ...usesUsed, "Breath Weapon": 2 } });
    const result = await claimHpChange(ref, flying, revised, action);
    assert.deepEqual(result.patch.usesUsed, { ...usesUsed, [active]: 0 });
    assert.equal(writes[0]["usesUsed." + active], 0);
    assert.deepEqual(Object.keys(writes[0]).filter(k => k.startsWith("usesUsed")), ["usesUsed." + active]);
  }
  for (const action of [damage(9), heal(1), correct(2), temp(1)]) {
    const { ref, writes } = db(flying);
    await claimHpChange(ref, flying, revised, action);
    assert.equal(writes[0]["usesUsed." + active], undefined);
  }
  // An activation after opening the damage dialog must not survive the knockout.
  const newer = db(flying);
  await claimHpChange(newer.ref, { ...flying, usesUsed: {} }, revised, damage(10));
  assert.equal(newer.writes[0]["usesUsed." + active], 0);
  const old = db({ ...flying, ruleset: classic.id });
  await claimHpChange(old.ref, { ...flying, ruleset: classic.id }, classic, damage(10));
  assert.equal(old.writes[0]["usesUsed." + active], undefined);
});
