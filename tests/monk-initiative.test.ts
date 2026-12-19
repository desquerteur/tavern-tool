import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import type { MonkChoice } from "../src/rules/monkInitiative";

const { monkInitiative } = await import("../src/rules/monkInitiative.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const focus = "Focus Points";
const ki = "Ki Points";
const metabolism = "Uncanny Metabolism";
const perfect = { kind: "perfect" } as const;
const heal = { kind: "metabolism", rolled: 5 } as const;
const monk = { id: "m", ownerId: "player", className: "Monk", level: 15, ruleset: "5e-2024",
  currentHp: 10, maxHp: 40, tempHp: 3, usesUsed: { [focus]: 13, other: 2 } } as SurvivalSheet;
const classic = { ...monk, ruleset: "5e-2014" as const, level: 20, usesUsed: { [ki]: 20 } };
const mixed: SurvivalSheet = { ...monk, className: "Rogue", level: 18, progression: {
  order: ["Rogue", "Monk"], last: "Monk", levels: { Rogue: 14, Monk: 4 },
  secondary: { Monk: { features: [], spells: [] } },
}, usesUsed: { [focus]: 4 } };
const down = { ...mixed, currentHp: 0, deathSaves: { success: 2, fail: 1 } };

test("only level 20 classic Monks with no Ki left regain four", () => {
  assert.equal(monkInitiative({ ...classic, level: 19, usesUsed: { [ki]: 19 } }), undefined);
  assert.deepEqual(monkInitiative(classic), { level: 20, old: true, key: ki, spent: 20,
    die: 10, metabolism: false, perfect: 4, used: false });
  assert.equal(monkInitiative({ ...classic, usesUsed: { [ki]: 19 } })?.perfect, 0);
});

test("revised Martial Arts thresholds and secondary Monk levels control recovery", () => {
  assert.equal(monkInitiative({ ...monk, level: 1, usesUsed: {} }), undefined);
  for (const [level, die] of [[2, 6], [4, 6], [5, 8], [10, 8], [11, 10], [16, 10], [17, 12], [20, 12]]) {
    assert.equal(monkInitiative({ ...monk, level, usesUsed: {} })?.die, die);
  }
  assert.deepEqual(monkInitiative(mixed), { level: 4, old: false, key: focus, spent: 4,
    die: 6, metabolism: true, perfect: 0, used: false });
});

test("Perfect Focus restores to four at Monk 15+, even after Metabolism", () => {
  assert.equal(monkInitiative({ ...monk, level: 14 })?.perfect, 0);
  for (const remaining of [0, 1, 2, 3, 4, 5]) {
    const pool = monkInitiative({ ...monk, usesUsed: { [focus]: 15 - remaining, [metabolism]: 1 } });
    assert.equal(pool?.perfect, Math.max(0, 4 - remaining));
    assert.equal(pool?.used, true);
    assert.equal(pool?.metabolism, false);
  }
});

test("invalid tracks, counters, HP, exhaustion and death saves prevent recovery", () => {
  for (const c of [{ ...monk, className: "Rogue" }, { ...mixed, level: 19 }, { ...monk, level: 21 },
    { ...monk, usesUsed: null as never }, { ...monk, usesUsed: [] as never },
    { ...monk, currentHp: 41 }, { ...monk, currentHp: -1 }, { ...monk, maxHp: NaN },
    { ...monk, tempHp: -1 }, { ...monk, exhaustion: 6 }, { ...monk, exhaustion: 1.5 },
    { ...down, deathSaves: { success: 0, fail: 3 } }, { ...down, deathSaves: { success: 4, fail: 1 } },
    ...[null, -1, 0.5, 16, "1"].map(n => ({ ...monk, usesUsed: { [focus]: n as number } })),
    ...[null, -1, 0.5, 2, "1"].map(n => ({ ...monk, usesUsed: { [metabolism]: n as number } }))]) {
    assert.equal(monkInitiative(c), undefined);
  }
});

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const doc = (_, ...path) => ({ path: path.join("/") });
        // The target sheet has no path; the campaign document does.
        export const runTransaction = (db, callback) => callback({
          get: async ref => {
            if (!ref.path) return { data: () => db.current };
            (db.reads ??= []).push(ref.path);
            if (db.campaignError) throw db.campaignError;
            return { data: () => db.campaign };
          },
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { monkPatch, claimMonk } = await import("../src/lib/monkInitiativePlay.ts");
hooks.deregister();

test("perfect recoveries change only the point pool", () => {
  assert.deepEqual(monkPatch(classic, perfect), { usesUsed: { [ki]: 16 } });
  assert.deepEqual(monkPatch(monk, perfect), { usesUsed: { [focus]: 11, other: 2 } });
  assert.throws(() => monkPatch({ ...monk, usesUsed: { [focus]: 11 } }, perfect));
  assert.throws(() => monkPatch(mixed, perfect));
  assert.throws(() => monkPatch(classic, heal));
});

test("Metabolism heals by Monk level plus the die, resets saves at zero and respects the cap", () => {
  const usesUsed = { [focus]: 0, [metabolism]: 1 };
  assert.deepEqual(monkPatch(down, heal), { currentHp: 9, deathSaves: { success: 0, fail: 0 }, usesUsed });
  assert.deepEqual(monkPatch({ ...mixed, currentHp: 39 }, heal), { currentHp: 40, usesUsed });
  assert.deepEqual(monkPatch({ ...mixed, currentHp: 40 }, heal), { usesUsed });
  const spent = { ...mixed, usesUsed: { ...usesUsed, [focus]: 2 } };
  assert.throws(() => monkPatch(spent, heal));
  assert.deepEqual(rechargeShort(spent), { [focus]: 0 });
  assert.deepEqual(rechargeLong(spent), {});
});

test("requires spent Focus and a valid die even at full HP", () => {
  assert.throws(() => monkPatch({ ...monk, usesUsed: {} }, heal));
  for (const choice of [null, { kind: "other", rolled: 1 },
    ...[0, 1.5, 7, NaN, "1"].map(rolled => ({ ...heal, rolled }))]) {
    assert.throws(() => monkPatch({ ...mixed, currentHp: 40 }, choice as MonkChoice));
  }
});

function transaction(current: SurvivalSheet, id = "m", campaign?: unknown, campaignError?: Error) {
  const writes: unknown[][] = [];
  const reads: string[] = [];
  return { writes, reads, target: { firestore: { current, writes, reads, campaign, campaignError }, id } as unknown as DocumentReference };
}

const manual = { kind: "metabolism", rolled: null } as const satisfies MonkChoice;
const healingOff = { settings: { automation: { defaultOn: true, overrides: { healing: false } } } };
const allOff = { settings: { automation: { defaultOn: false, overrides: {} } } };
const onlyHealing = { settings: { automation: { defaultOn: false, overrides: { healing: true } } } };
const isStale = (error: unknown) => (error as { stale?: unknown }).stale === true;
const denied = Object.assign(new Error("denied"), { code: "permission-denied" });
const offline = Object.assign(new Error("offline"), { code: "unavailable" });

test("manual Metabolism restores Focus and marks the use without a die, HP or death saves", () => {
  const usesUsed = { [focus]: 0, [metabolism]: 1 };
  assert.deepEqual(monkPatch(down, manual), { usesUsed });
  assert.deepEqual(monkPatch({ ...mixed, currentHp: 40 }, manual), { usesUsed });
  assert.deepEqual(monkPatch(monk, manual), { usesUsed: { [focus]: 0, other: 2, [metabolism]: 1 } });
  // Same availability rules: spent Focus, unused Metabolism, revised rules only.
  assert.throws(() => monkPatch({ ...monk, usesUsed: {} }, manual));
  assert.throws(() => monkPatch({ ...mixed, usesUsed: { [focus]: 2, [metabolism]: 1 } }, manual));
  assert.throws(() => monkPatch(classic, manual));
  // Only an explicit null means manual; an absent or malformed roll is invalid.
  for (const rolled of [undefined, "", false, 0]) {
    assert.throws(() => monkPatch(mixed, { kind: "metabolism", rolled } as unknown as MonkChoice));
  }
  assert.throws(() => monkPatch(mixed, { kind: "metabolism" } as unknown as MonkChoice));
});

test("solo and demo Metabolism stay automatic without reading a campaign; a manual claim there is stale", async () => {
  const auto = transaction(down);
  await claimMonk(auto.target, down, heal);
  assert.equal(auto.writes.length, 1);
  assert.deepEqual(auto.reads, []);
  const stale = transaction(down);
  await assert.rejects(claimMonk(stale.target, down, manual), isStale);
  assert.deepEqual(stale.writes, []);
});

test("campaign healing on keeps automatic Metabolism; a manual choice is stale", async () => {
  const sheet = { ...down, campaignId: "c1" };
  for (const campaign of [{}, { settings: {} }, onlyHealing]) {
    const auto = transaction(sheet, "m", campaign);
    await claimMonk(auto.target, sheet, heal);
    assert.deepEqual(auto.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 0,
      ["usesUsed", metabolism], 1, "currentHp", 9, "deathSaves", { success: 0, fail: 0 }, "updatedAt"]]);
    assert.deepEqual(auto.reads, ["campaigns/c1"]);
    const stale = transaction(sheet, "m", campaign);
    await assert.rejects(claimMonk(stale.target, sheet, manual), isStale);
    assert.deepEqual(stale.writes, []);
  }
});

test("campaign healing off: manual Metabolism writes only the counters; an automatic roll is stale", async () => {
  const sheet = { ...down, campaignId: "c1", usesUsed: { ...down.usesUsed, other: 4 } };
  for (const campaign of [healingOff, allOff]) {
    const run = transaction(sheet, "m", campaign);
    await claimMonk(run.target, sheet, manual);
    assert.deepEqual(run.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 0,
      ["usesUsed", metabolism], 1, "updatedAt"]]);
    assert.deepEqual(run.reads, ["campaigns/c1"]);
    const stale = transaction(sheet, "m", campaign);
    await assert.rejects(claimMonk(stale.target, sheet, heal), isStale);
    assert.deepEqual(stale.writes, []);
  }
});

