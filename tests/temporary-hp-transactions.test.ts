import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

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
const { adrenalinePatch, claimAdrenaline } = await import("../src/lib/adrenalineRushPlay.ts");
const { claimTireless, claimTirelessReplacement } = await import("../src/lib/tirelessPlay.ts");
hooks.deregister();

const RUSH = "Adrenaline Rush";
const TIRELESS = "Tireless";

const orc = { id: "o", ownerId: "player", ruleset: "5e-2024", species: "Orc", className: "Rogue",
  level: 1, speed: 30, currentHp: 10, maxHp: 10, tempHp: 0, campaignId: "c1" } as SurvivalSheet;
const guardedOrc: SurvivalSheet = { ...orc, tempHp: 7, usesUsed: { [RUSH]: 1, other: 2 } };
const ranger = { id: "r", ownerId: "player", className: "Ranger", ruleset: "5e-2024", level: 10,
  abilities: { wis: 16 }, currentHp: 60, maxHp: 60, tempHp: 0, campaignId: "c1" } as SurvivalSheet;
const guardedRanger: SurvivalSheet = { ...ranger, tempHp: 6, usesUsed: { [TIRELESS]: 2 } };
const spentRanger: SurvivalSheet = { ...guardedRanger, usesUsed: { [TIRELESS]: 3 } };
const solo = <T extends SurvivalSheet>(c: T) => ({ ...c, campaignId: undefined });

const off = { defaultOn: true, overrides: { temporaryHp: false } };
const allOff = { defaultOn: false, overrides: {} };
const onlyTemporaryHp = { defaultOn: false, overrides: { temporaryHp: true } };
const healingOff = { defaultOn: true, overrides: { healing: false } };
const denied = Object.assign(new Error("denied"), { code: "permission-denied" });
const offline = Object.assign(new Error("offline"), { code: "unavailable" });

type Campaign = { settings?: { automation?: unknown } } | undefined;
function sheet(current: SurvivalSheet, campaign?: Campaign, campaignError?: Error) {
  const db = { current, campaign, campaignError, reads: [] as string[], writes: [] as unknown[][] };
  return { db, target: { firestore: db, id: current.id } as unknown as DocumentReference };
}
const fields = (writes: unknown[][]) => writes.map(w => w.slice(0, -1));
const isStale = (error: unknown) => (error as { stale?: unknown }).stale === true;

// Every claim the campaign switch gates: the automatic and the manual way for each grant.
const automatic = [
  { name: "Adrenaline Rush", c: orc, run: (t: DocumentReference, c: SurvivalSheet) => claimAdrenaline(t, c, "replace") },
  { name: "Tireless", c: ranger, run: (t: DocumentReference, c: SurvivalSheet) => claimTireless(t, c, 4) },
];
const manual = [
  { name: "Adrenaline Rush", c: orc, counter: [RUSH, 1],
    run: (t: DocumentReference, c: SurvivalSheet) => claimAdrenaline(t, c, "manual") },
  { name: "Tireless", c: ranger, counter: [TIRELESS, 1],
    run: (t: DocumentReference, c: SurvivalSheet) => claimTireless(t, c, null) },
] as const;

test("a manual Adrenaline Rush spends one use only, with or without temp HP", () => {
  assert.deepEqual(adrenalinePatch(orc, "manual"), { usesUsed: { [RUSH]: 1 } });
  assert.deepEqual(adrenalinePatch(guardedOrc, "manual"), { usesUsed: { [RUSH]: 2, other: 2 } });
  assert.throws(() => adrenalinePatch({ ...orc, usesUsed: { [RUSH]: 2 } }, "manual"));
  assert.throws(() => adrenalinePatch({ ...orc, currentHp: 0 }, "manual"));
});

test("solo play keeps the automatic grants and never reads a campaign; a manual spend there is stale", async () => {
  const rush = sheet(solo(orc));
  await claimAdrenaline(rush.target, solo(orc), "replace");
  assert.deepEqual(fields(rush.db.writes), [[["usesUsed", RUSH], 1, "tempHp", 2, "updatedAt"]]);
  const rest = sheet(solo(ranger));
  await claimTireless(rest.target, solo(ranger), 4);
  assert.deepEqual(fields(rest.db.writes), [[["usesUsed", TIRELESS], 1, "tempHp", 7, "updatedAt"]]);
  assert.deepEqual([...rush.db.reads, ...rest.db.reads], []);
  for (const { c, run } of manual) {
    const stale = sheet(solo(c));
    await assert.rejects(run(stale.target, solo(c)), isStale);
    assert.deepEqual(stale.db.writes, []);
  }
});

