import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { Character } from "../src/lib/types";
const { loadRules } = await import("../src/rules/index.ts");

// Replace only the Firestore boundary; the callback sees a separate, fresh sheet.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const increment = amount => ({ increment: amount });
        export const runTransaction = (db, callback) => callback({
          get: async ref => ({ data: () => ref.firestore.current }),
          update: (ref, ...args) => db.writes.push([ref.path, ...args]),
        });
      `,
    };
    return next(url, context);
  },
});
const { privateSpell, savePrivateSpell, claimPrivateCantrip } = await import("../src/lib/privateSpells.ts");
hooks.deregister();

const path = "users/owner/characters/sheet";
function target(current: unknown, documentPath = path) {
  const writes: unknown[][] = [];
  const ref = { path: documentPath, id: "sheet", firestore: { current, writes } } as unknown as DocumentReference;
  return { ref, writes };
}

const spark = { name: "Quartz.Spark", level: 0, concentration: true };
const pool = { name: "Opal Pool", level: 9, concentration: false };
const base = {
  ownerId: "owner", className: "Bard", level: 2, spells: [spark.name, "Light"],
  progression: { order: ["Bard", "Wizard"], last: "Wizard", levels: { Bard: 1, Wizard: 1 },
    secondary: { Wizard: { spells: [pool.name], features: [] } } },
} as Character;
const sheet = { ...base, privateSpells: [spark, pool] };

test("only solo class spells resolve, including secondary lists and both grade boundaries", async () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    await loadRules(ruleset);
    const c = { ...sheet, ruleset };
    assert.deepEqual(privateSpell(c, spark.name), spark);
    assert.deepEqual(privateSpell(c, pool.name), pool);
    assert.equal(privateSpell({ ...c, campaignId: "table" }, spark.name), undefined);
    assert.equal(privateSpell({ ...c, spells: [] }, spark.name), undefined);
    assert.equal(privateSpell({ ...c, progression: undefined }, pool.name), undefined);
    assert.equal(privateSpell({ ...c, privateSpells: [{ ...pool, name: "Light" }] }, "Light"), undefined);
  }
  assert.equal(privateSpell(base, spark.name), undefined);
});

test("bad metadata cannot supply a cast or be saved", async () => {
  for (const entry of [
    { ...spark, level: -1 }, { ...spark, level: 10 }, { ...spark, level: 1.5 },
    { ...spark, level: "0" }, { ...spark, concentration: 1 }, { ...spark, concentration: undefined },
    ...["", " ", " padded", "x\ny", "x".repeat(200), "__proto__", "constructor"].map(name => ({ ...spark, name })),
  ]) {
    const c = { ...base, spells: [entry.name] };
    assert.equal(privateSpell({ ...c, privateSpells: [entry] } as Character, entry.name), undefined);
    const { ref, writes } = target(c);
    await assert.rejects(savePrivateSpell(ref, c, entry as typeof spark));
    assert.deepEqual(writes, []);
  }
  for (const privateSpells of [[spark, spark], [spark, { ...spark, level: -1 }], {}, [null]]) {
    const c = { ...base, privateSpells } as Character;
    assert.equal(privateSpell(c, spark.name), undefined);
    const { ref, writes } = target(c);
    await assert.rejects(savePrivateSpell(ref, c, spark));
    assert.deepEqual(writes, []);
  }
});

test("create and edit update only the cards and timestamp, preserving concurrent edits to other cards", async () => {
  const edited = { ...pool, level: 3 };
  for (const expected of [base, sheet]) {
    const fresh = { ...expected, privateSpells: expected === base ? [spark] : [{ ...spark, concentration: false }, pool] };
    const { ref, writes } = target(fresh);
    await savePrivateSpell(ref, expected, { ...edited, extra: "discard" } as typeof pool);
    assert.equal(typeof (writes[0][1] as Character).updatedAt, "number");
    assert.deepEqual(writes, [[path, { privateSpells: [fresh.privateSpells[0], edited],
      updatedAt: (writes[0][1] as Character).updatedAt }]]);
  }
});

test("a stale source, changed card, foreign path, unknown name or SRD spell cannot be saved", async () => {
  for (const current of [undefined, { ...sheet, campaignId: "table" }, { ...sheet, ownerId: "other" },
    { ...sheet, className: "Wizard" }, { ...sheet, ruleset: "5e-2014" }, { ...sheet, spells: [] },
    { ...sheet, progression: { ...base.progression, secondary: { Wizard: { spells: [], features: [] } } } },
    { ...sheet, privateSpells: [{ ...spark, concentration: false }] }]) {
    const { ref, writes } = target(current);
    await assert.rejects(savePrivateSpell(ref, sheet, spark));
    await assert.rejects(claimPrivateCantrip(ref, sheet, spark.name));
    assert.deepEqual(writes, []);
  }
  for (const [name, location] of [["New spell", path], ["Light", path], [spark.name, "users/other/characters/sheet"]]) {
    const { ref, writes } = target(sheet, location);
    await assert.rejects(savePrivateSpell(ref, sheet, { ...spark, name }));
    assert.deepEqual(writes, []);
  }
});

test("a cantrip increments one literal name, optionally starts concentration, and never spends slots", async () => {
  for (const concentration of [false, true]) {
    const shown = { ...sheet, privateSpells: [{ ...spark, concentration }] };
    const { ref, writes } = target({ ...shown, concentration: "Earlier" });
    assert.equal(await claimPrivateCantrip(ref, shown, spark.name), "Earlier");
    assert.deepEqual(writes, [[path, ["spellCasts", spark.name], { increment: 1 },
      "updatedAt", writes[0][4], ...(concentration ? ["concentration", spark.name] : [])]]);
  }
  for (const current of [base, sheet, { ...sheet, privateSpells: [{ ...spark, level: 1 }] }]) {
    const { ref, writes } = target(current);
    await assert.rejects(claimPrivateCantrip(ref, sheet, current === sheet ? pool.name : spark.name));
    assert.deepEqual(writes, []);
  }
});

test("unsupported editions fail closed and unexpected fields never reach the sheet", async () => {
  const unknown = { ...sheet, ruleset: "other" } as unknown as Character;
  const { ref, writes } = target(unknown);
  assert.equal(privateSpell(unknown, spark.name), undefined);
  await assert.rejects(savePrivateSpell(ref, unknown, spark));
  assert.deepEqual(writes, []);
  const extra = { ...spark, damage: "unexpected" };
  assert.deepEqual(privateSpell({ ...sheet, privateSpells: [extra] }, spark.name), spark);
});