test("a deleted or forbidden campaign allows only manual Metabolism; other read errors block both", async () => {
  const sheet = { ...mixed, campaignId: "c1" };
  for (const [campaign, error] of [[undefined, undefined], [{}, denied]] as const) {
    const run = transaction(sheet, "m", campaign, error);
    await claimMonk(run.target, sheet, manual);
    assert.equal(run.writes.length, 1);
    const stale = transaction(sheet, "m", campaign, error);
    await assert.rejects(claimMonk(stale.target, sheet, heal), isStale);
    assert.deepEqual(stale.writes, []);
  }
  for (const choice of [heal, manual]) {
    const run = transaction(sheet, "m", healingOff, offline);
    await assert.rejects(claimMonk(run.target, sheet, choice), e => !isStale(e));
    assert.deepEqual(run.writes, []);
  }
});

test("Perfect Focus and Perfect Self never read the campaign", async () => {
  for (const sheet of [{ ...monk, campaignId: "c1" }, { ...classic, campaignId: "c1" }]) {
    const run = transaction(sheet, "m", healingOff, offline);
    await claimMonk(run.target, sheet, perfect);
    assert.deepEqual(run.reads, []);
    assert.equal(run.writes.length, 1);
  }
});

test("an absent or invalid roll is rejected before reading the campaign or writing", async () => {
  const sheet = { ...mixed, campaignId: "c1" };
  for (const rolled of [undefined, 0, 7, 1.5, "1"]) {
    const run = transaction(sheet, "m", healingOff);
    await assert.rejects(claimMonk(run.target, sheet, { kind: "metabolism", rolled } as unknown as MonkChoice), e => !isStale(e));
    assert.deepEqual(run.writes, []);
    assert.deepEqual(run.reads, []);
  }
});