test("temp HP grants off: manual claims spend only their counter after reading the live campaign", async () => {
  for (const policy of [off, allOff]) {
    for (const { c, counter, run } of manual) {
      const claim = sheet(c, { settings: { automation: policy } });
      await run(claim.target, c);
      assert.deepEqual(fields(claim.db.writes), [[["usesUsed", counter[0]], counter[1], "updatedAt"]]);
      assert.deepEqual(claim.db.reads, ["campaigns/c1"]);
    }
    for (const { c, run } of automatic) {
      const stale = sheet(c, { settings: { automation: policy } });
      await assert.rejects(run(stale.target, c), isStale);
      assert.deepEqual(stale.db.writes, []);
    }
  }
});

test("a manual spend never touches existing temp HP", async () => {
  const rush = sheet(guardedOrc, { settings: { automation: off } });
  await claimAdrenaline(rush.target, guardedOrc, "manual");
  assert.deepEqual(fields(rush.db.writes), [[["usesUsed", RUSH], 2, "updatedAt"]]);
  const rest = sheet(guardedRanger, { settings: { automation: off } });
  await claimTireless(rest.target, guardedRanger, null);
  assert.deepEqual(fields(rest.db.writes), [[["usesUsed", TIRELESS], 3, "updatedAt"]]);
});

test("temp HP grants on (default, legacy, explicit, healing off): automatic grants write; manual is stale", async () => {
  for (const campaign of [{}, { settings: {} }, { settings: { automation: onlyTemporaryHp } },
    { settings: { automation: healingOff } }]) {
    const rush = sheet(orc, campaign);
    await claimAdrenaline(rush.target, orc, "replace");
    assert.deepEqual(fields(rush.db.writes), [[["usesUsed", RUSH], 1, "tempHp", 2, "updatedAt"]]);
    const rest = sheet(ranger, campaign);
    await claimTireless(rest.target, ranger, 4);
    assert.deepEqual(fields(rest.db.writes), [[["usesUsed", TIRELESS], 1, "tempHp", 7, "updatedAt"]]);
    for (const { c, run } of manual) {
      const stale = sheet(c, campaign);
      await assert.rejects(run(stale.target, c), isStale);
      assert.deepEqual(stale.db.writes, []);
    }
  }
});

test("a deleted or forbidden campaign allows only the manual spend; other read errors block every write", async () => {
  for (const [campaign, error] of [[undefined, undefined], [{}, denied]] as const) {
    for (const { c, run } of manual) {
      const claim = sheet(c, campaign, error);
      await run(claim.target, c);
      assert.equal(claim.db.writes.length, 1);
    }
    for (const { c, run } of automatic) {
      const stale = sheet(c, campaign, error);
      await assert.rejects(run(stale.target, c), isStale);
      assert.deepEqual(stale.db.writes, []);
    }
  }
  for (const { c, run } of [...automatic, ...manual]) {
    const blocked = sheet(c, { settings: { automation: off } }, offline);
    await assert.rejects(run(blocked.target, c), e => !isStale(e));
    assert.deepEqual(blocked.db.writes, []);
  }
});

test("replacing Tireless temp HP after the switch turned off is refused, and the spent use is not refunded", async () => {
  for (const campaign of [{ settings: { automation: off } }, undefined]) {
    const stale = sheet(spentRanger, campaign);
    await assert.rejects(claimTirelessReplacement(stale.target, guardedRanger, 4), isStale);
    assert.deepEqual(stale.db.writes, []);
  }
  const replace = sheet(spentRanger, { settings: { automation: onlyTemporaryHp } });
  await claimTirelessReplacement(replace.target, guardedRanger, 4);
  assert.deepEqual(fields(replace.db.writes), [["tempHp", 7, "updatedAt"]]);
  // A manual spend has no roll to replace with.
  const manualReplace = sheet(spentRanger, { settings: { automation: off } });
  await assert.rejects(claimTirelessReplacement(manualReplace.target, guardedRanger, null as unknown as number));
  assert.deepEqual(manualReplace.db.writes, []);
});

test("manual claims still reject stale sheets, spent pools and malformed choices", async () => {
  const policy = { settings: { automation: off } };
  for (const { c, run } of manual) {
    for (const patch of [{ ownerId: "other" }, { id: "other" }, { campaignId: "c2" }, { tempHp: 3 },
      { usesUsed: { [RUSH]: 1, [TIRELESS]: 1 } }]) {
      const stale = sheet({ ...c, ...patch } as SurvivalSheet, policy);
      await assert.rejects(run(stale.target, c));
      assert.deepEqual(stale.db.writes, []);
    }
  }
  for (const face of [undefined, 0, 9, 1.5, "4"]) {
    await assert.rejects(claimTireless(sheet(ranger, policy).target, ranger, face as unknown as number));
  }
  await assert.rejects(claimAdrenaline(sheet(orc, policy).target, orc, "stack" as never));
  await assert.rejects(claimTireless(sheet(spentRanger, policy).target, spentRanger, null));
  await assert.rejects(claimAdrenaline(sheet({ ...orc, usesUsed: { [RUSH]: 2 } }, policy).target,
    { ...orc, usesUsed: { [RUSH]: 2 } }, "manual"));
});
