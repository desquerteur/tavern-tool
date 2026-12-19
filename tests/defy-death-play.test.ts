import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { type TestContext } from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { RollResult } from "../src/lib/dice";
import type { SurvivalSheet } from "../src/rules/championSurvival";

// Campaign reads: `campaign === "denied"` makes the read throw (rules refuse it), undefined is a missing doc.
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
              get: async ref => {
                db.reads.push(ref);
                if (typeof ref !== "string") return { data: () => db.current };
                if (db.campaign === "denied") throw new Error("permission-denied");
                const campaign = typeof db.campaign === "function" ? db.campaign() : db.campaign;
                return { data: () => campaign };
              },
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
const { defyAdvantage, defyAuto, defyKey, defySource } = await import("../src/lib/defyDeathPlay.ts");

const champion: SurvivalSheet = { ...DEMO_CASTER, ownerId: "owner", id: "c", className: "Fighter", subclass: "Champion",
  level: 18, ruleset: "5e-2024", maxHp: 41, currentHp: 0, items: [], deathSaves: { success: 1, fail: 1 } };
const party: SurvivalSheet = { ...champion, campaignId: "group" };
const revived = { currentHp: 1, deathSaves: { success: 0, fail: 0 } };
const policy = (overrides: Record<string, boolean>, defaultOn = true) =>
  ({ settings: { deathSavesPrivate: false, automation: { defaultOn, overrides } } });
const on = policy({});
const off = policy({ rolls: false });
const changed = /Kampagnenregeln|campaign rules/;

function dice(t: TestContext, ...faces: number[]) {
  t.mock.method(Math, "random", () => {
    const face = faces.shift();
    assert.ok(face, "unexpected extra die");
    return (face - 0.5) / 20;
  });
}
const roll = (faces: number[], modifier = 0): RollResult => {
  const mode = faces.length === 2 ? "adv" as const : "normal" as const;
  const face = Math.max(...faces);
  return { expression: (mode === "adv" ? "2d20kh1" : "1d20") + (modifier < 0 ? modifier : "+" + modifier), mode,
    modifier, total: face + modifier, nat1: face === 1, nat20: face === 20,
    rolls: faces.map((value, i) => ({ sides: 20, value, kept: i === faces.indexOf(face) })) };
};
function db(current: SurvivalSheet, campaign?: unknown, attempts = 1) {
  const writes: Record<string, unknown>[] = [];
  const reads: unknown[] = [];
  return { writes, reads, ref: { firestore: { current, campaign, writes, reads, attempts } } as unknown as DocumentReference };
}

test("Defy Death advantage is automatic in solo, demo and enabled campaigns only", () => {
  assert.equal(defyAuto({ campaignId: undefined, demo: false, rollBenefits: false }), true);
  assert.equal(defyAuto({ campaignId: "group", demo: true, rollBenefits: false }), true);
  assert.equal(defyAuto({ campaignId: "group", demo: false, rollBenefits: true }), true);
  assert.equal(defyAuto({ campaignId: "group", demo: false, rollBenefits: false }), false);
  // Without the feature no source; automatic policy ignores the arm; manual needs the arm.
  assert.equal(defySource({ defy: false, auto: true, armed: true }), undefined);
  assert.equal(defySource({ defy: true, auto: true, armed: false }), "auto");
  assert.equal(defySource({ defy: true, auto: true, armed: true }), "auto");
  assert.equal(defySource({ defy: true, auto: false, armed: true }), "manual");
  assert.equal(defySource({ defy: true, auto: false, armed: false }), undefined);
});

test("the one-shot arm key changes with character, campaign, policy and eligibility", () => {
  const base = { channel: "owner/c", campaignId: "group", demo: false, rollBenefits: false, eligible: true };
  const key = defyKey(base);
  for (const edit of [{ channel: "owner/d" }, { campaignId: "other" }, { campaignId: undefined }, { rollBenefits: true },
    { eligible: false }, { demo: true }]) assert.notEqual(defyKey({ ...base, ...edit }), key, JSON.stringify(edit));
  assert.equal(defyKey({ ...base }), key);
  // Demo play never belongs to a campaign.
  assert.equal(defyKey({ ...base, demo: true, campaignId: "x" }), defyKey({ ...base, demo: true, campaignId: "y" }));
});

