import test from "node:test";
import assert from "node:assert/strict";
import { loadRules } from "../src/rules/index.ts";
import { checkedPreparation, wizardPreparation } from "../src/rules/wizardPreparation.ts";
import type { Character, SecondaryClass } from "../src/lib/types.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");
const spells = ["Light", "Shield", "Sleep", "Alarm", "Mage Armor", "Find Familiar", "Detect Magic"];
function sheet(level = 1, track: Partial<SecondaryClass> = {}): Character {
  return { className: "Cleric", level: level + 8, ruleset: revised.id, abilities: { int: 14 },
    spells: ["Guidance", "Bless"], progression: { order: ["Cleric", "Wizard"], last: "Cleric",
      levels: { Cleric: 8, Wizard: level }, secondary: { Wizard: { features: [], spells, ...track } } } } as Character;
}

test("preparation uses Wizard level and edition, including effective INT in 2014 only", () => {
  const c = { ...sheet(), ruleset: old.id };
  assert.equal(wizardPreparation(old, c).limit, 3);
  c.items = [{ id: "c", name: "Amulet", qty: 1, category: "magic", equipped: true,
    effects: [{ kind: "ability", ability: "int", mode: "bonus", value: 4, max: 20 }] }];
  assert.equal(wizardPreparation(old, c).limit, 5);
  assert.equal(wizardPreparation(revised, { ...c, ruleset: revised.id }).limit, 4);
  assert.equal(wizardPreparation(old, { ...c, items: [], abilities: { ...c.abilities, int: 6 } }).limit, 1);
});

test("leveled Wizard entries only, never higher combined grades or unverified spell names", () => {
  const c = sheet(1, { spells: [...spells, "Bless", "Fireball", "Unknown"], preparedSpells: spells.slice(1) });
  const result = wizardPreparation(revised, c);
  assert.equal(result.book.length, 6);
  assert.equal(result.prepared.length, 6);
  assert.deepEqual(wizardPreparation(revised, sheet(1, { preparedSpells: [] })).prepared, []);
  for (const picks of [[], ["Light"], ["Bless"], ["Fireball"], ["Unknown"], ["Shield", "Shield"], spells.slice(1)]) {
    assert.throws(() => checkedPreparation(revised, c, c, picks));
  }
  assert.deepEqual(checkedPreparation(revised, c, c, ["Shield"]), ["Shield"]);
});

test("Savant choices extend the book but cost preparation capacity", () => {
  const c = sheet(3, { subclass: "Evoker", savantSpells: { first: "Magic Missile", second: "Thunderwave" } });
  const state = wizardPreparation(revised, c);
  assert.equal(state.book.filter(s => s.savant).length, 2);
  assert.equal(state.prepared.includes("Thunderwave"), false);
  assert.deepEqual(checkedPreparation(revised, c, c, ["Thunderwave"]), ["Thunderwave"]);
  assert.throws(() => checkedPreparation(revised, c, c, [...state.prepared, "Thunderwave"]));
});

test("stale book, preparation, campaign or changed class cannot overwrite the latest sheet", () => {
  const c = sheet(1, { preparedSpells: ["Shield"] });
  for (const current of [sheet(1, { preparedSpells: ["Alarm"] }), sheet(1, { spells: spells.slice(1), preparedSpells: ["Shield"] }),
    { ...c, campaignId: "other" }, { ...c, className: "Wizard" }, sheet(2)]) {
    assert.throws(() => checkedPreparation(revised, current, c, ["Sleep"]));
  }
  assert.deepEqual(checkedPreparation(revised, { ...c, currentHp: 3 }, c, ["Sleep"]), ["Sleep"]);
  const imported = sheet(1, { preparedSpells: ["Unknown"] });
  assert.throws(() => checkedPreparation(revised, imported, imported, ["Sleep"]));
});


test("implicit legacy preparations retain unknown and off-list spells rather than silently dropping them", () => {
  const c = sheet(1, { spells: ["Light", "Shield", "Alarm", "Unknown", "Bless", "Fireball"] });
  const result = wizardPreparation(revised, c);
  assert.deepEqual(result.prepared, ["Shield", "Alarm", "Unknown", "Bless", "Fireball"]);
  assert.deepEqual(result.unsupported, ["Unknown", "Bless", "Fireball"]);
  assert.throws(() => checkedPreparation(revised, c, c, ["Shield"]));
});
