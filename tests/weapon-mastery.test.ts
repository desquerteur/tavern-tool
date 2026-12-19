// Unit tests: SRD 5.2.1 Weapon Mastery – counts per class and level, options, Long Rest swaps, the
// deterministic numbers on attacks, rebuild clearing, and the Firestore allowlist staying in sync.
// Run: node --import ./tests/ts-hooks.mjs --test tests/weapon-mastery.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  attackAbilityMod, chosenMasteries, MASTERY_TEXT, MASTERY_WEAPONS, masteryCount, masteryNumbers, masteryOptions, validMasteries, validMasterySwap,
} from "../src/rules/weaponMastery.ts";
import { itemAttacks, itemFromCatalog, type ItemCatalog } from "../src/rules/items.ts";
import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import type { Character } from "../src/lib/types.ts";

const CAT = JSON.parse(readFileSync(new URL("../src/data/items/srd-5e-2024.json", import.meta.url), "utf8")) as ItemCatalog;

test("mastery rules and hints follow language switches without translating the weapon mapping", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  const cleave = MASTERY_TEXT.Cleave;
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.match(cleave.srd, locale === "de" ? /1,5 Metern/ : /within 5 feet/);
    assert.match(cleave.hint, locale === "de" ? /einmal pro Zug/ : /once per turn/);
    assert.equal(masteryOptions("Fighter").find(w => w.id === "greataxe")?.mastery, "Cleave");
  }
});

test("counts per class table (SRD 5.2.1) and none in SRD 5.1", () => {
  const at = (cls: string) => Array.from({ length: 20 }, (_, i) => masteryCount("5e-2024", cls, i + 1));
  assert.deepEqual(at("Fighter"), [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6]);
  assert.deepEqual(at("Barbarian"), [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]);
  for (const cls of ["Paladin", "Ranger", "Rogue"]) assert.deepEqual(at(cls), Array(20).fill(2));
  for (const cls of ["Bard", "Cleric", "Druid", "Monk", "Sorcerer", "Warlock", "Wizard"]) assert.deepEqual(at(cls), Array(20).fill(0));
  assert.equal(masteryCount(undefined, "Fighter", 1), 3, "missing ruleset = 2024");
  for (const cls of ["Fighter", "Barbarian", "Rogue"]) assert.equal(masteryCount("5e-2014", cls, 10), 0);
});

test("the mastery table matches the SRD 5.2.1 weapon catalog", () => {
  const weapons = CAT.items.filter((i) => i.category === "weapon" && i.weapon?.mastery);
  assert.equal(MASTERY_WEAPONS.length, weapons.length);
  for (const w of weapons) {
    const m = MASTERY_WEAPONS.find((x) => x.id === w.id);
    assert.ok(m, w.id);
    assert.equal(m!.mastery, w.weapon!.mastery, w.id);
    assert.equal(m!.martial, w.weapon!.kind === "martial", w.id);
    assert.equal(m!.melee, !w.weapon!.ranged, w.id);
    assert.ok(MASTERY_TEXT[m!.mastery].srd.length > 50);
  }
  assert.ok(masteryOptions("Barbarian").every((w) => w.melee));
  assert.deepEqual(masteryOptions("Rogue").filter((w) => w.martial).map((w) => w.id).sort(), ["hand-crossbow", "rapier", "scimitar", "shortsword", "whip"]);
  assert.equal(masteryOptions("Wizard").length, 0);
});

test("Firestore allowlist and counts are generated from the same data", () => {
  execFileSync(process.execPath, ["scripts/gen-mastery-rules.mjs", "--check"]);
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  const block = rules.split("function masteryKinds(className) {")[1].split("}")[0];
  const lists = [...block.matchAll(/'([a-z0-9,-]+)'\.split\(','\)/g)].map(m => m[1].split(","));
  assert.deepEqual(lists, ["Barbarian", "Rogue", "Fighter"].map(cls => masteryOptions(cls).map(w => w.id)));
  assert.match(rules, /c == 'Fighter' \? \(l >= 16 \? 6 : l >= 10 \? 5 : l >= 4 \? 4 : 3\)/);
  assert.match(rules, /c == 'Barbarian' \? \(l >= 10 \? 4 : l >= 4 \? 3 : 2\)/);
});

