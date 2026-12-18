import { test } from "node:test";
import assert from "node:assert/strict";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character, PendingEdit } from "../src/lib/types";
import { rules2024 } from "../src/rules/2024";
import { rules2014 } from "../src/rules/2014";

const trait = "Fiendish Legacy (Tiefling)";
const abyssal = "Fiendish Legacy: Abyssal | int | Small (Tiefling)";
const infernal = "Fiendish Legacy: Infernal | cha | Medium (Tiefling)";

function approve(changes: PendingEdit["changes"], before: Partial<Character> = {}) {
  const request = { changes, at: 1, by: "player", byName: "Player" };
  const sheet: Character = {
    ownerId: "player", name: "Test", className: "Barbarian", level: 3, species: "Tiefling",
    ruleset: "5e-2024", background: "Soldier", features: [trait, abyssal, "Rage"],
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
    maxHp: 32, currentHp: 30, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    savingThrows: ["str", "con"], spells: [], equipment: [], notes: "",
    usesUsed: { "Fiendish Legacy 3": 1 }, ...before, pendingEdit: request,
  };
  return pendingEditFields(sheet, request, "player", sheet.ruleset === "5e-2014" ? rules2014 : rules2024);
}

test("only previously unchosen revised Tieflings can defer the whole choice", () => {
  const deferred = { features: [trait, "Rage"] };
  assert.deepEqual(approve(deferred, { features: [trait] }), deferred);
  assert.throws(() => approve(deferred));
  assert.throws(() => approve({ ...deferred, species: "Tiefling" }, { species: "Orc", features: [] }));
  assert.throws(() => approve({ ...deferred, ruleset: "5e-2024" }, { ruleset: "5e-2014", features: [] }));
});

test("approval changes legacy, ability or size without touching spells or spent uses", () => {
  for (const mark of [infernal, abyssal.replace("Abyssal", "Chthonic"), abyssal.replace("int", "wis"), abyssal.replace("Small", "Medium")]) {
    const pick = { features: [trait, mark, "Rage"] };
    assert.deepEqual(approve(pick), pick);
    assert.deepEqual(approve(pick, { features: [trait] }), pick);
  }
});

test("approval rejects duplicate, incomplete or malformed Fiendish Legacy choices", () => {
  for (const markers of [[abyssal, infernal], [infernal, infernal], [abyssal.replace("int", "str")],
    [abyssal.replace("Small", "Large")], [abyssal.replace(" | Small", "")], [abyssal.replace("Abyssal", "Forest")]]) {
    assert.throws(() => approve({ features: [trait, ...markers] }));
  }
});

test("revised markers cannot follow a species change or override fixed 2014 traits", () => {
  assert.throws(() => approve({ species: "Orc" }));
  assert.throws(() => approve({ ruleset: "5e-2014" }));
  const leave = { species: "Orc", features: ["Rage"] };
  assert.deepEqual(approve(leave), leave);
  const old: Partial<Character> = { ruleset: "5e-2014", features: ["Infernal Legacy (Tiefling)"] };
  const legacy = { features: ["Infernal Legacy (Tiefling)", "Rage"] };
  assert.deepEqual(approve(legacy, old), legacy);
  assert.throws(() => approve({ features: [infernal] }, old));
  const revised: Partial<Character> = { ruleset: "5e-2024", features: [trait, infernal, "Rage"] };
  assert.deepEqual(approve(revised, old), revised);
  const classic: Partial<Character> = { ...legacy, ruleset: "5e-2014" };
  assert.deepEqual(approve(classic), classic);
});