test("the transaction accepts a source only under the live policy it matches", () => {
  assert.equal(defyAdvantage(true, "auto", true), true);
  assert.equal(defyAdvantage(true, "manual", true), true); // armed just before the DM enabled roll benefits
  assert.equal(defyAdvantage(true, "manual", false), true);
  assert.equal(defyAdvantage(true, undefined, false), false);
  assert.throws(() => defyAdvantage(true, "auto", false), changed);
  assert.throws(() => defyAdvantage(true, undefined, true), changed);
  // Without Defy Death a source grants nothing; the roll mode check rejects a stale advantage roll.
  assert.equal(defyAdvantage(false, "auto", true), false);
  assert.equal(defyAdvantage(false, undefined, true), false);
});

test("without Defy Death advantage the ordinary die still revives on 18–20 and keeps modifiers", t => {
  dice(t, 18, 19, 20, 17, 1, 9, 9);
  for (const face of [18, 19, 20]) {
    const r = rollDeathSave(champion, revised, false);
    assert.equal(r.mode, "normal");
    assert.equal(r.rolls.length, 1);
    assert.equal(r.rolls[0].value, face);
    assert.deepEqual(deathSavePatch(champion, revised, r, false, false), revived);
    // An ordinary die is not an advantage roll and vice versa.
    assert.throws(() => deathSavePatch(champion, revised, r));
  }
  assert.deepEqual(deathSavePatch(champion, revised, rollDeathSave(champion, revised, false), false, false), { deathSaves: { success: 2, fail: 1 } });
  assert.deepEqual(deathSavePatch(champion, revised, rollDeathSave(champion, revised, false), false, false), { deathSaves: { success: 1, fail: 3 } });
  // 2024 exhaustion still lowers the total, not the revival face.
  const weary = { ...champion, exhaustion: 2 };
  const low = rollDeathSave(weary, revised, false);
  assert.equal(low.total, 5);
  assert.equal(low.modifier, -4);
  assert.deepEqual(deathSavePatch(weary, revised, low, false, false), { deathSaves: { success: 1, fail: 2 } });
  assert.throws(() => deathSavePatch(weary, revised, roll([9, 9], -4), false, false));
  assert.deepEqual(deathSavePatch(weary, revised, roll([18], -4), false, false), revived);
  assert.throws(() => deathSavePatch(champion, revised, roll([3, 18]), false, false));
});

test("demo and local patches follow the declared source; legacy Champions never gain advantage", t => {
  assert.deepEqual(survivalPatch(champion, revised, roll([3, 18]), undefined, "auto"), revived);
  assert.deepEqual(survivalPatch(champion, revised, roll([3, 18]), undefined, "manual"), revived);
  assert.deepEqual(survivalPatch(champion, revised, roll([18]), undefined, undefined), revived);
  assert.throws(() => survivalPatch(champion, revised, roll([18]), undefined, "auto"));
  assert.throws(() => survivalPatch(champion, revised, roll([3, 18]), undefined, undefined));
  const legacy = { ...champion, ruleset: "5e-2014" };
  dice(t, 18);
  const r = rollDeathSave(legacy, classic, true);
  assert.equal(r.mode, "normal");
  assert.deepEqual(survivalPatch(legacy, classic, r, undefined, "auto"), { deathSaves: { success: 2, fail: 1 } });
});

test("solo Defy Death stays automatic and reads no campaign", async t => {
  t.mock.method(Math, "random", () => assert.fail("transaction must not roll"));
  const solo = db(champion, undefined, 2);
  assert.deepEqual((await claimSurvival(solo.ref, champion, revised, roll([3, 18]), undefined, "auto")).patch, revived);
  assert.equal(solo.writes.length, 1);
  assert.equal(solo.reads.length, 2); // character per attempt only
  const plain = db(champion);
  await assert.rejects(claimSurvival(plain.ref, champion, revised, roll([18])));
  assert.deepEqual(plain.writes, []);
});

