import { test } from "node:test";
import assert from "node:assert/strict";
import { getSpell } from "../src/data/spellDetails";

test("revised support spells don't gain spurious attack and damage rolls", () => {
  for (const [name, save] of [
    ["Bane", "Charisma"], ["Bless", undefined], ["Guidance", undefined],
    ["Resistance", undefined], ["Protection from Evil and Good", undefined], ["Sanctuary", "Wisdom"],
  ] as const) {
    const spell = getSpell(name)!;
    assert.equal(spell.attack, undefined, name);
    assert.equal(spell.damage, undefined, name);
    assert.equal(spell.save, save, name);
  }
  assert.equal(getSpell("Bless")?.concentration, true);
  assert.equal(getSpell("Fire Bolt")?.attack, "ranged");
  assert.equal(getSpell("Sacred Flame")?.save, "Dexterity");
});
