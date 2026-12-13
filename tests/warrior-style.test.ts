import test from "node:test";
import assert from "node:assert/strict";
import type { Character } from "../src/lib/types.ts";
import { checkWarriorStyle, warriorCantrips, warriorStyle, withWarriorStyle } from "../src/rules/warriorStyle.ts";
import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import { rules2024 } from "../src/rules/2024";

const revised = "5e-2024";
const cls = "Paladin";
const style = "Blessed Warrior";
const pair = ["Guidance", "Sacred Flame"];
const tags = (picks: string[]) => ["Blessed Warrior (Fighting Style)", ...picks.map(s => s + " (Blessed Warrior)")];
const sheet = (level: number, features: string[] = []) => ({ className: cls, level, ruleset: revised, features, spells: [] }) as Character;
const previous = sheet(2, tags(pair));

test("class level two, not character level or legacy, unlocks the alternatives", () => {
  for (const [id, name, level] of [["5e-2014", cls, 3], [revised, "Cleric", 2], [revised, cls, 1]] as const) {
    assert.equal(warriorStyle(id, name, level, undefined, [], {}, false), undefined);
    assert.deepEqual(warriorCantrips(id, { ...previous, className: name, level }), []);
  }
  assert(warriorStyle(revised, cls, 2, sheet(1), [], {}, true)?.problem);
  assert(warriorStyle(revised, "Ranger", 5, undefined, [], {}, false)?.problem);
  assert.throws(() => checkWarriorStyle(revised, sheet(1), sheet(2), "advance"));
  checkWarriorStyle(revised, sheet(1), previous, "advance");
});

test("only two distinct class-list cantrips are recognized; tagged extras never grant spells", () => {
  assert.deepEqual(warriorCantrips(revised, previous), pair);
  for (const picks of [[], ["Guidance"], ["Guidance", "Guidance"], [...pair, "Light"], ["Bless", "Light"], ["Starry Wisp", "Light"]]) {
    const bad = sheet(2, tags(picks));
    assert(warriorStyle(revised, cls, 2, undefined, [], { style, picks }, false)?.problem);
    assert.deepEqual(warriorCantrips(revised, bad), []);
    assert.throws(() => checkWarriorStyle(revised, sheet(1), bad, "advance"));
  }
  assert.deepEqual(warriorCantrips(revised, sheet(2, [...tags(pair), "Guidance (Druidic Warrior)"])), []);
  assert.deepEqual(warriorCantrips(revised, sheet(2, tags(pair).slice(1))), []);
});

test("the same class can swap once per advance and preserve unrelated features", () => {
  const picks = ["Light", "Sacred Flame"];
  const model = warriorStyle(revised, cls, 3, previous, previous.features, { picks }, true)!;
  assert.equal(model.problem, undefined);
  assert.equal(model.summary, "Blessed Warrior: Guidance → Light");
  const after = sheet(3, withWarriorStyle(["Alert (Feat)", ...previous.features], model));
  assert.deepEqual(after.features, ["Alert (Feat)", ...tags(picks)]);
  checkWarriorStyle(revised, previous, after, "advance");
  assert.throws(() => checkWarriorStyle(revised, previous, after, "review"));
  assert.throws(() => checkWarriorStyle(revised, previous, after, "subclass"));
  assert.throws(() => checkWarriorStyle(revised, previous, sheet(3, tags(["Mending", "Light"])), "advance"));
  assert.throws(() => checkWarriorStyle(revised, previous, sheet(3, ["Defense (Fighting Style)"]), "advance"));
});

test("another class level does not unlock a swap; duplicate styles across classes stay unavailable", () => {
  const mixed = { ...previous, level: 3, progression: { levels: { Paladin: 2, Fighter: 1 }, last: "Fighter",
    order: ["Paladin", "Fighter"], secondary: { Fighter: { features: ["Defense (Fighting Style)"], spells: [] } } } };
  checkWarriorStyle(revised, previous, mixed, "advance");
  assert.throws(() => checkWarriorStyle(revised, previous, { ...mixed, features: tags(["Light", "Guidance"]) }, "advance"));
  assert(warriorStyle(revised, cls, 2, sheet(1), mixed.progression.secondary.Fighter.features, { style: "Defense" }, true)?.problem);
  assert(warriorStyle(revised, cls, 2, sheet(1), ["Defense (Feat)"], { style: "Defense" }, true)?.problem);
});

test("unchanged styles still reject new conflicts, but historical duplicates survive unrelated changes", () => {
  const prior = sheet(3, ["Defense (Fighting Style)"]);
  const duplicate = sheet(4, [...prior.features, "Defense (Feat)"]);
  for (const action of ["advance", "review"] as const) {
    assert.throws(() => checkWarriorStyle(revised, prior, duplicate, action));
    checkWarriorStyle(revised, duplicate, { ...duplicate, level: 5 }, action);
  }
  const other = { ...prior, level: 4, progression: { levels: { Paladin: 3, Fighter: 1 }, last: "Fighter",
    order: ["Paladin", "Fighter"], secondary: { Fighter: { features: ["Defense (Fighting Style)"], spells: [] } } } };
  assert.throws(() => checkWarriorStyle(revised, prior, other, "advance"));
});

test("older sheets may defer missing choices or complete the pair without a level-up", () => {
  for (const old of [sheet(2), sheet(2, tags([]))]) {
    const model = warriorStyle(revised, cls, 2, old, old.features, {}, false)!;
    assert(model.optional && !model.problem && !model.changed);
    checkWarriorStyle(revised, old, { ...old, level: 3 }, "advance");
    checkWarriorStyle(revised, old, previous, "review");
    assert.throws(() => checkWarriorStyle(revised, old, sheet(2, tags(["Guidance"])), "review"));
  }
});

test("pending approvals validate the tag pair and cannot bypass single-class exchange timing", () => {
  const approve = (before: Character, features: string[]) => {
    const pendingEdit = { by: "hero", at: 1, changes: { features } };
    return pendingEditFields({ ...before, pendingEdit }, pendingEdit, "hero", rules2024);
  };
  assert.deepEqual(approve(sheet(2, tags([])), previous.features).features, previous.features);
  assert.throws(() => approve(previous, tags(["Guidance", "Light"])));
  assert.throws(() => approve(sheet(2), tags(["Starry Wisp", "Light"])));
});
