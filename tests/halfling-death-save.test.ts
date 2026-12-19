import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { type TestContext } from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { RollResult } from "../src/lib/dice";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (_, collection, id) => collection + "/" + id;
        export const runTransaction = async (db, callback) => {
          let result;
          for (let attempt = 0; attempt < (db.attempts ?? 1); attempt++) {
            db.writes.length = 0;
            result = await callback({
              get: async ref => { db.reads.push(ref); return { data: () => typeof ref === "string" ? db.campaign : db.current }; },
              update: (_, data) => db.writes.push(data),
            });
          }
          return result;
        };
      `,
    };
    return next(url, context);
  },
});
const { claimSurvival, survivalPatch } = await import("../src/lib/survivalPlay.ts");
hooks.deregister();
const { rules2014: classic } = await import("../src/rules/2014/index.ts");
const { rules2024: revised } = await import("../src/rules/2024/index.ts");
const { DEMO_CASTER } = await import("../src/pages/sheetData.ts");
const { rollDeathSave, deathSavePatch } = await import("../src/rules/championSurvival.ts");
const { luckyRoll } = await import("../src/rules/halfling.ts");

const down: SurvivalSheet = { ...DEMO_CASTER, ownerId: "owner", id: "c", className: "Wizard", subclass: "Evoker",
  species: "Halfling", ruleset: "5e-2024", maxHp: 30, currentHp: 0, items: [], deathSaves: { success: 1, fail: 0 } };
const lightfoot: SurvivalSheet = { ...down, species: "Lightfoot Halfling", ruleset: "5e-2014" };
const champion: SurvivalSheet = { ...down, className: "Fighter", subclass: "Champion", level: 18 };
const revived = { currentHp: 1, deathSaves: { success: 0, fail: 0 } };

function dice(t: TestContext, ...faces: number[]) {
  t.mock.method(Math, "random", () => {
    const face = faces.shift();
    assert.ok(face, "unexpected extra die");
    return (face - 0.5) / 20;
  });
}
const lucky = (original: RollResult, next: number) => luckyRoll(original, undefined, () => next);

test("Luck and Lucky replace a natural 1 on death saves in both SRDs and keep the discarded die", t => {
  dice(t, 1, 1, 1, 1);
  for (const [c, R] of [[down, revised], [lightfoot, classic]] as const) {
    const roll = lucky(rollDeathSave(c, R), 20);
    assert.deepEqual(roll.rolls.map(d => [d.value, d.kept]), [[1, false], [20, true]]);
    assert.deepEqual(deathSavePatch(c, R, roll, true), revived);
    assert.deepEqual(survivalPatch(c, R, roll, "manual"), revived);
    // Without permission or without the trait, the same shape is invalid.
    assert.throws(() => deathSavePatch(c, R, roll));
    assert.throws(() => deathSavePatch({ ...c, species: "Human" }, R, roll, true));
  }
  // Each edition only knows its own trait.
  assert.throws(() => deathSavePatch({ ...down, ruleset: "5e-2014" }, classic, lucky(rollDeathSave(down, classic), 20), true));
  assert.throws(() => deathSavePatch({ ...lightfoot, ruleset: "5e-2024" }, revised, lucky(rollDeathSave(down, revised), 20), true));
});

test("the replacement must be used, a second 1 still counts twice, a declined 1 too", t => {
  dice(t, 1, 1, 1, 1);
  assert.deepEqual(deathSavePatch(down, revised, lucky(rollDeathSave(down, revised), 1), true), { deathSaves: { success: 1, fail: 2 } });
  assert.deepEqual(deathSavePatch(down, revised, lucky(rollDeathSave(down, revised), 9), true), { deathSaves: { success: 1, fail: 1 } });
  assert.deepEqual(deathSavePatch(down, revised, lucky(rollDeathSave(down, revised), 10), true), { deathSaves: { success: 2, fail: 0 } });
  assert.deepEqual(deathSavePatch(down, revised, rollDeathSave(down, revised), true), { deathSaves: { success: 1, fail: 2 } });
});

test("advantage, disadvantage, Champion Defy Death and 2014 exhaustion compare only one rerolled die", t => {
  // Champion 18 (2024): Advantage on death saves, kept 18–20 revives.
  dice(t, 1, 3, 1, 1, 1, 15, 1, 1, 1);
  const adv = lucky(rollDeathSave(champion, revised), 18);
  assert.equal(adv.mode, "adv");
  assert.deepEqual(adv.rolls.map(d => [d.value, d.kept]), [[1, false], [3, false], [18, true]]);
  assert.equal(adv.nat20, false);
  assert.deepEqual(deathSavePatch(champion, revised, adv, true), revived);
  const both = lucky(rollDeathSave(champion, revised), 2);
  assert.deepEqual(deathSavePatch(champion, revised, both, true), { deathSaves: { success: 1, fail: 1 } });
  // 2014 exhaustion 3: Disadvantage; the other die stays the lower one.
  const tired = { ...lightfoot, exhaustion: 3 };
  const dis = lucky(rollDeathSave(tired, classic), 20);
  assert.equal(dis.mode, "dis");
  assert.deepEqual(dis.rolls.map(d => [d.value, d.kept]), [[1, false], [15, true], [20, false]]);
  assert.deepEqual(deathSavePatch(tired, classic, dis, true), { deathSaves: { success: 2, fail: 0 } });
  assert.deepEqual(deathSavePatch(tired, classic, lucky(rollDeathSave(tired, classic), 20), true), { deathSaves: { success: 1, fail: 2 } });
  // 2024 exhaustion lowers the total but not the face that counts as natural.
  const weary = { ...down, exhaustion: 3 };
  const low = lucky(rollDeathSave(weary, revised), 14);
  assert.equal(low.total, 8);
  assert.deepEqual(deathSavePatch(weary, revised, low, true), { deathSaves: { success: 1, fail: 1 } });
  assert.throws(() => deathSavePatch(down, revised, low, true));
});

test("rejects malformed lucky death saves", t => {
  dice(t, 1, 1, 4);
  const roll = lucky(rollDeathSave(down, revised), 12);
  const adv = lucky(rollDeathSave(champion, revised), 12);
  for (const invalid of [
    { ...roll, rolls: [roll.rolls[0], roll.rolls[1], { sides: 20, value: 5, kept: false }] },
    { ...roll, rolls: [{ sides: 20, value: 2, kept: false }, roll.rolls[1]] },
    { ...roll, rolls: roll.rolls.map(d => ({ ...d, kept: !d.kept })), total: 1 },
    { ...roll, rolls: roll.rolls.map(d => ({ ...d, kept: true })) },
    { ...roll, rolls: [roll.rolls[0], { ...roll.rolls[1], sides: 12 }] },
    { ...roll, rolls: [roll.rolls[0], { ...roll.rolls[1], value: 21 }], total: 21 },
    { ...roll, rolls: [roll.rolls[0], { ...roll.rolls[1], value: 1.5 }], total: 1.5 },
    { ...roll, total: 13 }, { ...roll, nat1: true }, { ...roll, criticalHit: true },
    { ...roll, mode: "adv" as const }, { ...roll, modifier: 1, total: 13 },
    { ...roll, rolls: [roll.rolls[1], roll.rolls[0]] }, { ...roll, rolls: null },
  ]) assert.throws(() => deathSavePatch(down, revised, invalid as RollResult, true));
  // Advantage: the higher of the other die and the replacement must be kept.
  assert.deepEqual(adv.rolls.map(d => d.value), [1, 4, 12]);
  assert.deepEqual(deathSavePatch(champion, revised, adv, true), { deathSaves: { success: 2, fail: 0 } });
  for (const invalid of [
    { ...adv, rolls: adv.rolls.map((d, i) => ({ ...d, kept: i === 1 })), total: 4 },
    { ...adv, rolls: adv.rolls.map((d, i) => ({ ...d, kept: i === 0 })), total: 1, nat1: true },
    { ...adv, rolls: [...adv.rolls, { sides: 20, value: 13, kept: false }] },
    { ...adv, mode: "normal" as const },
  ]) assert.throws(() => deathSavePatch(champion, revised, invalid as RollResult, true));
});

function db(current: SurvivalSheet, campaign?: unknown, attempts = 1) {
  const writes: Record<string, unknown>[] = [];
  const reads: unknown[] = [];
  return { writes, reads, ref: { firestore: { current, campaign, writes, reads, attempts } } as unknown as DocumentReference };
}
const party = { ...down, campaignId: "group" };
const on = { settings: { deathSavesPrivate: false, automation: { defaultOn: true, overrides: {} } } };
const off = { settings: { deathSavesPrivate: false, automation: { defaultOn: true, overrides: { rolls: false } } } };

test("campaign auto reroll needs live roll benefits; manual opt-in stays playable; retries never reroll", async t => {
  const roll = lucky({ expression: "1d20+0", mode: "normal", modifier: 0, total: 1, nat1: true, nat20: false,
    rolls: [{ sides: 20, value: 1, kept: true }] }, 20);
  t.mock.method(Math, "random", () => assert.fail("transaction must not roll"));
  for (const campaign of [on, { settings: { automation: { defaultOn: false, overrides: { rolls: true } } } }]) {
    const { ref, writes, reads } = db(party, campaign, 2);
    const result = await claimSurvival(ref, party, revised, roll, "auto");
    assert.deepEqual(result.patch, revived);
    assert.equal(writes.length, 1);
    assert.equal(reads.length, 4); // character + campaign per attempt
  }
  for (const campaign of [off, undefined, { settings: { automation: { defaultOn: false, overrides: {} } } }]) {
    const { ref, writes } = db(party, campaign);
    await assert.rejects(claimSurvival(ref, party, revised, roll, "auto"));
    assert.deepEqual(writes, []);
    const manual = db(party, campaign);
    assert.deepEqual((await claimSurvival(manual.ref, party, revised, roll, "manual")).patch, revived);
  }
  // Auto only comes from a campaign; solo play is an explicit opt-in.
  await assert.rejects(claimSurvival(db(down).ref, down, revised, roll, "auto"));
  await assert.rejects(claimSurvival(db(party, on).ref, party, revised, roll));
  const solo = db(down);
  assert.deepEqual((await claimSurvival(solo.ref, down, revised, roll, "manual")).patch, revived);
  assert.equal(solo.reads.length, 1);
});

test("no extra campaign read for non-halflings or unused Luck", async t => {
  dice(t, 7, 7, 12);
  const human = { ...party, species: "Human" };
  const plain = db(human, off);
  await claimSurvival(plain.ref, human, revised, rollDeathSave(human, revised));
  assert.equal(plain.reads.length, 2);
  const soloHuman = db({ ...human, campaignId: undefined });
  await claimSurvival(soloHuman.ref, { ...human, campaignId: undefined }, revised, rollDeathSave(human, revised));
  assert.equal(soloHuman.reads.length, 1);
  // Luck requested but no natural 1: the stale campaign switch does not matter.
  const unused = db(party, off);
  const roll = rollDeathSave(party, revised);
  assert.deepEqual((await claimSurvival(unused.ref, party, revised, roll, "auto")).patch, { deathSaves: { success: 2, fail: 0 } });
  assert.equal(unused.reads.length, 2);
});