test("enabled campaign: automatic advantage; an ordinary die from a stale switch is refused without a write", async t => {
  t.mock.method(Math, "random", () => assert.fail("transaction must not roll"));
  for (const campaign of [on, policy({ rolls: true }, false), { settings: {} }]) {
    const auto = db(party, campaign, 2);
    const result = await claimSurvival(auto.ref, party, revised, roll([3, 18]), undefined, "auto");
    assert.deepEqual(result.patch, revived);
    assert.equal(result.logCampaign, "group");
    assert.equal(auto.writes.length, 1);
    assert.equal(auto.reads.length, 4);
    // A one-shot armed just before the DM switched benefits on still matches.
    assert.deepEqual((await claimSurvival(db(party, campaign).ref, party, revised, roll([3, 18]), undefined, "manual")).patch, revived);
    const ordinary = db(party, campaign);
    await assert.rejects(claimSurvival(ordinary.ref, party, revised, roll([18])), changed);
    assert.deepEqual(ordinary.writes, []);
  }
});

test("disabled, missing or unreadable campaign: no automatic advantage, manual and ordinary dice stay playable", async t => {
  t.mock.method(Math, "random", () => assert.fail("transaction must not roll"));
  for (const campaign of [off, policy({}, false), undefined]) {
    const auto = db(party, campaign);
    await assert.rejects(claimSurvival(auto.ref, party, revised, roll([3, 18]), undefined, "auto"), changed);
    assert.deepEqual(auto.writes, []);
    const manual = db(party, campaign, 2);
    assert.deepEqual((await claimSurvival(manual.ref, party, revised, roll([3, 18]), undefined, "manual")).patch, revived);
    assert.equal(manual.writes.length, 1);
    const ordinary = db(party, campaign);
    assert.deepEqual((await claimSurvival(ordinary.ref, party, revised, roll([19]))).patch, revived);
    assert.deepEqual((await claimSurvival(db(party, campaign).ref, party, revised, roll([12]))).patch,
      { deathSaves: { success: 2, fail: 1 } });
    // The manual arm cannot be smuggled onto an ordinary die, nor an advantage roll without one.
    await assert.rejects(claimSurvival(db(party, campaign).ref, party, revised, roll([18]), undefined, "manual"));
    await assert.rejects(claimSurvival(db(party, campaign).ref, party, revised, roll([3, 18])));
  }
  for (const source of ["auto", "manual", undefined] as const) {
    const denied = db(party, "denied");
    await assert.rejects(claimSurvival(denied.ref, party, revised, roll(source ? [3, 18] : [18]), undefined, source));
    assert.deepEqual(denied.writes, []);
  }
});

test("a policy change between roll and write is rechecked on every attempt and never rerolls", async t => {
  t.mock.method(Math, "random", () => assert.fail("transaction must not roll"));
  // Rolled automatically, then the DM switches roll benefits off before the retry.
  const states = [on, off];
  const flip = db(party, () => states.shift() ?? off, 2);
  await assert.rejects(claimSurvival(flip.ref, party, revised, roll([3, 18]), undefined, "auto"), changed);
  assert.deepEqual(flip.writes, []);
  // Rolled an ordinary die with benefits off, then the DM enables them.
  const late = [off, on];
  const back = db(party, () => late.shift() ?? on, 2);
  await assert.rejects(claimSurvival(back.ref, party, revised, roll([18])), changed);
  assert.deepEqual(back.writes, []);
});

test("Halfling Luck on top of a manual Defy Death arm keeps its own policy", async () => {
  const halfling = { ...party, species: "Halfling" };
  const lucky = luckyRoll(roll([1, 1]), undefined, () => 18);
  assert.deepEqual(lucky.rolls.map(d => [d.value, d.kept]), [[1, false], [1, false], [18, true]]);
  assert.deepEqual((await claimSurvival(db(halfling, off).ref, halfling, revised, lucky, "manual", "manual")).patch, revived);
  await assert.rejects(claimSurvival(db(halfling, off).ref, halfling, revised, lucky, "auto", "manual"), changed);
  const plain = luckyRoll(roll([1]), undefined, () => 19);
  assert.deepEqual((await claimSurvival(db(halfling, off).ref, halfling, revised, plain, "manual")).patch, revived);
});