test("manual Metabolism ignores HP-only changes it does not write but rejects stale pools and identity", async () => {
  const sheet = { ...down, campaignId: "c1" };
  const hurt = transaction({ ...sheet, currentHp: 3, tempHp: 0, deathSaves: { success: 0, fail: 0 } }, "m", healingOff);
  await claimMonk(hurt.target, sheet, manual);
  assert.deepEqual(hurt.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 0,
    ["usesUsed", metabolism], 1, "updatedAt"]]);
  for (const patch of [{ ownerId: "other" }, { campaignId: "c2" }, { level: 17 }, { usesUsed: { [focus]: 3 } },
    { usesUsed: { [focus]: 4, [metabolism]: 1 } }]) {
    const run = transaction({ ...sheet, ...patch }, "m", healingOff);
    await assert.rejects(claimMonk(run.target, sheet, manual));
    assert.deepEqual(run.writes, []);
  }
});

test("atomic writes patch only changed fields, leaving concurrent edits to other counters intact", async () => {
  const a = transaction({ ...down, usesUsed: { ...down.usesUsed, other: 4 } });
  await claimMonk(a.target, down, heal);
  assert.deepEqual(a.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 0,
    ["usesUsed", metabolism], 1, "currentHp", 9, "deathSaves", { success: 0, fail: 0 }, "updatedAt"]]);
  const b = transaction(monk);
  await claimMonk(b.target, monk, perfect);
  assert.deepEqual(b.writes.map(args => args.slice(0, -1)), [[["usesUsed", focus], 11, "updatedAt"]]);
});

test("stale identity, class progression, health or either counter abort the claim", async () => {
  for (const patch of [{ ownerId: "other" }, { id: "other" }, { campaignId: "next" },
    { ruleset: "5e-2014" as const }, { level: 17 }, { progression: { ...mixed.progression!, last: "Rogue" } },
    { currentHp: 2 }, { maxHp: 41 }, { tempHp: 2 }, { exhaustion: 1 }, { deathSaves: { success: 1, fail: 1 } },
    { deathSaves: { success: 2, fail: 2 } }, { usesUsed: { [focus]: 3 } },
    { usesUsed: { [focus]: 4, [metabolism]: 1 } }]) {
    const { target, writes } = transaction({ ...down, ...patch });
    await assert.rejects(claimMonk(target, down, heal));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimMonk(transaction(monk, "other").target, monk, perfect));
  const spent = transaction({ ...monk, usesUsed: { ...monk.usesUsed, [metabolism]: 1 } });
  await assert.rejects(claimMonk(spent.target, monk, perfect));
});
