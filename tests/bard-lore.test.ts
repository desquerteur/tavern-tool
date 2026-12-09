import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { rules2014 } from "../src/rules/2014";
import { rules2024 } from "../src/rules/2024";
import { hasLoreSpells, LORE_COLLEGE, loreFeature, loreSpellOptions, validDiscoveryReplacement, validLoreSpells } from "../src/rules/bardLore";

test("the level 6 feature belongs only to a Bard of the College of Lore", () => {
  for (const rules of [rules2014, rules2024]) {
    assert.equal(rules.subclassOf("Bard"), LORE_COLLEGE);
    assert(!hasLoreSpells("Bard", 5, LORE_COLLEGE));
    assert(!hasLoreSpells("Wizard", 6, LORE_COLLEGE));
    assert(!hasLoreSpells("Bard", 6, "College of Eloquence"));
    assert(hasLoreSpells("Bard", 6, LORE_COLLEGE));
  }
  assert.equal(loreFeature(rules2014), "Additional Magical Secrets");
  assert.equal(loreFeature(rules2024), "Magical Discoveries");
});

test("2014 any class lists versus 2024 Cleric, Druid and Wizard; cap by Bard slots", () => {
  const legacy = loreSpellOptions(rules2014, 6);
  const revised = loreSpellOptions(rules2024, 6);
  assert(validLoreSpells(["Eldritch Blast", "Find Steed"], legacy)); // Warlock cantrip and Paladin leveled spell
  assert(!validLoreSpells(["Eldritch Blast", "Find Steed"], revised));
  assert(validLoreSpells(["Guidance", "Fireball"], revised));
  assert(validLoreSpells(["Shillelagh", "Revivify"], revised));
  assert(!validLoreSpells(["Guidance", "Polymorph"], revised));
  assert(validLoreSpells(["Guidance", "Polymorph"], loreSpellOptions(rules2024, 7)));
  assert(!validLoreSpells(["Guidance", "Fireball"], loreSpellOptions(rules2024, 6, ["Guidance"])));
  for (const bad of [null, [], ["Fireball"], ["Fireball", 0], ["Fireball", "Fireball"], ["Guidance", "Unofficial"]]) {
    assert(!validLoreSpells(bad, revised));
  }
});

test("a revised replacement retains at least one original spell", () => {
  const old = ["Guidance", "Fireball"];
  assert(validDiscoveryReplacement(old, old));
  assert(validDiscoveryReplacement(old, ["Polymorph", "Fireball"]));
  assert(!validDiscoveryReplacement(old, ["Polymorph", "Magic Missile"]));
  assert(!validDiscoveryReplacement(old, ["Fireball"]));
});

test("the generated Firestore catalog matches the bundled data", () => {
  execFileSync(process.execPath, ["scripts/gen-lore-rules.mjs", "--check"]);
});
