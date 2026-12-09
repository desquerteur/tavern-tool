import { test } from "node:test";
import assert from "node:assert/strict";
import { rules2014 } from "../src/rules/2014";
import { rules2024 } from "../src/rules/2024";
import { subclassSpellBenefits as benefits, subclassSpellChoices as choices } from "../src/rules/subclassSpells";

test("Life Domain and Devotion use their own level thresholds and class lists", () => {
  const life = benefits(rules2014, "Cleric", 1, "Life Domain");
  assert.deepEqual([...life.prepared], ["Bless", "Cure Wounds"]);
  assert(!choices(rules2014, "Cleric", life).some(s => s.name === "Bless"));
  assert.equal(benefits(rules2024, "Cleric", 1, "Life Domain").prepared.size, 0);
  assert(benefits(rules2024, "Cleric", 3, "Life Domain").prepared.has("Aid"));
  assert(benefits(rules2014, "Paladin", 3, "Oath of Devotion").prepared.has("Sanctuary"));
  assert(benefits(rules2024, "Paladin", 3, "Oath of Devotion").prepared.has("Shield of Faith"));
  assert.equal(benefits(rules2014, "Cleric", 20, "Imported Domain").prepared.size, 0);
});

test("2014 Fiend selections are counted choices; 2024 Fiend grants are automatic", () => {
  const legacy = benefits(rules2014, "Warlock", 1, "The Fiend");
  assert.equal(legacy.prepared.size, 0);
  assert.deepEqual([...legacy.expanded], ["Burning Hands", "Command"]);
  assert(choices(rules2014, "Warlock", legacy).some(s => s.name === "Command"));
  const revised = benefits(rules2024, "Warlock", 3, "Fiend Patron");
  assert.equal(revised.expanded.size, 0);
  assert(revised.prepared.has("Command"));
  assert(!choices(rules2024, "Warlock", revised).some(s => s.name === "Command"));
});

test("2014 Land grants one chosen cantrip; revised Land needs its terrain choice", () => {
  assert.equal(benefits(rules2014, "Druid", 1, "Circle of the Land").bonusCantrips, 0);
  assert.equal(benefits(rules2014, "Druid", 2, "Circle of the Land").bonusCantrips, 1);
  assert.equal(benefits(rules2024, "Druid", 3, "Circle of the Land").bonusCantrips, 0);
});

test("every fixed subclass spell resolves in its own SRD catalog", () => {
  for (const rules of [rules2014, rules2024]) {
    for (const cls of ["Cleric", "Paladin", "Sorcerer", "Warlock"]) {
      const grants = benefits(rules, cls, 20, rules.subclassOf(cls));
      for (const spell of [...grants.prepared, ...grants.expanded]) {
        assert(rules.getSpell(spell), `${rules.srd}: ${spell}`);
      }
    }
  }
});
