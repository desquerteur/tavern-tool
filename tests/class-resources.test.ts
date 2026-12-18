import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SPECIES } from "../src/data/srd.ts";
import { limitedUses, longRestUses, shortRestUses, spentCount } from "../src/rules/classResources.ts";

const sheet = (className: string, level: number, legacy = false, species = "Human") => ({
  className, species, level, ruleset: legacy ? "5e-2014" as const : "5e-2024" as const,
  abilities: { str: 10, dex: 10, con: 10, int: 10, cha: 16, wis: 14 },
});
const caps = (...args: Parameters<typeof sheet>) => Object.fromEntries(limitedUses(sheet(...args)).map(u => [u.key, u.max]));

test("legacy features never inherit revised limits or names", () => {
  assert.deepEqual(caps("Barbarian", 19, true), { Rage: 6 });
  assert.deepEqual(caps("Barbarian", 20, true), {});
  assert.deepEqual(caps("Druid", 20, true), {});
  assert.deepEqual(caps("Druid", 17, true), { "Wild Shape": 2 });
  assert.deepEqual(caps("Cleric", 18, true), { "Channel Divinity": 3 });
  assert.deepEqual(caps("Monk", 2, true), { "Ki Points": 2 });
  assert.deepEqual(caps("Fighter", 17, true), { "Second Wind": 1, "Action Surge": 2, Indomitable: 3 });
  assert.deepEqual(caps("Paladin", 3, true), { "Divine Sense": 4, "Lay on Hands": 15, "Channel Divinity": 1 });
  assert.deepEqual(caps("Ranger", 20, true), {});
  assert.deepEqual(caps("Warlock", 11, true), { "Mystic Arcanum 6": 1 });
  assert.deepEqual(caps("Rogue", 19, true, "Dragonborn"), { "Breath Weapon": 1 });
  assert.deepEqual(caps("Rogue", 20, true, "Half-Orc"), { "Stroke of Luck": 1, "Relentless Endurance": 1 });
});

test("revised breakpoints and missing edition default", () => {
  assert.equal(caps("Barbarian", 20).Rage, 6);
  assert.equal(caps("Cleric", 1)["Channel Divinity"], undefined);
  assert.equal(caps("Cleric", 2)["Channel Divinity"], 2);
  assert.equal(caps("Cleric", 18)["Channel Divinity"], 4);
  assert.equal(caps("Druid", 17)["Wild Shape"], 4);
  assert.equal(caps("Paladin", 11)["Channel Divinity"], 3);
  assert.equal(caps("Monk", 2)["Focus Points"], 2);
  assert.equal(caps("Ranger", 14)["Natures Veil"], 2);
  assert.equal(caps("Ranger", 17)["Favored Enemy"], 6);
  assert.equal(caps("Warlock", 16)["Mystic Arcanum 9"], undefined);
  assert.equal(caps("Warlock", 17)["Mystic Arcanum 9"], 1);
  const c = { ...sheet("Bard", 5), ruleset: undefined };
  c.abilities.cha = 6;
  assert.equal(limitedUses(c)[0].max, 1);
  assert.equal(spentCount(limitedUses(c)[0], 5), 1);
  assert.equal(spentCount(limitedUses(c)[0], -2), 0);
});

test("partial and complete recharges leave unrelated and long-only counters untouched", () => {
  const usesUsed = Object.freeze({ "Second Wind": 3, "Action Surge": 2, Indomitable: 2, "Adrenaline Rush": 3,
    "Magic Initiate": 1, "Versatile: Magic Initiate": 1, "lr:circle-slots": 1, "lr:circle-spell": 1, "custom.points": 7 });
  const c = { ...sheet("Fighter", 17, false, "Orc"), usesUsed };
  assert.deepEqual(shortRestUses(c), { "Second Wind": 2, "Action Surge": 0, "Adrenaline Rush": 0 });
  assert.deepEqual(longRestUses(c), { "custom.points": 7 });
  assert.deepEqual(shortRestUses({ ...sheet("Barbarian", 3, true), usesUsed: { Rage: 3 } }), {});
  assert.deepEqual(shortRestUses({ ...sheet("Druid", 6, true), usesUsed: { "Wild Shape": 2 } }), { "Wild Shape": 0 });
  assert.deepEqual(shortRestUses({ ...sheet("Druid", 6), usesUsed: { "Wild Shape": 2 } }), { "Wild Shape": 1 });
  assert.deepEqual(shortRestUses({ ...sheet("Druid", 6), usesUsed: { "Wild Shape": 0 } }), {});
  assert.deepEqual(longRestUses({ ...sheet("Wizard", 7, true), usesUsed: { "Arcane Recovery": 1 } }), { "Arcane Recovery": 1 });
  for (const old of [true, false]) {
    const usesUsed = { "Bardic Inspiration": 3 };
    assert.deepEqual(shortRestUses({ ...sheet("Bard", 4, old), usesUsed }), {});
    assert.deepEqual(shortRestUses({ ...sheet("Bard", 5, old), usesUsed }), { "Bardic Inspiration": 0 });
  }
});

