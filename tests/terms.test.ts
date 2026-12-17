import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FEATS } from "../src/data/feats";
import { ABILITY_NAMES, SKILLS } from "../src/data/srd";
import { getLocale, localeStore } from "../src/i18n/locale";
import { languageTerm, term } from "../src/i18n/terms";
import { rules2014 } from "../src/rules/2014";
import { rules2024 } from "../src/rules/2024";
import { orderOptions } from "../src/rules/classOrder";
import { powerOptions } from "../src/rules/classPower";
import { limitedUses } from "../src/rules/classResources";
import { landTerrains } from "../src/rules/druidLand";
import { styleChoices } from "../src/rules/featEligibility";
import { GIANTS } from "../src/rules/giantAncestry";
import { HUMAN_TOOLS } from "../src/rules/humanOrigin";
import { BOONS, invocationOptions } from "../src/rules/invocations";
import { DAMAGE_TYPES } from "../src/rules/items";
import { metaOptions } from "../src/rules/metamagic";
import { entryTraining } from "../src/rules/multiclass";
import { hunterGroups } from "../src/rules/rangerHunter";
import { backgroundPackages, classPackages } from "../src/rules/startingEquipment";
import type { RulesEngine } from "../src/rules/types";
import { MASTERY_WEAPONS } from "../src/rules/weaponMastery";

const initial = getLocale();
test.afterEach(() => localeStore.choose(initial));

function officialLabels(rules: RulesEngine) {
  const { id } = rules;
  const labels = new Set([rules.inspirationLabel, ...Object.values(ABILITY_NAMES), ...Object.keys(SKILLS), ...DAMAGE_TYPES]);
  const add = (...values: string[]) => values.forEach(value => labels.add(value));
  for (const c of rules.classes) {
    const subclass = rules.subclassOf(c.name);
    assert.ok(subclass);
    add(c.name, subclass, ...c.features, ...c.skills, ...entryTraining(id, c.name).proficiencies);
    add(...rules.featuresFor(c.name, 20, subclass).map(f => f.name));
    add(...styleChoices(id, c.name, []).map(s => s.name), ...orderOptions(id, c.name), ...powerOptions(id, c.name, 20));
    for (const level of [3, 20]) {
      const sheet = { className: c.name, subclass, level, ruleset: id, species: "Dragonborn",
        abilities: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 } };
      add(...limitedUses(sheet).map(u => u.name));
    }
  }
  for (const s of rules.species) add(s.name, ...s.traits);
  for (const b of rules.backgrounds) {
    if (!b.custom) add(b.name, ...b.skills);
    if (b.feat) add(b.feat);
  }
  for (const f of [...rules.feats, ...rules.conditions, ...metaOptions(id)]) add(f.name);
  const draft = { picks: [], rituals: [], cantrips: [] };
  add(...BOONS, ...invocationOptions({ rules, level: 20, spells: [] }, draft).map(i => i.name));
  add(...landTerrains(id, "Druid", 20, "Circle of the Land"));
  for (const group of hunterGroups({ ruleset: id, className: "Ranger", subclass: "Hunter", level: 20 })) {
    add(group.label, ...group.options);
  }
  if (id === "5e-2024") {
    add(...HUMAN_TOOLS, ...GIANTS.map(g => g.name), ...FEATS.map(f => f.name));
    for (const w of MASTERY_WEAPONS) add(w.name, w.mastery);
  }
  return labels;
}

const identical = new Set(["Champion", "Elf", "Expertise", "Goliath", "Horn", "Ki", "Paladin", "Pike", "Polar",
  "Rapier", "Religion", "Tiefling", "Trance", "Inspiration", "Charisma", "Robe"]);

for (const rules of [rules2014, rules2024]) {
  test(`${rules.id}: live catalog, features, training and resources use German SRD labels`, t => {
    const path = new URL(`../src/data/officialSrd/de/pages-${rules.id}.json`, import.meta.url);
    const pages = JSON.parse(readFileSync(path, "utf8")).pages.join(" ").toLowerCase();
    const labels = officialLabels(rules);
    t.diagnostic(`${labels.size} distinct rule labels`);
    localeStore.choose("de");
    for (const label of labels) {
      const de = term(label, rules.id);
      if (!identical.has(label)) assert.notEqual(de, label, label);
      // Counters and table annotations are added by the app, not part of the PDF heading.
      const heading = de.replace(/ (?:\((?:Tabelle|\d×?)\)|\d)$/, "");
      assert.ok(heading && pages.includes(heading.toLowerCase()), label + " → " + de);
    }
    for (const c of rules.classes) {
      for (const label of [c.primary, ...c.equipment, ...rules.spellSlots(c.name, 20).map(s => s.label)]) {
        if (!identical.has(label)) assert.notEqual(term(label, rules.id), label, label);
      }
    }
    const packages = [
      ...rules.classes.flatMap(c => classPackages(rules.id, c.name)),
      ...rules.backgrounds.flatMap(b => backgroundPackages(rules.id, b.name)),
    ];
    for (const pkg of packages) {
      for (const slot of pkg.choices.flatMap(c => c.options.flatMap(o => o.slots))) {
        const label = slot.kind === "pick" ? slot.label : slot.kind === "text" ? slot.text : slot.name;
        if (label) assert.notEqual(term(label, rules.id), label, label);
      }
    }
    localeStore.choose("en");
    for (const label of labels) assert.equal(term(label, rules.id), label);
  });
}

test("edition and locale are evaluated at display time; unknown names are not parsed", () => {
  localeStore.choose("de");
  assert.equal(term("Hunter’s Prey", "5e-2014"), "Des Jägers Beute");
  assert.equal(term("Hunter's Prey", "5e-2024"), "Beute des Jägers");
  assert.equal(term("Relentless Endurance", "5e-2014"), "Unermüdliches Durchhaltevermögen");
  assert.equal(term("Relentless Endurance"), "Durchhaltevermögen");
  assert.equal(term("Orc"), "Ork");
  assert.equal(languageTerm("Orc"), "Orkisch");
  assert.equal(term("Pact Slots (Level 5)"), "Paktmagie-Zauberplätze (Grad 5)");
  assert.equal(term("Strength oder Dexterity"), "Stärke oder Geschicklichkeit");
  for (const name of ["", "constructor", "__proto__", "Ela’s Fire", "Rage (custom)", "Fire 2", " Fire "]) {
    assert.equal(term(name), name);
  }
  localeStore.choose("en");
  assert.equal(term("Hunter’s Prey", "5e-2014"), "Hunter’s Prey");
  assert.equal(term("Strength oder Dexterity"), "Strength or Dexterity");
  assert.equal(languageTerm("Orc"), "Orc");
});
