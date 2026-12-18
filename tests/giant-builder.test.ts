import { test } from "node:test";
import assert from "node:assert/strict";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character, PendingEdit } from "../src/lib/types";
import { rules2024 } from "../src/rules/2024";

const traits = ["Giant Ancestry (Goliath)", "Powerful Build (Goliath)"];
const cloud = "Giant Ancestry: Cloud (Goliath)";
const storm = "Giant Ancestry: Storm (Goliath)";

function approve(changes: PendingEdit["changes"], before: Partial<Character> = {}) {
  const request = { changes, at: 1, by: "player", byName: "Player" };
  const sheet: Character = {
    ownerId: "player", name: "Test", className: "Barbarian", level: 1, species: "Goliath",
    ruleset: "5e-2024", background: "Soldier", features: [...traits, cloud],
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
    maxHp: 14, currentHp: 14, tempHp: 0, ac: 14, speed: 35, skillProficiencies: [],
    savingThrows: ["str", "con"], spells: [], equipment: [], notes: "",
    ...before, pendingEdit: request,
  };
  return pendingEditFields(sheet, request, "player", rules2024);
}

test("a new Goliath needs one choice, but older unchosen sheets can defer", () => {
  const elf = { species: "Elf", features: [] };
  assert.throws(() => approve({ species: "Goliath", features: traits }, elf), /ungültige Felder/);
  const chosen = { species: "Goliath", features: [...traits, storm] };
  assert.deepEqual(approve(chosen, elf), chosen);
  const unrelated = { features: [...traits, "Rage"] };
  assert.deepEqual(approve(unrelated, { features: traits }), unrelated);
  assert.deepEqual(approve({ features: chosen.features }, { features: traits }), { features: chosen.features });
});

test("approval rejects erased, ambiguous or invalid Giant Ancestry choices", () => {
  for (const choices of [[], [cloud, cloud], [cloud, storm], ["Giant Ancestry: Unknown (Goliath)"],
    [cloud, "Giant Ancestry: Fire"]]) {
    assert.throws(() => approve({ features: [...traits, ...choices] }), /ungültige Felder/);
  }
  const replacement = { features: [...traits, storm] };
  assert.deepEqual(approve(replacement), replacement);
});

test("a Goliath choice cannot travel to another species or the classic edition", () => {
  assert.throws(() => approve({ species: "Elf" }), /ungültige Felder/);
  assert.throws(() => approve({ ruleset: "5e-2014" }), /ungültige Felder/);
  const orc = { species: "Orc", features: [] };
  assert.deepEqual(approve(orc), orc);
});

test("unknown editions cannot activate a Giant Ancestry choice through approval", () => {
  assert.throws(() => approve({ ruleset: "other" } as unknown as Partial<Character>), /ungültige Felder/);
});
