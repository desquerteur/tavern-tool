import { test } from "node:test";
import assert from "node:assert/strict";
import { rules2014 } from "../src/rules/2014";
import { rules2024 } from "../src/rules/2024";
import { landCantripChoices, landTerrains, LEGACY_LAND_CANTRIPS } from "../src/rules/druidLand";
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

test("every terrain grant resolves at the correct spell level and edition threshold", () => {
  const sub = "Circle of the Land";
  for (const [r, count] of [[rules2014, 7], [rules2024, 4]] as const) {
    const terrains = landTerrains(r.id, "Druid", 3, sub);
    assert.equal(terrains.length, count);
    assert.deepEqual(landTerrains(r.id, "Druid", 2, sub), []);
    for (const t of terrains) {
      assert.equal(benefits(r, "Druid", 2, sub, t).prepared.size, 0);
      assert.equal(benefits(r, "Druid", 20, "Imported Circle", t).prepared.size, 0);
      assert.equal(benefits(r, "Fighter", 20, sub, t).prepared.size, 0);
      for (const level of [3, 5, 7, 9]) {
        const g = benefits(r, "Druid", level, sub, t);
        assert.equal(g.prepared.size, r === rules2014 ? level - 1 : (level + 3) / 2);
        for (const n of g.prepared) {
          const spell = r.getSpell(n);
          assert(spell, `${r.srd} ${t}: ${n}`);
          assert(spell.level <= Math.ceil(level / 2));
          assert(!choices(r, "Druid", g).some(s => s.name === n));
        }
      }
    }
  }
  assert.deepEqual([...benefits(rules2014, "Druid", 3, sub, "Coast").prepared], ["Mirror Image", "Misty Step"]);
  assert.deepEqual([...benefits(rules2024, "Druid", 5, sub, "Arid").prepared], ["Blur", "Burning Hands", "Fire Bolt", "Fireball"]);
  assert.equal(benefits(rules2024, "Druid", 9, sub, "Forest").prepared.size, 0);
  assert.equal(benefits(rules2014, "Druid", 9, sub, "Arid").prepared.size, 0);
});

test("legacy bonus cantrip grants never duplicate the normal spell picker", () => {
  const normal = ["Guidance", "Mending", "Produce Flame"];
  assert.deepEqual(landCantripChoices(normal, 2), normal);
  assert.deepEqual(landCantripChoices(normal.slice(0, 2), 2), LEGACY_LAND_CANTRIPS);
  assert.deepEqual([...LEGACY_LAND_CANTRIPS].sort(),
    rules2014.spells.filter(s => s.level === 0 && s.classes.includes("Druid")).map(s => s.name).sort());
  const g = benefits(rules2014, "Druid", 2, "Circle of the Land", undefined, "Guidance");
  assert(g.prepared.has("Guidance"));
  assert(g.fixed.has("Guidance"));
  assert(!choices(rules2014, "Druid", g).some(s => s.name === "Guidance"));
});

test("an overlapping ordinary preparation can be removed without losing the active land grant", () => {
  const sub = "Circle of the Land";
  const polar = benefits(rules2024, "Druid", 6, sub, "Polar");
  assert(rules2024.getSpell("Fog Cloud")?.classes.includes("Druid"));
  assert(polar.temporary.has("Fog Cloud"));
  assert(!polar.fixed.has("Fog Cloud"));
  assert(choices(rules2024, "Druid", polar, ["Fog Cloud"]).some(s => s.name === "Fog Cloud"));
  assert(!choices(rules2024, "Druid", polar, []).some(s => s.name === "Fog Cloud"));
  assert(polar.prepared.has("Fog Cloud"));
  assert(!benefits(rules2024, "Druid", 6, sub, "Arid").prepared.has("Fog Cloud"));
});

test("revised half casters receive class grants independently of their subclass", () => {
  for (const [cls, level, spell] of [["Ranger", 1, "Hunter's Mark"], ["Paladin", 2, "Divine Smite"], ["Paladin", 5, "Find Steed"]] as const) {
    assert(!benefits(rules2014, cls, 20).prepared.has(spell));
    assert(!benefits(rules2024, cls, level - 1).prepared.has(spell));
    const grants = benefits(rules2024, cls, level);
    assert(grants.prepared.has(spell) && grants.fixed.has(spell));
    assert(!choices(rules2024, cls, grants).some(s => s.name === spell));
  }
});
