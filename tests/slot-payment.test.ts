import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { SlotRow } from "../src/rules/types";

const { RECALL } = await import("../src/rules/featEligibility.ts");
const { setAll, setArea } = await import("../src/lib/automation.ts");
// Firestore stand-in: the character and its campaign as the transaction sees them.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const increment = amount => ({ increment: amount });
        export const doc = (db, path, id) => ({ path, id });
        export const runTransaction = (db, callback) => callback({
          get: async ref => {
            db.reads.push(ref.path ?? "character");
            const fail = db.campaigns[ref.id]?.fails;
            if (ref.path === "campaigns" && fail) throw Object.assign(new Error("FirebaseError: raw " + fail), { code: fail });
            if (ref.path === "campaigns") return { exists: () => !!db.campaigns[ref.id], data: () => db.campaigns[ref.id] };
            return { data: () => db.current };
          },
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { claimSlotCast, slotsLive, checkSlotMode, recallFace, slotConsequence, slotPickScope, pickStillValid, SlotModeError, CampaignUnavailableError } =
  await import("../src/lib/slotPayment.ts");
hooks.deregister();

const wizard = { ownerId: "player", className: "Wizard", level: 5, ruleset: "5e-2024", campaignId: "camp" } as SheetCharacter;
const solo = { ...wizard, campaignId: undefined } as SheetCharacter;
const one: SlotRow = { key: "1", label: "Level 1", spellLevel: 1, total: 4 };
const two: SlotRow = { key: "2", label: "Level 2", spellLevel: 2, total: 3 };
const pact: SlotRow = { key: "pact", label: "Pact Slots (Level 2)", spellLevel: 2, total: 2 };
const slotsOf = () => [one, two, pact];
const manual = { settings: { automation: setArea(undefined, "slots", false) } };
const auto = { settings: { automation: setAll(true) } };

function transaction(current: SheetCharacter | undefined, campaign: object | undefined = manual) {
  const db = { current, campaigns: campaign ? { camp: campaign } : {}, reads: [] as string[], writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { db, writes: db.writes, claim: (expected: SheetCharacter, args: Partial<Parameters<typeof claimSlotCast>[2]> = {}) =>
    claimSlotCast(target, expected, { spell: "Magic Missile", row: one, shownAuto: false, concentration: false, slotsOf, ...args }) };
}

function fields(writes: unknown[][]) {
  assert.equal(writes.length, 1);
  const out = writes[0];
  const stamp = out[out.indexOf("updatedAt") + 1];
  assert.equal(typeof stamp, "number");
  return out.map(v => v === stamp ? "<now>" : v);
}

test("the live slot mode follows the campaign policy; a missing campaign counts as manual like the sheet", () => {
  assert.equal(slotsLive(undefined, undefined), true);
  assert.equal(slotsLive("camp", { exists: true, settings: {} }), true);
  assert.equal(slotsLive("camp", { exists: true, settings: { automation: setAll(false) } }), false);
  assert.equal(slotsLive("camp", { exists: true, settings: { automation: setArea(setAll(false), "slots", true) } }), true);
  assert.equal(slotsLive("camp", { exists: false }), false);
  assert.doesNotThrow(() => checkSlotMode(undefined, undefined, true));
  assert.throws(() => checkSlotMode(undefined, undefined, false), SlotModeError);
  assert.throws(() => checkSlotMode("camp", { exists: true, settings: auto.settings }, false), SlotModeError);
  assert.throws(() => checkSlotMode("camp", { exists: true, settings: manual.settings }, true), SlotModeError);
});

test("a manual d4 face must be a whole number from 1 to 4", () => {
  for (const [input, face] of [["1", 1], ["4", 4], [" 3 ", 3]] as const) assert.equal(recallFace(input), face);
  for (const input of ["", "0", "5", "2.5", "-1", "1e0", "x", "3a"]) assert.equal(recallFace(input), undefined);
});

test("the dialog names the concentration consequence of the chosen spell", () => {
  assert.deepEqual(slotConsequence("Magic Missile", false, "Bless"), { kind: "none" });
  assert.deepEqual(slotConsequence("Hold Person", true, ""), { kind: "start" });
  assert.deepEqual(slotConsequence("Hold Person", true, "Bless"), { kind: "replace", ended: "Bless" });
  assert.deepEqual(slotConsequence("Bless", true, "Bless"), { kind: "restart" });
});

test("a selection belongs to one sheet, campaign, mode, slot state and concentration", () => {
  const c = { ...wizard, slotsUsed: { "1": 1 }, concentration: "Bless" } as SheetCharacter;
  const pick = slotPickScope("uid/c1", c, one, false);
  assert.ok(pickStillValid(pick, "uid/c1", c, false));
  assert.equal(pickStillValid(pick, "uid/c2", c, false), false);
  assert.equal(pickStillValid(pick, "uid/c1", c, true), false);
  assert.equal(pickStillValid(pick, "uid/c1", { ...c, slotsUsed: { "1": 2 } }, false), false);
  assert.equal(pickStillValid(pick, "uid/c1", { ...c, slotsUsed: { "1": 1, "2": 1 } }, false), true, "another level does not matter");
  assert.equal(pickStillValid(pick, "uid/c1", { ...c, concentration: "" }, false), false);
  assert.equal(pickStillValid(pick, "uid/c1", { ...c, campaignId: "other" }, false), false);
});

test("a confirmed manual payment writes only that slot, the cast count and concentration", async () => {
  const c = { ...wizard, slotsUsed: { "1": 1, "2": 2 }, concentration: "Bless" } as SheetCharacter;
  const tx = transaction(c);
  assert.equal(await tx.claim(c, { spell: "Hold Person", row: two, concentration: true }), "Bless");
  assert.deepEqual(tx.db.reads, ["character", "campaigns"]);
  assert.deepEqual(fields(tx.writes), [["spellCasts", "Hold Person"], { increment: 1 }, "updatedAt", "<now>",
    ["slotsUsed", "2"], 3, "concentration", "Hold Person"]);
  for (const row of [one, pact]) {
    const plain = transaction(c);
    await plain.claim(c, { row });
    assert.deepEqual(fields(plain.writes), [["spellCasts", "Magic Missile"], { increment: 1 }, "updatedAt", "<now>",
      ["slotsUsed", row.key], (c.slotsUsed?.[row.key] ?? 0) + 1]);
  }
});

test("a dialog shown in another mode, or after the campaign changed, never writes", async () => {
  const c = { ...wizard, slotsUsed: {} } as SheetCharacter;
  for (const [shownAuto, campaign] of [[false, auto], [true, manual], [true, undefined], [false, { settings: {} }]] as const) {
    const tx = transaction(c, campaign);
    await assert.rejects(tx.claim(c, { shownAuto }), SlotModeError);
    assert.deepEqual(tx.writes, []);
  }
  // Solo play is always automatic, so a manual dialog for a sheet that left its campaign is stale.
  const left = transaction(solo, undefined);
  await assert.rejects(left.claim(solo), SlotModeError);
  const soloAuto = transaction({ ...solo, slotsUsed: {} } as SheetCharacter, undefined);
  await soloAuto.claim(solo, { shownAuto: true });
  assert.deepEqual(soloAuto.db.reads, ["character"]);
  assert.equal(soloAuto.writes.length, 1);
  const moved = transaction({ ...c, campaignId: "other" } as SheetCharacter);
  await assert.rejects(moved.claim(c));
  assert.deepEqual(moved.writes, []);
});

test("a manual confirmation aborts when the slot or concentration changed after the dialog", async () => {
  const c = { ...wizard, slotsUsed: { "1": 1 }, concentration: "" } as SheetCharacter;
  for (const current of [{ ...c, slotsUsed: { "1": 2 } }, { ...c, slotsUsed: { "1": 0 } }, { ...c, concentration: "Bless" },
    { ...c, ownerId: "other" }, { ...c, level: 6 }, undefined]) {
    const tx = transaction(current as SheetCharacter | undefined);
    await assert.rejects(tx.claim(c, { spell: "Hold Person", concentration: true }));
    assert.deepEqual(tx.writes, []);
  }
  // A concurrent concentration change is irrelevant to a spell without concentration.
  const other = transaction({ ...c, concentration: "Bless" } as SheetCharacter);
  await other.claim(c);
  assert.equal(other.writes.length, 1);
  // The automatic path keeps paying from the live count, as before.
  const live = transaction({ ...c, slotsUsed: { "1": 2 } } as SheetCharacter, auto);
  await live.claim(c, { shownAuto: true });
  assert.deepEqual(fields(live.writes).slice(4), [["slotsUsed", "1"], 3]);
});

test("exhausted, malformed, forged or disallowed slots never write", async () => {
  const c = { ...wizard, slotsUsed: { "1": 4 } } as SheetCharacter;
  for (const [current, args] of [
    [c, {}],
    [{ ...wizard, slotsUsed: { "1": -1 } }, {}],
    [{ ...wizard, slotsUsed: { "1": 0.5 } }, {}],
    [wizard, { row: { ...one, total: 5 } }],
    [wizard, { row: { ...one, spellLevel: 2 } }],
    [wizard, { row: { ...one, key: "9" } }],
    [wizard, { allowed: () => false }],
  ] as const) {
    const tx = transaction(current as SheetCharacter);
    await assert.rejects(tx.claim(current as SheetCharacter, args as object));
    assert.deepEqual(tx.writes, []);
  }
});

test("Spell Recall needs a real d4 face from an eligible caster and still pays on a miss", async () => {
  const epic = { ...wizard, level: 19, features: [RECALL + " (Feat)"], slotsUsed: {} } as SheetCharacter;
  const kept = transaction(epic);
  await kept.claim(epic, { recall: 1 });
  assert.deepEqual(fields(kept.writes), [["spellCasts", "Magic Missile"], { increment: 1 }, "updatedAt", "<now>"]);
  const paid = transaction(epic);
  await paid.claim(epic, { recall: 3 });
  assert.deepEqual(fields(paid.writes).slice(4), [["slotsUsed", "1"], 1]);
  for (const recall of [undefined, 0, 5, 2.5, NaN]) {
    const tx = transaction(epic);
    await assert.rejects(tx.claim(epic, { recall }));
    assert.deepEqual(tx.writes, []);
  }
  // No free bypass: a caster without the boon cannot send a face.
  const plain = transaction({ ...wizard, slotsUsed: {} } as SheetCharacter);
  await assert.rejects(plain.claim(wizard, { recall: 1 }));
  assert.deepEqual(plain.writes, []);
  // A matching face still requires a free slot of that level.
  const full = { ...epic, slotsUsed: { "1": 4 } } as SheetCharacter;
  await assert.rejects(transaction(full).claim(full, { recall: 1 }));
});

test("a denied campaign read is a localized unavailable campaign; another read error stays fail-closed", async () => {
  const c = { ...wizard, slotsUsed: {} } as SheetCharacter;
  for (const shownAuto of [false, true]) {
    const tx = transaction(c, { fails: "permission-denied" });
    await assert.rejects(tx.claim(c, { shownAuto }), error => {
      assert.ok(error instanceof CampaignUnavailableError);
      assert.ok(!(error instanceof SlotModeError));
      assert.doesNotMatch((error as Error).message, /FirebaseError|permission/i);
      return true;
    });
    assert.deepEqual(tx.writes, []);
  }
  // Offline or any other failure is not a denial: no detach offer, no write, no raw text.
  for (const fails of ["unavailable", "internal"]) {
    const tx = transaction(c, { fails });
    await assert.rejects(tx.claim(c), error => {
      assert.ok(!(error instanceof CampaignUnavailableError));
      assert.doesNotMatch((error as Error).message, /FirebaseError/);
      return true;
    });
    assert.deepEqual(tx.writes, []);
  }
});