test("legacy Sorcerous Restoration is automatic; revised use is optional", () => {
  const sorc = (spent: number, legacy = true, level = 20) =>
    shortRestUses({ ...sheet("Sorcerer", level, legacy), usesUsed: { "Sorcery Points": spent } });
  assert.deepEqual(sorc(9), { "Sorcery Points": 5 });
  assert.deepEqual(sorc(2), { "Sorcery Points": 0 });
  assert.deepEqual(sorc(9, true, 19), {});
  assert.deepEqual(sorc(9, false), {});
});

test("revised Dwarves get one localized Stonecunning pool at total proficiency bonus", async ctx => {
  const { multiclassResources } = await import("../src/rules/multiclassRecovery.ts");
  assert.deepEqual(SPECIES.find(row => row.name === "Dwarf")?.traits,
    ["Darkvision", "Dwarven Resilience", "Dwarven Toughness", "Stonecunning"]);
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  const hero = { ...sheet("Rogue", 5, false, "Dwarf"), usesUsed: Object.freeze({ Stonecunning: 2, custom: 3 }) };
  const tracks = [{ className: "Rogue", level: 2 }, { className: "Fighter", level: 3 }];
  for (const locale of ["de", "en"] as const) {
    localeStore.choose(locale);
    const note = locale === "de" ? "Bonusaktion · 60 ft · 10 Minuten" : "Bonus action · 60 ft · 10 minutes";
    const row = { key: "Stonecunning", name: "Stonecunning", max: 3, reset: "long", note };
    assert.deepEqual(limitedUses(hero), [row]);
    const mixed = multiclassResources(hero, tracks);
    assert.deepEqual(mixed.uses.filter(u => u.key === row.key), [row]);
    assert.deepEqual(mixed.shortRest, {});
    assert.deepEqual(mixed.longRest, { custom: 3 });
  }
  for (const [level, max] of [[1, 2], [4, 2], [5, 3], [9, 4], [13, 5], [17, 6], [20, 6]]) {
    assert.equal(caps("Rogue", level, false, "Dwarf").Stonecunning, max);
  }
  for (const change of [{ species: "Elf" }, { ruleset: "5e-2014", species: "Hill Dwarf" },
    { ruleset: "5e-2014" }, { ruleset: "future" }, { level: 0 }, { level: 1.5 }, { level: 21 }]) {
    const c = { ...hero, ...change };
    assert.equal(limitedUses(c).some(u => u.key === "Stonecunning"), false);
    assert.deepEqual(longRestUses(c), hero.usesUsed);
  }
});

for (const [species, trait] of [["Goliath", "Large Form"], ["Dragonborn", "Draconic Flight"]]) {
  const active = trait + ":active";
  test(`${trait} expires on a Short Rest but only a Long Rest renews the use`, () => {
    const usesUsed = Object.freeze({ [trait]: 1, [active]: 1, custom: 2 });
    const hero = { ...sheet("Rogue", 5, false, species), usesUsed };
    for (const c of [hero, { ...hero, level: 20 }, { ...hero, ruleset: undefined }, { ...hero, ruleset: "2024" }]) {
      const forms = limitedUses(c).filter(u => u.key.startsWith(trait));
      assert.deepEqual(forms.map(u => [u.key, u.max, u.reset]), [[trait, 1, "long"]]);
      assert.deepEqual(shortRestUses(c), { [active]: 0 });
      assert.deepEqual(shortRestUses({ ...c, usesUsed: { [active]: 1 } }), {});
      const ended = { ...c, usesUsed: { ...usesUsed, [active]: 0 } };
      assert.deepEqual(shortRestUses(ended), {});
      assert.deepEqual(longRestUses(ended), { custom: 2 });
      assert.deepEqual(longRestUses(c), { custom: 2 });
    }
    for (const change of [{ species: "Elf" }, { level: 4 }, { level: 5.5 }, { level: 21 },
      { ruleset: "5e-2014" }, { ruleset: "future" }]) {
      const c = { ...hero, ...change };
      assert.equal(limitedUses(c).some(u => u.key.startsWith(trait)), false);
      assert.deepEqual(shortRestUses(c), {});
      assert.deepEqual(longRestUses(c), usesUsed);
    }
  });
}

