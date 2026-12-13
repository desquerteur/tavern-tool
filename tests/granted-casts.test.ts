import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";

const { grantedCasts } = await import("../src/rules/grantedCasts.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { getRules } = await import("../src/rules/index.ts");
const { subclassSpellBenefits } = await import("../src/rules/subclassSpells.ts");

// Run the production callback against a fresh snapshot and capture all field-path writes.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const increment = amount => ({ increment: amount });
        export const runTransaction = (db, callback) => callback({
          get: async () => ({ data: () => db.current }),
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { claimGrantedCast } = await import("../src/lib/grantedCastPlay.ts");
hooks.deregister();

const paladin = { ownerId: "player", className: "Paladin", level: 5, ruleset: "5e-2024" } as SheetCharacter;
const ranger = { ...paladin, className: "Ranger" };
const mark = "Hunter's Mark";
const mixed: SheetCharacter = { ...paladin, level: 6, progression: {
  order: ["Paladin", "Ranger"], last: "Ranger", levels: { Paladin: 4, Ranger: 2 },
  secondary: { Ranger: { features: [], spells: [] } },
} };

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { db, claim: (expected: SheetCharacter, source = "Ranger", spell = mark) =>
    claimGrantedCast(target, expected, source, spell) };
}

test("revised grants follow class levels, always-prepared spells and the SRD Ranger table", () => {
  for (let level = 1; level <= 20; level++) {
    const max = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6][level - 1];
    assert.deepEqual(grantedCasts({ ...ranger, level }), [
      { className: "Ranger", spell: mark, key: "Favored Enemy", name: "Favored Enemy", max, used: 0, remaining: max },
    ]);
    const spells = level < 2 ? [] : level < 5 ? ["Divine Smite"] : ["Divine Smite", "Find Steed"];
    assert.deepEqual(grantedCasts({ ...paladin, level }).map(g => g.spell), spells);
    for (const sheet of [ranger, paladin]) {
      const rules = getRules(sheet.ruleset);
      const benefits = subclassSpellBenefits(rules, sheet.className, level);
      for (const grant of grantedCasts({ ...sheet, level })) {
        assert.ok(benefits.fixed.has(grant.spell));
        assert.equal(!!rules.getSpell(grant.spell)?.concentration, grant.spell === mark);
      }
      assert.deepEqual(grantedCasts({ ...sheet, level, ruleset: "5e-2014" }), []);
    }
  }
});

test("secondary tracks share existing counters with manual corrections and Long Rest only", () => {
  const spent = { ...mixed, usesUsed: { "Paladins Smite": 1, "Favored Enemy": 2, custom: 3 } };
  assert.deepEqual(grantedCasts(spent), [
    { className: "Paladin", spell: "Divine Smite", key: "Paladins Smite", name: "Paladin’s Smite", max: 1, used: 1, remaining: 0 },
    { className: "Ranger", spell: mark, key: "Favored Enemy", name: "Favored Enemy", max: 2, used: 2, remaining: 0 },
  ]);
  assert.deepEqual(rechargeShort(spent), {});
  assert.deepEqual(rechargeLong(spent), { custom: 3 });
});

test("claim writes only one resource, cast increment, timestamp and Hunter's Mark concentration", async () => {
  for (const sheet of [mixed, paladin]) {
    const expected = { ...sheet, usesUsed: { "Favored Enemy": 1 } };
    for (const grant of grantedCasts(expected)) {
      const { db, claim } = transaction({ ...expected, concentration: "Hex", slotsUsed: { 1: 2 },
        spellCasts: { [grant.spell]: 2 }, usesUsed: { ...expected.usesUsed, custom: 1 } });
      assert.equal(await claim(expected, grant.className, grant.spell), "Hex");
      assert.equal(db.writes.length, 1);
      const [use, count, spell, change, timestamp, at, ...extra] = db.writes[0];
      assert.deepEqual([use, count, spell, change, timestamp], [
        ["usesUsed", grant.key], grant.used + 1, ["spellCasts", grant.spell], { increment: 1 }, "updatedAt",
      ]);
      assert.equal(typeof at, "number");
      assert.deepEqual(extra, grant.spell === mark ? ["concentration", mark] : []);
    }
  }
});

test("a stale Ranger claim cannot spend the next charge on retry", async () => {
  const { db, claim } = transaction(ranger);
  await claim(ranger);
  db.current = { ...ranger, usesUsed: { "Favored Enemy": 1 } };
  await assert.rejects(claim(ranger));
  assert.equal(db.writes.length, 1);
  await claim(db.current);
  assert.equal(db.writes[1][1], 2);
});

test("reject invalid sources, corrupt counters, exhausted uses and stale owners before any write", async () => {
  for (const current of [undefined, { ...ranger, ownerId: "other" }, { ...ranger, spells: [mark] }]) {
    const { db, claim } = transaction(current);
    await assert.rejects(claim(ranger));
    assert.deepEqual(db.writes, []);
  }
  for (const current of [{ ...mixed, level: 7 }, { ...ranger, ruleset: "5e-2014" as const }, paladin,
    ...[-1, 0.5, 3, 4, null, "1"].map(n => ({ ...ranger, usesUsed: { "Favored Enemy": n as number } }))]) {
    const { db, claim } = transaction(current);
    await assert.rejects(claim(current));
    assert.deepEqual(db.writes, []);
  }
  const { db, claim } = transaction(mixed);
  await assert.rejects(claim(mixed, "Paladin", mark));
  await assert.rejects(claim(mixed, "Ranger", "Divine Smite"));
  await assert.rejects(claim(mixed, "Paladin", "Find Steed"));
  assert.deepEqual(db.writes, []);
});
