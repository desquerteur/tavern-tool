// Unit tests: SRD starting equipment per edition – every class/background package maps to the catalog,
// picks offer options, resolution equips armor/shield/weapons and sums coins.
// Run: node --import ./tests/ts-hooks.mjs --test tests/starting-equipment.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getRules, loadRules } from "../src/rules/index.ts";
import { characterArmorClass, type ItemCatalog } from "../src/rules/items.ts";
import {
  backgroundPackages, chosenSlots, classPackages, pickOptions, resolveEquipment, UNMAPPED, type EquipPackage, type EquipSelection,
} from "../src/rules/startingEquipment.ts";
import type { Ruleset } from "../src/rules/types.ts";
import type { Abilities } from "../src/lib/types.ts";

const EDITIONS: Ruleset[] = ["5e-2014", "5e-2024"];
const rules = { "5e-2024": getRules("5e-2024"), "5e-2014": await loadRules("5e-2014") };
const CAT: Record<Ruleset, ItemCatalog> = Object.fromEntries(EDITIONS.map((e) =>
  [e, JSON.parse(readFileSync(new URL(`../src/data/items/srd-${e}.json`, import.meta.url), "utf8"))])) as Record<Ruleset, ItemCatalog>;
const scores = (over: Partial<Abilities> = {}): Abilities => ({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8, ...over });

/** Every option of every choice, with each pick set to its first catalog option. */
function selections(e: Ruleset, pkg: EquipPackage): EquipSelection[] {
  const width = Math.max(1, ...pkg.choices.map((c) => c.options.length));
  return Array.from({ length: width }, (_, n) => {
    const sel: EquipSelection = { pkg: pkg.key, options: Object.fromEntries(pkg.choices.map((c) => [c.key, Math.min(n, c.options.length - 1)])), picks: {} };
    for (const { slot, key } of chosenSlots(pkg, sel)) if (slot.kind === "pick") sel.picks[key] = pickOptions(e, CAT[e], slot)[0].id;
    return sel;
  });
}

test("every class and SRD background package maps to its edition's catalog", () => {
  for (const e of EDITIONS) {
    const R = rules[e];
    const ids = new Set(CAT[e].items.map((i) => i.id));
    for (const cls of R.classes) {
      const pkgs = classPackages(e, cls.name);
      assert.ok(pkgs.length >= 2, `${e} ${cls.name} has packages`);
      assert.ok(pkgs.some((p) => p.gold), `${e} ${cls.name} has a gold alternative`);
      for (const p of [...pkgs, ...R.backgrounds.flatMap((b) => backgroundPackages(e, b.name))]) {
        for (const choice of p.choices) for (const option of choice.options) for (const slot of option.slots) {
          if (slot.kind === "item") assert.ok(ids.has(slot.srd), `${e} ${cls.name}: ${slot.srd} in catalog`);
          if (slot.kind === "pick") assert.ok(pickOptions(e, CAT[e], slot).length > 0, `${e} ${slot.label} has options`);
          if (slot.kind === "text") assert.ok(UNMAPPED[e].some((u) => u.startsWith(slot.text)), `${e}: ${slot.text} is listed as unmapped`);
        }
        for (const sel of selections(e, p)) {
          const r = resolveEquipment(e, CAT[e], [{ pkg: p, sel }]);
          assert.deepEqual(r.missing, [], `${e} ${cls.name} ${p.key}: all picks resolved`);
          if (!p.gold) assert.ok(r.items.length > 0, `${e} ${cls.name} ${p.key}: items`);
        }
      }
    }
    for (const b of R.backgrounds) assert.ok(backgroundPackages(e, b.name).length > 0, `${e} background ${b.name} has equipment`);
  }
});

test("2024: A/B(/C) per SRD 5.2.1; gold matches the class table; backgrounds offer 50 GP", () => {
  const R = rules["5e-2024"];
  for (const cls of R.classes) {
    const pkgs = classPackages("5e-2024", cls.name);
    const gold = pkgs.find((p) => p.gold)!;
    assert.equal(gold.gp, R.startingGold(cls.name).fixed, `${cls.name} option ${gold.key}`);
    assert.deepEqual(pkgs.map((p) => p.key), cls.name === "Fighter" ? ["A", "B", "C"] : ["A", "B"]);
  }
  for (const b of R.backgrounds) assert.deepEqual(backgroundPackages("5e-2024", b.name).map((p) => [p.key, p.gold ? p.gp : "items"]), [["A", "items"], ["B", 50]]);
  const fighterA = classPackages("5e-2024", "Fighter")[0];
  const r = resolveEquipment("5e-2024", CAT["5e-2024"], [{ pkg: fighterA, sel: { pkg: "A", options: {}, picks: {} } }]);
  assert.deepEqual(r.items.map((i) => [i.name, i.qty, !!i.equipped]),
    [["Chain Mail", 1, true], ["Greatsword", 1, true], ["Flail", 1, true], ["Javelin", 8, true], ["Dungeoneer’s Pack", 1, false]]);
  assert.equal(r.gp, 4);
  assert.equal(characterArmorClass(R, { className: "Fighter", level: 1, abilities: scores() }, [], r.items).total, 16);
});

