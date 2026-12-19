import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import { getRules } from "../src/rules/index.ts";

const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (_, collection, id) => collection + "/" + id;
        export const runTransaction = (db, callback) => callback({
          get: async ref => ({ data: () => typeof ref === "string" ? db.campaign : db.current }),
          update: (_, data) => db.writes.push(data),
        });
      `,
    };
    return next(url, context);
  },
});
const { claimSurvival, survivalPatch } = await import("../src/lib/survivalPlay.ts");
hooks.deregister();
const R = getRules("5e-2024");
const sheet = { ownerId: "owner", id: "c", className: "Fighter", level: 18, subclass: "Champion", ruleset: R.id,
  abilities: { str: 16, dex: 10, con: 14, int: 9, wis: 14, cha: 10 }, maxHp: 81, currentHp: 40,
  items: [], deathSaves: { success: 0, fail: 0 } } as SurvivalSheet;
const fallen = { ...sheet, campaignId: "group", currentHp: 0 };
const revive = { expression: "2d20kh1+0", mode: "adv" as const, nat1: false, nat20: false,
  modifier: 0, total: 18, rolls: [{ sides: 20, value: 3, kept: false }, { sides: 20, value: 18, kept: true }] };

function db(current: SurvivalSheet, campaign?: unknown) {
  const writes: Record<string, unknown>[] = [];
  return { writes, ref: { firestore: { current, campaign, writes } } as unknown as DocumentReference };
}

test("turn-start actions only patch the chosen benefit and require eligibility", async () => {
  const { writes, ref } = db({ ...sheet, tempHp: 7 });
  await claimSurvival(ref, sheet, R, "rally");
  assert.deepEqual(writes, [{ currentHp: 47, updatedAt: writes[0].updatedAt }]);
  assert.deepEqual(survivalPatch(sheet, R, "heroic"), { inspiration: true });
  assert.throws(() => survivalPatch({ ...sheet, inspiration: true }, R, "heroic"));
  assert.throws(() => survivalPatch({ ...sheet, exhaustion: 6 }, R, "heroic"));
  assert.throws(() => survivalPatch({ ...fallen, deathSaves: { success: 1, fail: 3 } }, R, "heroic"));
  assert.throws(() => survivalPatch({ ...sheet, level: 9 }, R, "heroic"));
  assert.throws(() => survivalPatch({ ...sheet, level: 17 }, R, "rally"));
  assert.throws(() => survivalPatch({ ...sheet, currentHp: 41 }, R, "rally"));
  assert.throws(() => survivalPatch(fallen, R, "rally"));
});

test("stale inspiration, rally and death save inputs never write", async () => {
  await assert.rejects(claimSurvival(db({ ...sheet, inspiration: true }).ref, sheet, R, "heroic"));
  await assert.rejects(claimSurvival(db({ ...sheet, currentHp: 30 }).ref, sheet, R, "rally"));
  for (const edit of [{ ownerId: "other" }, { campaignId: "elsewhere" }, { currentHp: 1 }, { level: 17 },
    { deathSaves: { success: 1, fail: 0 } }, { items: [{ name: "Ring" }] }, { exhaustion: 1 }]) {
    const { ref, writes } = db({ ...fallen, ...edit } as SurvivalSheet);
    // A manual Defy Death arm is valid without a campaign doc, so only the stale input refuses it.
    await assert.rejects(claimSurvival(ref, fallen, R, revive, undefined, "manual"));
    assert.deepEqual(writes, []);
  }
});

test("Defy Death writes HP and counters together; shared log requires a resolved public campaign", async () => {
  // A missing campaign lends no roll benefits, so its Advantage must come from the manual arm.
  for (const [campaign, expected, source] of [[undefined, null, "manual"], [{ settings: { deathSavesPrivate: true } }, null, "auto"],
    [{ settings: { deathSavesPrivate: false } }, "group", "auto"]] as const) {
    const { ref, writes } = db(fallen, campaign);
    const result = await claimSurvival(ref, fallen, R, revive, undefined, source);
    assert.equal(result.logCampaign, expected);
    assert.deepEqual(writes, [{ currentHp: 1, deathSaves: { success: 0, fail: 0 }, updatedAt: writes[0].updatedAt }]);
  }
});