test("validation, Long Rest swaps and kept choices", () => {
  const f = { ruleset: "5e-2024" as const, className: "Fighter", level: 1 };
  assert.ok(validMasteries(f, ["greatsword", "flail", "javelin"]));
  assert.ok(!validMasteries(f, ["greatsword", "flail", "javelin", "longsword"]), "too many");
  assert.ok(!validMasteries(f, ["greatsword", "greatsword"]), "duplicate");
  assert.ok(!validMasteries({ ...f, className: "Barbarian" }, ["longbow"]), "Barbarian: melee only");
  assert.ok(!validMasteries({ ...f, className: "Rogue" }, ["longsword"]), "Rogue: no Longsword");
  assert.ok(!validMasteries({ ...f, ruleset: "5e-2014" }, ["greatsword"]), "2014 has no Weapon Mastery");
  assert.ok(validMasterySwap("Fighter", ["greatsword", "flail", "javelin"], ["greatsword", "flail", "longbow"]));
  assert.ok(!validMasterySwap("Fighter", ["greatsword", "flail", "javelin"], ["greatsword", "longsword", "longbow"]), "Fighter: one per rest");
  assert.ok(!validMasterySwap("Barbarian", ["greataxe", "handaxe"], ["maul", "glaive"]));
  assert.ok(validMasterySwap("Rogue", ["dagger", "shortbow"], ["rapier", "scimitar"]), "Rogue: all");
  assert.deepEqual(chosenMasteries({ ...f, level: 1, weaponMasteries: ["greatsword", "flail", "javelin", "longsword"] }), ["greatsword", "flail", "javelin"]);
});

test("attack numbers: Graze, Topple and Cleave", () => {
  const abilities = { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 8 };
  const sword = itemFromCatalog("5e-2024", CAT.items.find((i) => i.id === "greatsword")!, { equipped: true });
  const [attack] = itemAttacks("5e-2024", { className: "Fighter", species: "Human", level: 1, abilities }, [sword]);
  assert.equal(attack.mastery, "Graze");
  assert.equal(attack.weaponId, "greatsword");
  const m = attackAbilityMod(abilities, attack.weapon);
  assert.equal(masteryNumbers("Graze", m, 2, 0).graze, 3);
  assert.equal(masteryNumbers("Graze", -1, 2, 0).graze, 0);
  assert.equal(masteryNumbers("Topple", 3, 2, 0).toppleDc, 13);
  assert.equal(masteryNumbers("Cleave", 3, 2, 1).cleaveBonus, 1, "no ability modifier, magic stays");
  assert.equal(masteryNumbers("Cleave", -1, 2, 0).cleaveBonus, -1, "a negative modifier applies");
  assert.equal(attackAbilityMod({ ...abilities, dex: 18 }, { finesse: true }), 4);
  assert.equal(attackAbilityMod(abilities, { ranged: true }), 1);
  const magic = itemFromCatalog("5e-2024", CAT.items.find((i) => i.id === "weapon-1-2-or-3")!, { base: CAT.items.find((i) => i.id === "longsword"), variant: "+1", equipped: true });
  assert.equal(itemAttacks("5e-2024", { className: "Fighter", species: "Human", level: 1, abilities }, [magic])[0].weaponId, "longsword");
  const legacy = itemFromCatalog("5e-2014", { id: "longsword", name: "Longsword", category: "weapon", weapon: { kind: "martial", ranged: false, dmg: "1d8", type: "Slashing", properties: [] } }, { equipped: true });
  assert.equal(itemAttacks("5e-2014", { className: "Fighter", species: "Human", level: 1, abilities }, [legacy])[0].mastery, undefined);
});

test("a queued rebuild drops choices the new class or level does not allow", () => {
  const current = { ownerId: "u", name: "F", ruleset: "5e-2024", className: "Fighter", level: 4, species: "Human", background: "Soldier",
    abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }, maxHp: 30, currentHp: 30, tempHp: 0, ac: 16, speed: 30,
    skillProficiencies: [], savingThrows: ["str", "con"], spells: [], equipment: [], features: [], notes: "",
    weaponMasteries: ["greatsword", "flail", "javelin", "longbow"] } as Character;
  const req = (changes: Partial<Character>) => ({ changes, at: 1, by: "u" });
  const wizard = pendingEditFields({ ...current, pendingEdit: req({ className: "Wizard" }) }, req({ className: "Wizard" }), "u");
  assert.ok(Object.hasOwn(wizard, "weaponMasteries") && wizard.weaponMasteries === undefined);
  const lower = pendingEditFields({ ...current, pendingEdit: req({ level: 3 }) }, req({ level: 3 }), "u");
  assert.deepEqual(lower.weaponMasteries, ["greatsword", "flail", "javelin"]);
  assert.throws(() => pendingEditFields({ ...current, pendingEdit: req({ weaponMasteries: ["longbow"], className: "Barbarian" }) },
    req({ weaponMasteries: ["longbow"], className: "Barbarian" }), "u"));
});

test("old-tagged 2014 Fighters never acquire or activate revised weapon masteries", () => {
  const sheet = { className: "Fighter", level: 5, ruleset: "2014" as Character["ruleset"], weaponMasteries: ["longsword"] };
  assert.equal(masteryCount(sheet.ruleset, "Fighter", 5), 0);
  assert.deepEqual(chosenMasteries(sheet), []);
  assert.equal(validMasteries(sheet), false);
});
