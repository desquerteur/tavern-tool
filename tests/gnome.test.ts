import { SPECIES } from "../src/data/srd.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { gnomeSaveAdvantage, gnomeChoice, gnomeFeature, gnomeGrants, gnomeSpells, isGnomeMarker } from "../src/rules/gnome.ts";
import { limitedUses, longRestUses, shortRestUses } from "../src/rules/classResources.ts";
import { multiclassResources } from "../src/rules/multiclassRecovery.ts";

const marker = "Gnomish Lineage: Forest Gnome | int (Gnome)";
const key = "Gnomish Lineage";
const base = { species: "Gnome", className: "Rogue", level: 5, features: [key, marker],
  abilities: { str: 10, dex: 16, con: 12, int: 14, wis: 14, cha: 10 },
  usesUsed: { [key]: 2, custom: 1 } };

test("only one canonical revised Gnome choice grants spells", () => {
  assert.equal(isGnomeMarker(key), false);
  assert.equal(isGnomeMarker(" gnomish lineage : broken"), true);
  for (const ability of ["int", "wis", "cha"] as const) {
    for (const lineage of ["Forest Gnome", "Rock Gnome"] as const) {
      const c = { ...base, features: [gnomeFeature({ lineage, ability })] };
      assert.deepEqual(gnomeChoice(c), { lineage, ability });
      assert.deepEqual(gnomeSpells(c), lineage === "Rock Gnome" ? ["Mending", "Prestidigitation"] : ["Minor Illusion", "Speak with Animals"]);
      if (lineage === "Rock Gnome") {
        assert.deepEqual(gnomeGrants(c), []);
        assert.deepEqual(longRestUses(c), base.usesUsed);
      }
    }
  }
  for (const c of [{ ...base, species: "Rock Gnome" }, { ...base, ruleset: "5e-2014" }, { ...base, ruleset: "other" },
    ...[[], [key], [marker, marker], [marker, "Gnomish lineage : broken"], [marker + " "], [marker.replace("int","dex")],
      [marker.replace("Forest","Hill")]].map(features => ({ ...base, features }))]) {
    assert.equal(gnomeChoice(c), undefined);
    assert.deepEqual(gnomeGrants(c), []);
    assert.deepEqual(gnomeSpells(c), []);
    assert.deepEqual(longRestUses(c), base.usesUsed);
  }
});

test("Speak with Animals has PB free uses at total level and refreshes only on Long Rest", () => {
  for (const [level, max] of [[1,2], [4,2], [5,3], [9,4], [13,5], [17,6], [20,6]]) {
    const c = { ...base, level };
    assert.deepEqual(gnomeGrants(c), [{ spell: "Speak with Animals", key, name: key, max, used: 2, remaining: max - 2 }]);
    assert.deepEqual(limitedUses(c).filter(u => u.key === key).map(u => [u.key, u.max, u.reset]), [[key, max, "long"]]);
    assert.deepEqual(shortRestUses(c), {});
    assert.deepEqual(longRestUses(c), { custom: 1 });
  }
  const mixed = multiclassResources(base, [{ className:"Rogue", level:3 }, { className:"Fighter", level:2 }]);
  assert.deepEqual(mixed.uses.filter(u => u.key === key).map(u => u.max), [3]);
  assert.deepEqual(mixed.longRest, { custom: 1 });
  for (const used of [-1, 0.5, 4, "1", null]) assert.deepEqual(gnomeGrants({ ...base, usesUsed: { [key]: used } }), []);
  for (const level of [0, 5.5, 21]) assert.deepEqual(gnomeGrants({ ...base, level }), []);
});

test("Cunning applies only to mental saves; Rock Gnome in 2014 must explicitly be saving against magic", () => {
  for (const ability of ["int", "wis", "cha"]) {
    assert.equal(gnomeSaveAdvantage({ ...base, features: [] }, ability), true);
    assert.equal(gnomeSaveAdvantage({ ...base, species: "Human" }, ability, true), false);
    const old = { ...base, species: "Rock Gnome", ruleset: "5e-2014" };
    assert.equal(gnomeSaveAdvantage(old, ability), false);
    assert.equal(gnomeSaveAdvantage(old, ability, true), true);
    assert.equal(gnomeSaveAdvantage({ ...old, species: "Gnome" }, ability, true), false);
  }
  for (const ability of ["str", "dex", "con", "death"]) assert.equal(gnomeSaveAdvantage(base, ability, true), false);
});

test("the revised Gnome has Darkvision regardless of lineage", () => {
  assert.deepEqual(SPECIES.find(row => row.name === "Gnome")?.traits, ["Darkvision", "Gnomish Cunning", "Gnomish Lineage"]);
});