test("special rest rule allowlist matches all revised resource keys", () => {
  // Attempts and active state are not additional finite pools.
  const keys = new Set(["Relentless Rage", "Large Form:active", "Draconic Flight:active", "lr:circle-slots", "lr:circle-spell", "Magic Initiate", "Versatile: Magic Initiate",
    "Magic Initiate: Cleric", "Magic Initiate: Druid", "Magic Initiate: Wizard"]);
  for (const cls of ["Barbarian", "Bard", "Cleric", "Druid", "Fighter", "Monk", "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard"]) {
    for (const species of ["Orc", "Dragonborn", "Goliath", "Dwarf"]) {
      for (const key of Object.keys(caps(cls, 20, false, species))) keys.add(key);
    }
  }
  for (const use of limitedUses({ ...sheet("Monk", 20), subclass: "Warrior of the Open Hand" })) keys.add(use.key);
  const elf = { ...sheet("Rogue", 5, false, "Elf"), features: ["Elven Lineage: Drow | int | Insight | Dancing Lights (Elf)"] };
  for (const use of limitedUses(elf)) keys.add(use.key);
  const gnome = { ...sheet("Rogue", 5, false, "Gnome"), features: ["Gnomish Lineage: Forest Gnome | int (Gnome)"] };
  for (const use of limitedUses(gnome)) keys.add(use.key);
  const tiefling = { ...sheet("Rogue", 5, false, "Tiefling"), features: ["Fiendish Legacy: Chthonic | wis | Small (Tiefling)"] };
  for (const use of limitedUses(tiefling)) keys.add(use.key);
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  const list = rules.split("function restedUses(")[1].split(".hasOnly([")[1].split("]);")[0];
  assert.match(list, /'Stonecunning'/);
  assert.deepEqual(new Set([...list.matchAll(/'([^']+)'/g)].map(m => m[1])), keys);
});

test("Fighter notes distinguish revised action and save restrictions", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    for (const old of [true, false]) {
      const rows = limitedUses(sheet("Fighter", 17, old));
      const surge = rows.find(u => u.key === "Action Surge")!.note;
      const reroll = rows.find(u => u.key === "Indomitable")!.note;
      assert.match(surge, locale === "de" ? /einmal pro Zug/ : /once per turn/);
      assert.equal(surge.includes(locale === "de" ? "keine Magie-Aktion" : "no Magic action"), !old);
      assert.equal(reroll.includes("+17"), !old);
    }
  }
});

test("Wholeness follows the Monk subclass and resets only on a Long Rest", async () => {
  const { multiclassResources } = await import("../src/rules/multiclassRecovery.ts");
  const key = "Wholeness of Body";
  for (const old of [true, false]) {
    const subclass = old ? "Way of the Open Hand" : "Warrior of the Open Hand";
    const usesUsed = { [key]: 1, custom: 2 };
    const c = { ...sheet("Monk", 6, old), subclass, usesUsed };
    const row = limitedUses(c).find(u => u.key === key);
    assert.equal(row?.max, old ? 1 : 2);
    assert.equal(row?.reset, "long");
    assert.deepEqual(shortRestUses(c), {});
    assert.deepEqual(longRestUses(c), { custom: 2 });
    assert.deepEqual(longRestUses({ ...c, level: 5 }), usesUsed);
    assert.deepEqual(longRestUses({ ...c, subclass: "Other" }), usesUsed);
    const tracks = [{ className: "Rogue", level: 2 }, { className: "Monk", level: 6 }];
    const mixed = { ...c, className: "Rogue", level: 8, subclass: undefined,
      progression: { order: ["Rogue", "Monk"], levels: { Rogue: 2, Monk: 6 }, last: "Monk",
        secondary: { Monk: { subclass, spells: [], features: [] } } } };
    const result = multiclassResources(mixed, tracks);
    assert.deepEqual(result.uses.find(u => u.key === key), row);
    assert.deepEqual(result.shortRest, {});
    assert.deepEqual(result.longRest, { custom: 2 });
    assert.deepEqual(multiclassResources({ ...c, progression: undefined }, tracks).longRest, usesUsed);
  }
});
