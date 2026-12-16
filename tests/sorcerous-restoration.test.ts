import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { Character } from "../src/lib/types";

const { sorcerousRestoration } = await import("../src/rules/classResources.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { ARCANE_RECOVERY, LAND_CIRCLE, LAND_SLOT_RECOVERY } = await import("../src/rules/druidLand.ts");
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = () => {}, serverTimestamp = () => {};
        export const runTransaction = (db, callback) => callback({
          get: async () => ({ data: () => db.current }),
          update: (_, fields) => {
            db.current = { ...db.current, ...fields };
            db.writes++;
          },
        });
      `,
    };
    return next(url, context);
  },
});
const { finishLandRecoveryRest, recoveryRestPatch } = await import("../src/lib/landPlay.ts");
hooks.deregister();

const sorcerer = { className: "Sorcerer", ruleset: "5e-2024", level: 5 } as Character;
const points = "Sorcery Points";
const restoration = "Sorcerous Restoration";

function mixed() {
  return {
    ...sorcerer, ownerId: "player", className: "Druid", subclass: LAND_CIRCLE, level: 15,
    progression: {
      order: ["Druid", "Wizard", "Warlock", "Sorcerer"], last: "Sorcerer",
      levels: { Druid: 6, Wizard: 3, Warlock: 1, Sorcerer: 5 },
      secondary: { Wizard: { features: [], spells: [] }, Warlock: { features: [], spells: [] },
        Sorcerer: { features: [], spells: [] } },
    },
    usesUsed: { [points]: 5, "Wild Shape": 2, custom: 3 },
    slotsUsed: { 1: 3, 2: 2, pact: 1 },
  };
}

test("Restoration starts at Sorcerer 5 and rounds down, capped by spent points", () => {
  for (let level = 1; level <= 20; level++) {
    const current = { ...sorcerer, level, usesUsed: { [points]: level } };
    assert.deepEqual(sorcerousRestoration(current), level < 5 ? undefined
      : { max: Math.floor(level / 2), spent: level, used: false });
  }
  assert.equal(sorcerousRestoration(sorcerer)?.max, 0);
  assert.equal(sorcerousRestoration({ ...sorcerer, usesUsed: { [points]: 1 } })?.max, 1);
  assert.equal(sorcerousRestoration(mixed())?.max, 2);
  assert.equal(sorcerousRestoration({ ...mixed(), level: 16 }), undefined);
  assert.equal(sorcerousRestoration({ ...sorcerer, className: "Wizard" }), undefined);
});

test("points alone refresh Pact Magic and short-rest uses; only a Long Rest renews the choice", () => {
  const current = mixed();
  const before = structuredClone(current);
  const patch = recoveryRestPatch(current, {}, rechargeShort, {}, 1);
  assert.deepEqual(patch.slotsUsed, { 1: 3, 2: 2, pact: 0 });
  assert.deepEqual(patch.usesUsed, { [points]: 4, [restoration]: 1, "Wild Shape": 1, custom: 3 });
  assert.deepEqual(current, before);
  const rested = { ...current, ...patch };
  assert.deepEqual(sorcerousRestoration(rested), { max: 0, spent: 4, used: true });
  assert.deepEqual(rechargeShort(rested), { "Wild Shape": 0 });
  assert.deepEqual(rechargeLong(rested), { custom: 3 });
  assert.throws(() => recoveryRestPatch(rested, {}, rechargeShort, {}, 1));
  assert.equal(recoveryRestPatch(current, {}, rechargeShort, { 1: 1 }).usesUsed[points], 5);
});

test("empty, malformed, over-budget or stale choices fail without an ordinary rest", () => {
  for (const amount of [0, -1, 0.5, NaN, Infinity, 3]) {
    assert.throws(() => recoveryRestPatch(mixed(), {}, rechargeShort, {}, amount));
  }
  for (const spent of [0, 1, 2.5, 6]) {
    const sheet = { ...mixed(), usesUsed: { [points]: spent } };
    assert.throws(() => recoveryRestPatch(sheet, { 1: 1 }, rechargeShort, {}, 2));
  }
  assert.throws(() => recoveryRestPatch(mixed(), { 1: 3 }, rechargeShort, { 1: 1 }, 1));
});

test("2014 Sorcerers keep their automatic four-point level 20 recharge", () => {
  const old = { ...sorcerer, ruleset: "5e-2014" as const, level: 20, usesUsed: { [points]: 7 } };
  assert.equal(sorcerousRestoration(old), undefined);
  assert.deepEqual(rechargeShort(old), { [points]: 3 });
  assert.throws(() => recoveryRestPatch(old, {}, rechargeShort, {}, 2));
});

test("the live transaction validates all three claims together on the latest sheet", async () => {
  const db = { current: mixed(), writes: 0 };
  const target = { firestore: db, parent: { parent: { id: "player" } } } as unknown as DocumentReference;
  const claim = () => finishLandRecoveryRest(target, "player", null, { 1: 1 }, rechargeShort, { 2: 1 }, 2);
  db.current.usesUsed[points] = 1;
  await assert.rejects(claim());
  assert.equal(db.writes, 0);
  db.current.usesUsed[points] = 4;
  await claim();
  assert.deepEqual(db.current.usesUsed, { [points]: 2, [restoration]: 1, [LAND_SLOT_RECOVERY]: 1,
    [ARCANE_RECOVERY]: 1, "Wild Shape": 1, custom: 3 });
  assert.deepEqual(db.current.slotsUsed, { 1: 2, 2: 1, pact: 0 });
  await assert.rejects(finishLandRecoveryRest(target, "player", null, {}, rechargeShort, {}, 1));
  assert.equal(db.writes, 1);
});

test("a single Short Rest can apply Tireless alongside Sorcerous Restoration", () => {
  const c = { ...sorcerer, level: 15, exhaustion: 1, usesUsed: { [points]: 3, Tireless: 2 },
    progression: { order: ["Sorcerer", "Ranger"], levels: { Sorcerer: 5, Ranger: 10 },
      last: "Ranger", secondary: { Ranger: { features: [], spells: [] } } } };
  const result = recoveryRestPatch(c, {}, rechargeShort, {}, 2);
  assert.equal(result.exhaustion, 0);
  assert.deepEqual(result.usesUsed, { [points]: 1, Tireless: 2, [restoration]: 1 });
});
