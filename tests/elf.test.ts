import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { ElfChoice } from "../src/rules/elf";

const { elfCantrips, elfChoice, elfFeature, elfGrants, elfResources, elfSpells, isElfMarker } = await import("../src/rules/elf.ts");
const { loadRules } = await import("../src/rules/index.ts");
const revised = await loadRules("5e-2024");
const legacy = await loadRules("5e-2014");

const drow: ElfChoice = { lineage: "Drow", ability: "int", skill: "Insight", cantrip: "Dancing Lights" };
const high: ElfChoice = { lineage: "High Elf", ability: "int", skill: "Perception", cantrip: "Fire Bolt" };
const marker = "Elven Lineage: Drow | int | Insight | Dancing Lights (Elf)";
const base = { ownerId: "player", className: "Fighter", level: 5, species: "Elf", features: [marker] } as SheetCharacter;
const old = { ...base, species: "High Elf", ruleset: "5e-2014" as const, features: [elfFeature(high, true)] };

test("only a single canonical marker for this species and edition grants spells", () => {
  assert.equal(elfFeature(drow), marker);
  assert.equal(elfFeature(high, true), "Elven Lineage: High Elf | int | Perception | Fire Bolt (High Elf)");
  assert.equal(isElfMarker("Elven Lineage"), false);
  assert.equal(isElfMarker("  elven lineage : broken"), true);
  assert.deepEqual(elfChoice({ ...base, ruleset: "2024", features: ["Elven Lineage", marker] }), drow);
  assert.deepEqual(elfChoice({ ...old, ruleset: "2014" }), high);
  for (const sheet of [{ ...base, species: "Half-Elf" }, { ...base, ruleset: "5e-2014" }, { ...base, ruleset: "unknown" },
    { ...old, ruleset: undefined }, { ...old, features: [elfFeature(high)] },
    { ...old, features: [elfFeature({ ...high, ability: "wis" }, true)] },
    { ...old, features: [elfFeature({ ...high, skill: "Survival" }, true)] },
    { ...old, features: [elfFeature({ ...high, cantrip: "Elementalism" }, true)] },
    ...[[], [marker, marker], [marker, "elven lineage : broken"], [marker, null], [marker + " "],
      [marker.replace("int", "dex")], [marker.replace("Insight", "Stealth")], [marker.replace("Drow", "Wood Elf")],
      [marker.replace("Drow", "constructor")], [elfFeature({ ...high, cantrip: "Shield" })]].map(features => ({ ...base, features }))]) {
    assert.equal(elfChoice(sheet), undefined);
    assert.deepEqual(elfSpells(sheet as SheetCharacter), []);
    assert.deepEqual(elfGrants(sheet as SheetCharacter), []);
  }
});

test("High Elf cantrips match each edition's Wizard list, including revised replacements", () => {
  for (const rules of [legacy, revised]) {
    const isOld = rules === legacy;
    const cantrips = rules.classSpells("Wizard", 0).map(s => s.name);
    assert.deepEqual(elfCantrips(isOld), cantrips);
    for (const cantrip of cantrips) {
      const sheet = { ...(isOld ? old : base), features: [elfFeature({ ...high, cantrip }, isOld)] };
      assert.deepEqual(elfSpells(sheet), isOld ? [cantrip] : [cantrip, "Detect Magic", "Misty Step"]);
      if (isOld) assert.deepEqual(elfGrants(sheet), []);
    }
  }
});

const lineages: [ElfChoice, string, string][] = [
  [drow, "Faerie Fire", "Darkness"],
  [{ ...high, ability: "cha", cantrip: "Prestidigitation" }, "Detect Magic", "Misty Step"],
  [{ lineage: "Wood Elf", ability: "wis", skill: "Survival", cantrip: "Druidcraft" }, "Longstrider", "Pass without Trace"],
];

test("lineage spells unlock at character levels 3 and 5, with independent free casts", () => {
  for (const [choice, third, fifth] of lineages) {
    for (let level = 1; level <= 20; level++) {
      const sheet = { ...base, features: [elfFeature(choice)], level, usesUsed: { "Elven Lineage 3": 1 } };
      const spells = [choice.cantrip, third, fifth].slice(0, level < 3 ? 1 : level < 5 ? 2 : 3);
      assert.deepEqual(elfSpells(sheet), spells);
      assert.deepEqual(elfGrants(sheet), spells.slice(1).map((spell, i) => {
        const key = i ? "Elven Lineage 5" : "Elven Lineage 3";
        return { spell, key, name: key, max: 1, used: 1 - i, remaining: i };
      }));
    }
  }
  const mixed = { ...base, progression: { order: ["Fighter", "Rogue"], last: "Rogue",
    levels: { Fighter: 2, Rogue: 3 }, secondary: { Rogue: { features: [], spells: [] } } } };
  assert.deepEqual(elfSpells(mixed), ["Dancing Lights", "Faerie Fire", "Darkness"]);
  assert.deepEqual(elfResources(mixed), [{ key: "Elven Lineage 3", spell: "Faerie Fire" }, { key: "Elven Lineage 5", spell: "Darkness" }]);
  assert.deepEqual(elfGrants({ ...mixed, level: 6 }), []);
  assert.deepEqual(elfResources({ ...base, level: 21 }), []);
});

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
const { claimLineageCast } = await import("../src/lib/lineagePlay.ts");
hooks.deregister();

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { db, claim: (expected: SheetCharacter, spell = "Faerie Fire", concentration = true) =>
    claimLineageCast(target, expected, spell, concentration) };
}