test("2024: package choices inside A (instrument, tools, gaming set) and merged duplicates", () => {
  const e = "5e-2024";
  const bard = classPackages(e, "Bard")[0];
  const open = resolveEquipment(e, CAT[e], [{ pkg: bard, sel: { pkg: "A", options: {}, picks: {} } }]);
  assert.deepEqual(open.missing, ["Musical Instrument"]);
  const rogue = classPackages(e, "Rogue")[0];
  const criminal = backgroundPackages(e, "Criminal")[0];
  const r = resolveEquipment(e, CAT[e], [{ pkg: rogue, sel: { pkg: "A", options: {}, picks: {} } }, { pkg: criminal, sel: { pkg: "A", options: {}, picks: {} } }]);
  assert.equal(r.items.find((i) => i.srd === "dagger")?.qty, 4, "2 + 2 Daggers merge");
  assert.equal(r.items.filter((i) => i.srd === "thieves-tools").length, 1);
  assert.equal(r.gp, 8 + 16);
  assert.equal(characterArmorClass(rules[e], { className: "Rogue", level: 1, abilities: scores({ dex: 16 }) }, [], r.items).total, 14);
  const wizard = resolveEquipment(e, CAT[e], [{ pkg: classPackages(e, "Wizard")[0], sel: { pkg: "A", options: {}, picks: {} } }]);
  assert.deepEqual(wizard.text, ["Spellbook"]);
  assert.ok(wizard.items.some((i) => i.name === "Quarterstaff (Arcane Focus)" && i.weapon && i.equipped));
});

test("2014: (a)/(b) choices per SRD 5.1, Acolyte equipment, gold drops the background", () => {
  const e = "5e-2014";
  const wizard = classPackages(e, "Wizard");
  assert.deepEqual(wizard.map((p) => p.key), ["kit", "gold"]);
  assert.deepEqual(wizard[0].choices.map((c) => c.options.length), [2, 2, 2, 1]);
  const sel: EquipSelection = { pkg: "kit", options: { 1: 1, 2: 1, 3: 1 }, picks: { "2.1.0": "arcane-focus-orb" } };
  const acolyte = backgroundPackages(e, "Acolyte")[0];
  const r = resolveEquipment(e, CAT[e], [{ pkg: wizard[0], sel }, { pkg: acolyte, sel: { pkg: "kit", options: {}, picks: { "1.0.0": "holy-symbol-amulet" } } }]);
  assert.deepEqual(r.missing, []);
  assert.deepEqual(r.items.map((i) => i.srd).sort(),
    ["arcane-focus-orb", "book", "clothes-common", "dagger", "explorers-pack", "holy-symbol-amulet", "pouch", "spellbook"].sort());
  assert.deepEqual(r.text, ["5 sticks of incense", "Vestments"]);
  assert.equal(r.gp, 15);
  assert.ok(wizard[1].gold && wizard[1].dropsBackground);
  const fighter = classPackages(e, "Fighter")[0];
  const f = resolveEquipment(e, CAT[e], [{ pkg: fighter, sel: { pkg: "kit", options: { 2: 0 }, picks: { "2.0.0": "longsword" } } }]);
  assert.equal(characterArmorClass(rules[e], { className: "Fighter", level: 1, abilities: scores() }, [], f.items).total, 18, "chain mail + shield");
  assert.equal(f.items.filter((i) => i.equipped && i.weapon).length, 2, "longsword and light crossbow equipped");
  // A pick only accepts its own kind.
  const bad = resolveEquipment(e, CAT[e], [{ pkg: fighter, sel: { pkg: "kit", options: {}, picks: { "2.0.0": "dagger" } } }]);
  assert.deepEqual(bad.missing, ["Martial Weapon"]);
});

test("only the best body armor and one shield are equipped", () => {
  const e = "5e-2014";
  const cleric = classPackages(e, "Cleric")[0];
  const r = resolveEquipment(e, CAT[e], [{ pkg: cleric, sel: { pkg: "kit", options: { 2: 2 }, picks: { "5.0.1": "holy-symbol-emblem" } } }]);
  assert.deepEqual(r.items.filter((i) => i.equipped && i.armor).map((i) => i.srd).sort(), ["chain-mail", "shield"]);
});
