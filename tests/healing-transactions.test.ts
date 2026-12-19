import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import type { HandsChoice } from "../src/rules/layOnHands";
import type { WindChoice } from "../src/rules/secondWind";

// One Firestore stand-in: the target sheet has no path, the campaign document does.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const doc = (_, ...path) => ({ path: path.join("/") });
        export const runTransaction = (db, callback) => callback({
          get: async ref => {
            if (!ref.path) return { data: () => db.current };
            db.reads.push(ref.path);
            if (db.campaignError) throw db.campaignError;
            return { data: () => db.campaign, exists: () => db.campaign !== undefined };
          },
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { windPatch, claimWind } = await import("../src/lib/secondWindPlay.ts");
const { wholenessPatch, claimWholeness } = await import("../src/lib/wholenessPlay.ts");
const { handsPatch, claimHands } = await import("../src/lib/layOnHandsPlay.ts");
hooks.deregister();

const WIND = "Second Wind";
const WHOLE = "Wholeness of Body";
const HANDS = "Lay on Hands";
const manual = { kind: "manual" } as const satisfies WindChoice;
const heal = { kind: "heal", rolled: 4 } as const satisfies WindChoice;
const mind = { kind: "mind", rolled: 6 } as const satisfies WindChoice;

const fighter = { id: "f", ownerId: "player", className: "Fighter", level: 3, ruleset: "5e-2024",
  maxHp: 29, currentHp: 0, tempHp: 0, deathSaves: { success: 1, fail: 2 }, usesUsed: { [WIND]: 1, other: 2 } } as
  SheetCharacter & { deathSaves: { success: number; fail: number } };
const monk = { id: "m", ownerId: "player", className: "Monk", subclass: "Warrior of the Open Hand",
  level: 6, ruleset: "5e-2024", abilities: { wis: 16 }, currentHp: 10, maxHp: 61, tempHp: 3 } as SurvivalSheet;
const classicMonk: SurvivalSheet = { ...monk, ruleset: "5e-2014", subclass: "Way of the Open Hand" };
const paladin = { id: "p", ownerId: "player", className: "Paladin", level: 5, ruleset: "5e-2024",
  maxHp: 40, currentHp: 0, tempHp: 0, deathSaves: { success: 2, fail: 1 }, usesUsed: { [HANDS]: 5 } } as
  SheetCharacter & { deathSaves: { success: number; fail: number } };
const selfHeal: HandsChoice = { self: true, heal: 6, diseases: 0, poisons: 0, conditions: [] };
const otherHeal: HandsChoice = { ...selfHeal, self: false };
const cure: HandsChoice = { ...selfHeal, heal: 0, conditions: ["Poisoned"] };

const off = { defaultOn: true, overrides: { healing: false } };
const allOff = { defaultOn: false, overrides: {} };
const onlyHealing = { defaultOn: false, overrides: { healing: true } };
const denied = Object.assign(new Error("denied"), { code: "permission-denied" });
const offline = Object.assign(new Error("offline"), { code: "unavailable" });

type Campaign = { settings?: { automation?: unknown } } | undefined;
function sheet<T extends SheetCharacter>(current: T, campaign?: Campaign, campaignError?: Error) {
  const db = { current, campaign, campaignError, reads: [] as string[], writes: [] as unknown[][] };
  return { db, target: { firestore: db, id: current.id } as unknown as DocumentReference };
}
const inCampaign = <T extends SheetCharacter>(c: T) => ({ ...c, campaignId: "c1" });
const isStale = (error: unknown) => (error as { stale?: unknown }).stale === true;

test("manual Second Wind spends one use only: no face, HP or death saves; auto keeps healing", () => {
  assert.deepEqual(windPatch(fighter, manual, false), { usesUsed: { [WIND]: 2, other: 2 } });
  assert.deepEqual(windPatch(fighter, heal), {
    usesUsed: { [WIND]: 2, other: 2 }, currentHp: 7, deathSaves: { success: 0, fail: 0 },
  });
  assert.deepEqual(windPatch(fighter, heal, true), windPatch(fighter, heal));
  // The manual choice exists only with manual healing, and a die face only with automatic healing.
  assert.throws(() => windPatch(fighter, manual));
  assert.throws(() => windPatch(fighter, manual, true));
  assert.throws(() => windPatch(fighter, heal, false));
  assert.throws(() => windPatch(fighter, { kind: "manual", rolled: 4 } as unknown as WindChoice, false));
  assert.throws(() => windPatch({ ...fighter, usesUsed: { [WIND]: 2 } }, manual, false));
  assert.throws(() => windPatch(fighter, heal, "no" as unknown as boolean));
  // Tactical Mind is not healing and ignores the switch.
  assert.deepEqual(windPatch(fighter, mind, false), windPatch(fighter, mind));
});

test("manual Wholeness of Body takes no face in either edition and leaves HP alone", () => {
  assert.deepEqual(wholenessPatch(monk, undefined, false), { usesUsed: { [WHOLE]: 1 } });
  assert.deepEqual(wholenessPatch(classicMonk, undefined, false), { usesUsed: { [WHOLE]: 1 } });
  assert.equal(wholenessPatch(monk, 4).currentHp, 17);
  assert.equal(wholenessPatch(monk, 4, true).currentHp, 17);
  assert.throws(() => wholenessPatch(monk, 4, false));
  assert.throws(() => wholenessPatch(monk, undefined, true));
  // Availability rules still apply: a downed Monk cannot take the action.
  assert.throws(() => wholenessPatch({ ...monk, currentHp: 0 }, undefined, false));
  assert.throws(() => wholenessPatch(monk, 4, 1 as unknown as boolean));
});

test("manual self Lay on Hands spends the same points without HP or death saves; other choices are unchanged", () => {
  assert.deepEqual(handsPatch(paladin, selfHeal, false), { usesUsed: { [HANDS]: 11 } });
  assert.deepEqual(handsPatch(paladin, selfHeal), { usesUsed: { [HANDS]: 11 }, currentHp: 6,
    deathSaves: { success: 0, fail: 0 } });
  assert.deepEqual(handsPatch(paladin, { ...selfHeal, conditions: ["Poisoned"] }, false), { usesUsed: { [HANDS]: 16 } });
  for (const choice of [otherHeal, cure]) assert.deepEqual(handsPatch(paladin, choice, false), handsPatch(paladin, choice));
  // Every validation of the choice still holds: the heal cap, the pool and malformed input.
  for (const choice of [{ ...selfHeal, heal: 41 }, { ...selfHeal, heal: 21 }, { ...selfHeal, heal: 1.5 }]) {
    assert.throws(() => handsPatch(paladin, choice, false));
  }
});

test("solo play and the demo default to automatic healing; a manual write in solo is stale", async () => {
  const wind = sheet(fighter);
  await claimWind(wind.target, fighter, heal);
  assert.deepEqual(wind.db.writes[0].slice(0, -1), [["usesUsed", WIND], 2, "currentHp", 7,
    "deathSaves", { success: 0, fail: 0 }, "updatedAt"]);
  assert.deepEqual(wind.db.reads, []);
  for (const run of [
    () => claimWind(sheet(fighter).target, fighter, manual, false),
    () => claimWholeness(sheet(monk).target, monk, undefined, false),
    () => claimHands(sheet(paladin).target, paladin, selfHeal, false),
  ]) await assert.rejects(run(), isStale);
});

test("healing off: the claims spend only their counter, read the live campaign and never touch HP", async () => {
  for (const policy of [off, allOff]) {
    const fight = inCampaign(fighter);
    const wind = sheet(fight, { settings: { automation: policy } });
    await claimWind(wind.target, fight, manual, false);
    assert.deepEqual(wind.db.writes.map(w => w.slice(0, -1)), [[["usesUsed", WIND], 2, "updatedAt"]]);
    assert.deepEqual(wind.db.reads, ["campaigns/c1"]);

    const body = inCampaign(monk);
    const whole = sheet(body, { settings: { automation: policy } });
    await claimWholeness(whole.target, body, undefined, false);
    assert.deepEqual(whole.db.writes.map(w => w.slice(0, -1)), [[["usesUsed", WHOLE], 1, "updatedAt"]]);

    const pal = inCampaign(paladin);
    const hands = sheet(pal, { settings: { automation: policy } });
    await claimHands(hands.target, pal, selfHeal, false);
    assert.deepEqual(hands.db.writes.map(w => w.slice(0, -1)), [[["usesUsed", HANDS], 11, "updatedAt"]]);

    // A stale automatic choice refuses to write.
    await assert.rejects(claimWind(sheet(fight, { settings: { automation: policy } }).target, fight, heal), isStale);
    await assert.rejects(claimWholeness(sheet(body, { settings: { automation: policy } }).target, body, 4), isStale);
    await assert.rejects(claimHands(sheet(pal, { settings: { automation: policy } }).target, pal, selfHeal), isStale);
  }
});

test("healing on (default, legacy or explicit): automatic writes heal; a stale manual choice is refused", async () => {
  for (const campaign of [{}, { settings: {} }, { settings: { automation: onlyHealing } }]) {
    const fight = inCampaign(fighter);
    const wind = sheet(fight, campaign);
    await claimWind(wind.target, fight, heal, true);
    assert.equal(wind.db.writes[0][3], 7);
    const stale = sheet(fight, campaign);
    await assert.rejects(claimWind(stale.target, fight, manual, false), isStale);
    assert.deepEqual(stale.db.writes, []);

    const body = inCampaign(monk);
    await assert.rejects(claimWholeness(sheet(body, campaign).target, body, undefined, false), isStale);
    const pal = inCampaign(paladin);
    await assert.rejects(claimHands(sheet(pal, campaign).target, pal, selfHeal, false), isStale);
  }
});

test("a missing or forbidden campaign allows only the manual spend; other read errors block every write", async () => {
  const fight = inCampaign(fighter);
  const body = inCampaign(monk);
  const pal = inCampaign(paladin);
  for (const [campaign, error] of [[undefined, undefined], [{}, denied]] as const) {
    const wind = sheet(fight, campaign, error);
    await claimWind(wind.target, fight, manual, false);
    assert.equal(wind.db.writes.length, 1);
    const whole = sheet(body, campaign, error);
    await claimWholeness(whole.target, body, undefined, false);
    assert.equal(whole.db.writes.length, 1);
    const hands = sheet(pal, campaign, error);
    await claimHands(hands.target, pal, selfHeal, false);
    assert.deepEqual(hands.db.writes.map(w => w.slice(0, -1)), [[["usesUsed", HANDS], 11, "updatedAt"]]);

    await assert.rejects(claimWind(sheet(fight, campaign, error).target, fight, heal), isStale);
    await assert.rejects(claimWholeness(sheet(body, campaign, error).target, body, 4), isStale);
    await assert.rejects(claimHands(sheet(pal, campaign, error).target, pal, selfHeal), isStale);
  }
  for (const autoHeal of [true, false]) {
    const runs = [
      sheet(fight, { settings: { automation: off } }, offline),
      sheet(body, { settings: { automation: off } }, offline),
      sheet(pal, { settings: { automation: off } }, offline),
    ];
    await assert.rejects(claimWind(runs[0].target, fight, autoHeal ? heal : manual, autoHeal), e => !isStale(e));
    await assert.rejects(claimWholeness(runs[1].target, body, autoHeal ? 4 : undefined, autoHeal), e => !isStale(e));
    await assert.rejects(claimHands(runs[2].target, pal, selfHeal, autoHeal), e => !isStale(e));
    for (const run of runs) assert.deepEqual(run.db.writes, []);
  }
});

test("Tactical Mind, healing another creature and cures never read the campaign", async () => {
  const fight = inCampaign(fighter);
  const wind = sheet(fight, undefined, offline);
  await claimWind(wind.target, fight, mind, false);
  assert.deepEqual(wind.db.reads, []);
  assert.equal(wind.db.writes.length, 1);
  const pal = inCampaign(paladin);
  for (const [choice, spent] of [[otherHeal, 11], [cure, 10]] as const) {
    for (const autoHeal of [true, false]) {
      const hands = sheet(pal, undefined, offline);
      await claimHands(hands.target, pal, choice, autoHeal);
      assert.deepEqual(hands.db.reads, []);
      assert.deepEqual(hands.db.writes.map(w => w.slice(0, -1)), [[["usesUsed", HANDS], spent, "updatedAt"]]);
    }
  }
});

test("a manual spend still rejects a stale sheet or pool, but not unrelated HP changes it does not write", async () => {
  const fight = inCampaign(fighter);
  const policy = { settings: { automation: off } };
  for (const current of [{ ...fight, ownerId: "other" }, { ...fight, usesUsed: { [WIND]: 0 } }, { ...fight, campaignId: "c2" }]) {
    const run = sheet(current, policy);
    await assert.rejects(claimWind(run.target, fight, manual, false));
    assert.deepEqual(run.db.writes, []);
  }
  const hurt = sheet({ ...fight, currentHp: 3, deathSaves: { success: 0, fail: 0 } }, policy);
  await claimWind(hurt.target, fight, manual, false);
  assert.deepEqual(hurt.db.writes.map(w => w.slice(0, -1)), [[["usesUsed", WIND], 2, "updatedAt"]]);
  const pal = inCampaign(paladin);
  const spent = sheet({ ...pal, usesUsed: { [HANDS]: 6 } }, policy);
  await assert.rejects(claimHands(spent.target, pal, selfHeal, false));
  assert.deepEqual(spent.db.writes, []);
});
