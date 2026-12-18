import { test } from "node:test";
import assert from "node:assert/strict";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character, PendingEdit } from "../src/lib/types";
import { rules2024 } from "../src/rules/2024";
import { rules2014 } from "../src/rules/2014";

const trait = "Gnomish Lineage (Gnome)";
const forest = "Gnomish Lineage: Forest Gnome | int (Gnome)";
const rock = "Gnomish Lineage: Rock Gnome | cha (Gnome)";

function approve(changes: PendingEdit["changes"], before: Partial<Character> = {}) {
  const request = { changes, at: 1, by: "player", byName: "Player" };
  const sheet: Character = {
    ownerId: "player", name: "Test", className: "Barbarian", level: 1, species: "Gnome",
    ruleset: "5e-2024", background: "Soldier", features: [trait, forest],
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
    maxHp: 14, currentHp: 14, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    savingThrows: ["str", "con"], spells: [], equipment: [], notes: "",
    ...before, pendingEdit: request,
  };
  return pendingEditFields(sheet, request, "player", sheet.ruleset === "5e-2014" ? rules2014 : rules2024);
}

test("only previously unchosen revised Gnomes may defer their lineage", () => {
  const other = { features: [trait, "Rage"] };
  assert.deepEqual(approve(other, { features: [trait] }), other);
  assert.throws(() => approve(other));
  assert.throws(() => approve({ ...other, species: "Gnome" }, { species: "Orc", features: [] }));
  assert.throws(() => approve(other, { features: [forest, rock] }));
});

test("approval changes a lineage or its ability without rewriting class spells or spent uses", () => {
  for (const mark of [rock, forest.replace("int", "wis")]) {
    const pick = { features: [trait, mark] };
    assert.deepEqual(approve(pick, { usesUsed: { "Gnomish Lineage": 1 } }), pick);
    assert.deepEqual(approve(pick, { features: [trait] }), pick);
  }
  for (const features of [[forest, rock], [forest, forest], [rock.replace("cha", "str")], [forest.replace("Forest", "Hill")]]) {
    assert.throws(() => approve({ features }));
  }
});

test("a revised Gnome marker never follows a species or edition change", () => {
  assert.throws(() => approve({ species: "Orc" }));
  assert.throws(() => approve({ ruleset: "5e-2014" }));
  const leave = { species: "Orc", features: [] };
  assert.deepEqual(approve(leave), leave);
  const old: Partial<Character> = { species: "Rock Gnome", ruleset: "5e-2014", features: [] };
  const tinker = { features: ["Tinker (Rock Gnome)"] };
  assert.deepEqual(approve(tinker, old), tinker);
  assert.throws(() => approve({ features: [rock] }, old));
});
