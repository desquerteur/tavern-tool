import test from "node:test";
import assert from "node:assert/strict";
import type { Character, SecondaryClass } from "../src/lib/types.ts";
import { checkedDivinePreparation, divinePreparation } from "../src/rules/divinePreparation.ts";
import { loadRules } from "../src/rules/index.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");
function sheet(name: "Paladin" | "Ranger", level: number, track: Partial<SecondaryClass>, rules = revised): Character {
  return { className: "Wizard", level: level + 8, ruleset: rules.id, abilities: { cha: 14, wis: 18 },
    spells: ["Light", "Shield"], preparedSpells: ["Shield"], progression: { order: ["Wizard", name], last: "Wizard",
      levels: { Wizard: 8, [name]: level }, secondary: { [name]: { features: [], spells: [], ...track } } } } as Character;
}

test("legacy Ranger learns spells; legacy Paladin starts preparing at level two", () => {
  for (const [name, level] of [["Ranger", 1], ["Ranger", 5], ["Paladin", 1]] as const) {
    const c = sheet(name, level, {}, old);
    assert.throws(() => divinePreparation(old, c, name));
  }
  const c = sheet("Paladin", 2, { spells: ["Bless", "Command", "Cure Wounds"] }, old);
  const state = divinePreparation(old, c, "Paladin");
  assert.equal(state.singleSwap, false);
  assert.equal(state.limit, 3);
  assert.ok(state.book.every(s => s.grade === 1));
  const picks = ["Heroism", "Detect Magic", "Divine Favor"];
  assert.deepEqual(checkedDivinePreparation(old, c, c, "Paladin", picks), picks);
  c.items = [{ id: "c", name: "Crown", qty: 1, category: "magic", equipped: true,
    effects: [{ kind: "ability", ability: "cha", mode: "bonus", value: 4, max: 20 }] }];
  assert.equal(divinePreparation(old, c, "Paladin").limit, 5);
});

test("legacy Paladin rounds down half its level for capacity and retains stored oath spells for free", () => {
  const c = sheet("Paladin", 5, { subclass: "Oath of Devotion", spells: ["Sanctuary", "Bless", "Zone of Truth"] }, old);
  const state = divinePreparation(old, c, "Paladin");
  assert.equal(state.limit, 4);
  assert.deepEqual(state.prepared, ["Bless"]);
  assert.ok(!state.book.some(s => s.name === "Lesser Restoration"));
  const picks = ["Find Steed", "Aid", "Command", "Cure Wounds"];
  assert.deepEqual(checkedDivinePreparation(old, c, c, "Paladin", picks), ["Sanctuary", "Zone of Truth", ...picks]);
});

for (const name of ["Paladin", "Ranger"] as const) {
  const initial = name === "Paladin" ? ["Bless", "Command"] : ["Alarm", "Goodberry"];
  const picks = [initial[0], "Cure Wounds"];
  test(name + " in 2024 exchanges exactly one ordinary spell within its own grades", () => {
    const c = sheet(name, 1, { spells: initial });
    const before = structuredClone(c);
    const state = divinePreparation(revised, c, name);
    assert.equal(state.singleSwap, true);
    assert.equal(state.limit, 2);
    assert.ok(state.book.every(s => s.grade === 1));
    assert.deepEqual(checkedDivinePreparation(revised, c, c, name, picks), picks);
    assert.deepEqual(c, before);
    for (const invalid of [initial, [...initial].reverse(), ["Detect Magic", "Cure Wounds"], [initial[0]],
      [...initial, "Detect Magic"], ...[initial[0], "Shield", "Aid", "Guidance", "Unknown"].map(s => [initial[0], s])]) {
      assert.throws(() => checkedDivinePreparation(revised, c, c, name, invalid));
    }
    const changed = sheet(name, 1, { spells: [initial[0], "Detect Magic"] });
    assert.throws(() => checkedDivinePreparation(revised, changed, c, name, picks));
  });

  test(name + " rejects malformed or incomplete starting lists before a single swap", () => {
    for (const track of [{ spells: initial.slice(0, 1) }, { spells: [...initial, "Detect Magic"] },
      { spells: [...initial, initial[0]] }, { spells: [...initial, "Unknown"] }, { spells: initial, preparedSpells: [] }]) {
      const c = sheet(name, 1, track);
      assert.ok(divinePreparation(revised, c, name).unsupported.length);
      assert.throws(() => checkedDivinePreparation(revised, c, c, name, picks));
    }
  });
}

test("revised Ranger cannot exchange or double-count Hunter's Mark", () => {
  const c = sheet("Ranger", 1, { spells: ["Alarm", "Hunter's Mark", "Goodberry"] });
  const state = divinePreparation(revised, c, "Ranger");
  assert.deepEqual(state.prepared, ["Alarm", "Goodberry"]);
  assert.ok(!state.book.some(s => s.name === "Hunter's Mark"));
  assert.deepEqual(checkedDivinePreparation(revised, c, c, "Ranger", ["Alarm", "Fog Cloud"]),
    ["Hunter's Mark", "Alarm", "Fog Cloud"]);
});

test("revised Paladin excludes class and oath grants only from their unlock levels", () => {
  const smite = "Divine Smite";
  assert.ok(divinePreparation(revised, sheet("Paladin", 1, {}), "Paladin").book.some(s => s.name === smite));
  assert.ok(!divinePreparation(revised, sheet("Paladin", 2, {}), "Paladin").book.some(s => s.name === smite));
  const ordinary = ["Bless", "Command", "Detect Magic", "Heroism", "Divine Favor", "Cure Wounds"];
  const c = sheet("Paladin", 5, { subclass: "Oath of Devotion", spells: [smite, ...ordinary, "Aid"] });
  const state = divinePreparation(revised, c, "Paladin");
  assert.deepEqual(state.prepared, ordinary);
  assert.ok(!state.book.some(s => [smite, "Find Steed", "Shield of Faith", "Aid", "Zone of Truth"].includes(s.name)));
  const picks = ["Lesser Restoration", ...ordinary.slice(1)];
  assert.deepEqual(checkedDivinePreparation(revised, c, c, "Paladin", picks), [smite, "Aid", ...picks]);
});

test("pre-grant secondary sheets can fill freed places without replacing other spells", () => {
  for (const [name, level, spells, extra] of [
    ["Ranger", 1, ["Hunter's Mark", "Alarm"], ["Fog Cloud"]],
    ["Paladin", 5, ["Divine Smite", "Find Steed", "Command", "Bless", "Heroism", "Detect Magic"], ["Cure Wounds", "Divine Favor"]],
  ] as const) {
    const c = sheet(name, level, { spells: [...spells] });
    const state = divinePreparation(revised, c, name);
    assert.ok(state.fillOnly);
    const picks = [...state.prepared, ...extra];
    assert.deepEqual(checkedDivinePreparation(revised, c, c, name, picks), [...spells, ...extra]);
    assert.throws(() => checkedDivinePreparation(revised, c, c, name, ["Detect Poison and Disease", ...picks.slice(1)]));
  }
});
