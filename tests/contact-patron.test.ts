import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";

const { loadRules } = await import("../src/rules/index.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { CONTACT_PATRON, PATRON_SPELL, subclassSpellBenefits: benefits, subclassSpellChoices: choices } =
  await import("../src/rules/subclassSpells.ts");
const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");

// Keep the real transaction callback and capture its field paths and transformations.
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
const { claimContactPatron } = await import("../src/lib/contactPatronPlay.ts");
hooks.deregister();

const warlock = { ownerId: "player", className: "Warlock", level: 9, ruleset: revised.id } as SheetCharacter;
function mixed(level: number): SheetCharacter {
  return { ...warlock, className: "Wizard", level: level + 3, progression: {
    order: ["Wizard", "Warlock"], last: "Warlock", levels: { Wizard: 3, Warlock: level },
    secondary: { Warlock: { features: [], spells: [] } },
  } };
}

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { db, claim: (expected: SheetCharacter) => claimContactPatron(target, expected) };
}

test("only revised Warlock 9+ gains Contact Other Plane, independently of patron", () => {
  for (const rules of [old, revised]) {
    for (const level of [1, 8, 9, 20]) {
      for (const subclass of [undefined, rules.subclassOf("Warlock"), "Custom Patron"]) {
        const grant = benefits(rules, "Warlock", level, subclass);
        const allowed = rules === revised && level >= 9;
        assert.equal(grant.prepared.has(PATRON_SPELL), allowed);
        assert.equal(grant.fixed.has(PATRON_SPELL), allowed);
        assert.equal(grant.temporary.has(PATRON_SPELL), false);
        assert.equal(choices(rules, "Warlock", grant, [PATRON_SPELL]).some(s => s.name === PATRON_SPELL), !allowed);
      }
    }
  }
  assert.equal(benefits(revised, "Wizard", 20).prepared.has(PATRON_SPELL), false);
});

test("manual duplicates cost no preparation, leaving all ten ordinary Warlock 9 choices", () => {
  const grant = benefits(revised, "Warlock", 9);
  const quota = revised.spellCount("Warlock", 9, warlock.abilities).count;
  assert.equal(quota, 10);
  const normal = choices(revised, "Warlock", grant).filter(s => s.level > 0 && s.level <= 5).slice(0, quota);
  const saved = [...normal.map(s => s.name), PATRON_SPELL, PATRON_SPELL];
  const picked = saved.filter(s => !grant.fixed.has(s));
  assert.equal(picked.length, quota);
  assert.equal(new Set([...picked, ...grant.prepared]).size, quota + 1);
});

test("patron cast writes only its use, cast increment and timestamp; only a Long Rest renews it", async () => {
  for (const expected of [warlock, mixed(9)]) {
    const current = { ...expected, concentration: "Hex", slotsUsed: { pact: 2, 1: 3 },
      spellCasts: { [PATRON_SPELL]: 2 }, usesUsed: { custom: 3 } };
    const { db, claim } = transaction(current);
    assert.equal(await claim(expected), "Hex");
    assert.equal(db.writes.length, 1);
    const [use, count, spell, change, timestamp, at, ...extra] = db.writes[0];
    assert.deepEqual([use, count, spell, change, timestamp], [
      ["usesUsed", "Contact Patron"], 1, ["spellCasts", "Contact Other Plane"], { increment: 1 }, "updatedAt",
    ]);
    assert.equal(typeof at, "number");
    assert.deepEqual(extra, []);
    const spent = { ...current, usesUsed: { custom: 3, [CONTACT_PATRON]: 1 } };
    db.current = spent;
    await assert.rejects(claim(expected), /bereits verbraucht/);
    assert.equal(db.writes.length, 1);
    assert.equal(rechargeShort(spent)[CONTACT_PATRON], undefined);
    assert.deepEqual(rechargeLong(spent), { custom: 3 });
  }
});

test("reject stale, unqualified and malformed sheets before writing", async () => {
  for (const current of [undefined, { ...warlock, ownerId: "other" }, { ...warlock, spells: [PATRON_SPELL] }]) {
    const { db, claim } = transaction(current);
    await assert.rejects(claim(warlock), /Charakter geändert/);
    assert.equal(db.writes.length, 0);
  }
  for (const current of [{ ...warlock, ruleset: old.id }, { ...warlock, level: 8 }, { ...warlock, className: "Wizard" },
    mixed(8), { ...mixed(9), level: 11 }, { ...warlock, usesUsed: { [CONTACT_PATRON]: -1 } }]) {
    const { db, claim } = transaction(current);
    await assert.rejects(claim(current));
    assert.equal(db.writes.length, 0);
  }
});
