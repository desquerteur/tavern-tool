import { test } from "node:test";
import assert from "node:assert/strict";
import { legacyUnarmedAttack, legacyWeaponAttack, parseLegacyWeapon } from "../src/rules/legacyAttacks";
import { parseWeapon } from "../src/pages/sheetData";

const fighter = { className: "Fighter", species: "Human", level: 1,
  abilities: { str: 14, dex: 16, con: 10, int: 10, wis: 10, cha: 10 } };
const attack = (item: string, c = fighter) => legacyWeaponAttack(c, item)!;

test("2014 attack ability, proficiency and damage modifiers are separate", () => {
  assert.equal(attack("Longsword +1").hit, 5);
  assert.equal(attack("Longsword +1").dmg, "1d8+3");
  assert.equal(attack("Longsword +1").vers, "1d10+3");
  assert.equal(attack("2 Handaxes").ability, "STR");
  assert.equal(attack("Javelin").ability, "STR");
  assert.equal(attack("Longbow").ability, "DEX");
  assert.equal(attack("Dagger").ability, "DEX");
  assert.equal(attack("Dart", { ...fighter, abilities: { ...fighter.abilities, str: 18 } }).ability, "STR");
  assert.equal(attack("Longsword", { ...fighter, className: "Wizard" }).hit, 2);
  assert.equal(attack("Longsword", { ...fighter, className: "Wizard", species: "High Elf" }).hit, 4);
  assert.equal(attack("Battleaxe", { ...fighter, className: "Wizard", species: "Hill Dwarf" }).hit, 4);
  assert.equal(attack("Scimitar", { ...fighter, className: "Druid" }).hit, 5);
  assert.equal(attack("Shortbow", { ...fighter, className: "Druid" }).hit, 3);
  assert.equal(attack("Longsword", { ...fighter, className: "Rogue" }).hit, 4);
});

test("2014 weapon profiles differ from 2024 without adding Weapon Mastery", () => {
  assert.equal(attack("Lance").dmg, "1d12+2");
  assert.equal(parseWeapon("Lance")?.weapon.dmg, "1d10");
  assert.equal(attack("Trident").dmg, "1d6+2");
  assert.equal(parseWeapon("Trident")?.weapon.dmg, "1d8");
  assert.equal(attack("War Pick").vers, undefined);
  assert.equal(attack("Net").dmg, undefined);
  assert.equal(parseLegacyWeapon("Pistol"), undefined);
  assert(parseWeapon("Pistol"));
});

test("2014 unarmed proficiency, zero damage and Monk die progression", () => {
  const monk = { ...fighter, className: "Monk", abilities: { ...fighter.abilities, str: 8 } };
  assert.deepEqual(legacyUnarmedAttack(monk), { ability: "STR", dmg: "0", hit: 1 });
  assert.deepEqual(legacyUnarmedAttack(monk, true), { ability: "DEX", dmg: "1d4+3", hit: 5 });
  for (const [level, dice] of [[5, "1d6"], [11, "1d8"], [17, "1d10"]] as const)
    assert.equal(legacyUnarmedAttack({ ...monk, level }, true).dmg, dice + "+3");
  assert.equal(legacyWeaponAttack(monk, "Quarterstaff", true)?.vers, "1d8+3");
  assert.equal(legacyWeaponAttack(monk, "Greatclub", true)?.dmg, "1d8-1");
});