test("a free cast atomically records the cast, its own use and only required concentration", async () => {
  for (const [choice, third, fifth] of lineages) {
    const sheet = { ...base, features: [elfFeature(choice)] };
    for (const spell of [third, fifth]) {
      const concentration = revised.getSpell(spell)!.concentration;
      const { db, claim } = transaction({ ...sheet, concentration: "Hex", slotsUsed: { 1: 1 } });
      assert.equal(await claim(sheet, spell, concentration), "Hex");
      const key = spell === third ? "Elven Lineage 3" : "Elven Lineage 5";
      const [use, count, cast, change, timestamp, at, ...extra] = db.writes[0];
      assert.deepEqual([use, count, cast, change, timestamp], [["usesUsed", key], 1, ["spellCasts", spell], { increment: 1 }, "updatedAt"]);
      assert.equal(typeof at, "number");
      assert.deepEqual(extra, concentration ? ["concentration", spell] : []);
      db.current = { ...sheet, usesUsed: { [key]: 1 } };
      await assert.rejects(claim(sheet, spell, concentration));
      await assert.rejects(claim(db.current, spell, concentration));
      assert.equal(db.writes.length, 1);
    }
  }
});

test("no write for stale sources, corrupt counters, invalid targets or forged cast details", async () => {
  for (const current of [undefined, { ...base, ownerId: "other" }, { ...base, spells: ["Faerie Fire"] },
    { ...base, features: [elfFeature({ ...drow, ability: "cha" })] }, { ...base, species: "Human" }]) {
    const { db, claim } = transaction(current);
    await assert.rejects(claim(base));
    assert.deepEqual(db.writes, []);
  }
  for (const sheet of [old, { ...base, level: 2 }, ...[null, [], ...[-1, 0.5, 2, "0", null].map(n => ({ "Elven Lineage 3": n }))]
    .map(usesUsed => ({ ...base, usesUsed } as SheetCharacter))]) {
    const { db, claim } = transaction(sheet);
    await assert.rejects(claim(sheet));
    assert.deepEqual(db.writes, []);
  }
  const { db, claim } = transaction(base);
  await assert.rejects(claim(base, "Dancing Lights"));
  await assert.rejects(claim(base, "Detect Magic"));
  await assert.rejects(claim(base, "Faerie Fire", false));
  assert.deepEqual(db.writes, []);
});

test("Forest Gnome's second and third cast spend exactly one each and do not touch concentration or slots", async () => {
  const name = "Speak with Animals";
  const key = "Gnomish Lineage";
  const sheet = { ...base, species: "Gnome", features: ["Gnomish Lineage: Forest Gnome | wis (Gnome)"], concentration: "Hex" };
  for (const used of [0, 1, 2]) {
    const current = { ...sheet, usesUsed: { [key]: used } };
    const { db, claim } = transaction(current);
    assert.equal(await claim(current, name, false), "Hex");
    assert.deepEqual(db.writes[0].slice(0, 5), [["usesUsed", key], used + 1, ["spellCasts", name], { increment: 1 }, "updatedAt"]);
    assert.equal(db.writes[0].length, 6);
    db.current = { ...sheet, usesUsed: { [key]: used + 1 } };
    await assert.rejects(claim(current, name, false));
    if (used === 2) await assert.rejects(claim(db.current, name, false));
    db.current = { ...current, features: ["Gnomish Lineage: Rock Gnome | wis (Gnome)"] };
    await assert.rejects(claim(current, name, false));
    assert.equal(db.writes.length, 1);
  }
});

test("Tiefling free spells use distinct edition keys, reject stale changes and preserve slots", async () => {
  for (const [ruleset, prefix, features] of [
    ["5e-2014", "Infernal Legacy", []],
    ["5e-2024", "Fiendish Legacy", ["Fiendish Legacy: Infernal | cha | Medium (Tiefling)"]],
  ] as const) {
    const sheet = { ...base, species: "Tiefling", ruleset, features: [...features] };
    const { claim, db } = transaction(sheet);
    await claim(sheet, "Hellish Rebuke", false);
    await claim(sheet, "Darkness", true);
    assert.deepEqual(db.writes.map(w => w[0]), [["usesUsed", prefix + " 3"], ["usesUsed", prefix + " 5"]]);
    assert.deepEqual(db.writes[0].slice(6), []);
    assert.deepEqual(db.writes[1].slice(6), ["concentration", "Darkness"]);
    db.current = { ...sheet, usesUsed: { [prefix + " 3"]: 1 } };
    await assert.rejects(claim(sheet, "Hellish Rebuke", false));
    await assert.rejects(claim(db.current, "Hellish Rebuke", false));
    db.current = { ...sheet, features: ["Fiendish Legacy: Chthonic | int | Small (Tiefling)"] };
    await assert.rejects(claim(sheet, "Darkness", true));
    assert.equal(db.writes.length, 2);
  }
});
