import { test } from "node:test";
import assert from "node:assert/strict";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character, PendingEdit } from "../src/lib/types";
import { rules2024 } from "../src/rules/2024";
import { rules2014 } from "../src/rules/2014";

const trait = "Elven Lineage (Elf)";
const wood = "Elven Lineage: Wood Elf | wis | Survival | Druidcraft (Elf)";
const drow = "Elven Lineage: Drow | int | Insight | Dancing Lights (Elf)";
const high = "Elven Lineage: High Elf | cha | Insight | Prestidigitation (Elf)";
const swapped = high.replace("Prestidigitation", "Fire Bolt");
const classic = "Elven Lineage: High Elf | int | Perception | Fire Bolt (High Elf)";

function approve(changes: PendingEdit["changes"], before: Partial<Character> = {}) {
  const request = { changes, at: 1, by: "player", byName: "Player" };
  const sheet: Character = {
    ownerId: "player", name: "Test", className: "Barbarian", level: 1, species: "Elf",
    ruleset: "5e-2024", background: "Soldier", features: [trait, wood],
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
    maxHp: 14, currentHp: 14, tempHp: 0, ac: 14, speed: 35, skillProficiencies: ["Survival"],
    savingThrows: ["str", "con"], spells: [], equipment: [], notes: "",
    ...before, pendingEdit: request,
  };
  return pendingEditFields(sheet, request, "player", sheet.ruleset === "5e-2014" ? rules2014 : rules2024);
}

test("Elf traits include the SRD senses and lineage without a fixed 2024 skill", () => {
  const elf = rules2024.getSpecies("Elf")!;
  for (const name of ["Darkvision", "Elven Lineage", "Keen Senses", "Trance", "Fey Ancestry"]) assert.ok(elf.traits.includes(name));
  assert.equal(elf.skills, undefined);
});

test("only previously unchosen Elves may defer; review rejects missing, malformed and cross-edition choices", () => {
  const unrelated = { features: ["Trance (Elf)", "Rage"] };
  assert.deepEqual(approve(unrelated, { features: ["Trance (Elf)"] }), unrelated);
  assert.throws(() => approve({ species: "Elf", ...unrelated }, { species: "Orc", features: [] }));
  for (const features of [[trait], [wood, wood], [wood, drow], [wood.replace("wis", "str")], [classic]]) {
    assert.throws(() => approve({ features }));
  }
  assert.throws(() => approve({ species: "Orc" }));
  assert.throws(() => approve({ ruleset: "5e-2014" }));
  assert.deepEqual(approve({ species: "Orc", features: [] }), { species: "Orc", features: [], speed: 30 });
});

test("review derives Wood Elf speed and validates Keen Senses against the live proficiencies and background", () => {
  const pick = { features: [trait, drow], skillProficiencies: ["Insight"] };
  assert.deepEqual(approve(pick), { ...pick, speed: 30 });
  const restore = { features: [trait, wood], skillProficiencies: ["Survival"] };
  assert.deepEqual(approve(restore, { ...pick, speed: 30 }), { ...restore, speed: 35 });
  assert.throws(() => approve({ features: [drow] }));
  assert.throws(() => approve({ skillProficiencies: [] }));
  assert.throws(() => approve({ skillProficiencies: ["Survival", "Survival"] }));
  assert.throws(() => approve({ ...pick, background: "Acolyte" }));
});

test("only a Long Rest can change the revised High Elf cantrip; a rebuild preserves a replacement", () => {
  const before = { features: [swapped], speed: 30, skillProficiencies: ["Insight"] };
  const rebuild = { features: [trait, swapped, "Rage"] };
  assert.deepEqual(approve(rebuild, before), rebuild);
  assert.throws(() => approve({ features: [high] }, before));
  assert.throws(() => approve({ features: [swapped] }, { ...before, features: [high] }));
  assert.throws(() => approve({ features: [swapped], skillProficiencies: ["Insight"] }));
});

test("2014 High Elf learns a Wizard cantrip independently of class spells", () => {
  const legacy: Partial<Character> = { ruleset: "5e-2014", species: "High Elf", speed: 30, features: [], skillProficiencies: ["Perception"] };
  assert.deepEqual(approve({ features: [classic] }, legacy), { features: [classic] });
  assert.throws(() => approve({ features: [classic.replace("Fire Bolt", "Druidcraft")] }, legacy));
  assert.throws(() => approve({ features: [drow] }, legacy));
  assert.throws(() => approve({ species: "High Elf" }, { ...legacy, species: "Human" }));
});

test("a pending switch to a private species carries Speed only alongside that species change", () => {
  const change = { species: "Private species", features: [], speed: 40 };
  assert.deepEqual(approve(change), change);
  assert.throws(() => approve({ speed: 40 }));
  assert.throws(() => approve({ ...change, speed: -1 }));
  assert.throws(() => approve({ ...change, species: "Orc" }));
});
