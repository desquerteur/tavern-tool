// Tables adapted from Wizards of the Coast LLC's SRD 5.1 and SRD 5.2 (CC-BY-4.0).
// The 2014 Fiend expands its class spell list, whereas the revised patron prepares spells.
import { landSpells, landTerrains, LEGACY_LAND_CANTRIPS, type LandCantrip, type LandTerrain } from "./druidLand";
import { SPORES_CIRCLE, sporesSpellNames, type SporesImport } from "./druidSpores";
import type { RulesEngine, Ruleset } from "./types";

export const CONTACT_PATRON = "Contact Patron";
export const PATRON_SPELL = "Contact Other Plane";

export function hasContactPatron(edition: Ruleset, className: string, level: number) {
  return edition === "5e-2024" && className === "Warlock" && level >= 9;
}

type Unlocks = Record<number, readonly string[]>;
const LEGACY: Record<string, Unlocks> = {
  Cleric: {
    1: ["Bless", "Cure Wounds"], 3: ["Lesser Restoration", "Spiritual Weapon"],
    5: ["Beacon of Hope", "Revivify"], 7: ["Death Ward", "Guardian of Faith"],
    9: ["Mass Cure Wounds", "Raise Dead"],
  },
  Paladin: {
    3: ["Protection from Evil and Good", "Sanctuary"], 5: ["Lesser Restoration", "Zone of Truth"],
    9: ["Beacon of Hope", "Dispel Magic"], 13: ["Freedom of Movement", "Guardian of Faith"],
    17: ["Commune", "Flame Strike"],
  },
};
const REVISED: Record<string, Unlocks> = {
  Cleric: {
    3: ["Aid", "Bless", "Cure Wounds", "Lesser Restoration"], 5: ["Mass Healing Word", "Revivify"],
    7: ["Aura of Life", "Death Ward"], 9: ["Greater Restoration", "Mass Cure Wounds"],
  },
  Paladin: {
    3: ["Protection from Evil and Good", "Shield of Faith"], 5: ["Aid", "Zone of Truth"],
    9: ["Beacon of Hope", "Dispel Magic"], 13: ["Freedom of Movement", "Guardian of Faith"],
    17: ["Commune", "Flame Strike"],
  },
  Sorcerer: {
    3: ["Alter Self", "Chromatic Orb", "Command", "Dragon's Breath"],
    5: ["Fear", "Fly"], 7: ["Arcane Eye", "Charm Monster"], 9: ["Legend Lore", "Summon Dragon"],
  },
  Warlock: {
    3: ["Burning Hands", "Command", "Scorching Ray", "Suggestion"],
    5: ["Fireball", "Stinking Cloud"], 7: ["Fire Shield", "Wall of Fire"], 9: ["Geas", "Insect Plague"],
  },
};
const FIEND_2014: Unlocks = {
  1: ["Burning Hands", "Command"], 2: ["Blindness/Deafness", "Scorching Ray"],
  3: ["Fireball", "Stinking Cloud"], 4: ["Fire Shield", "Wall of Fire"], 5: ["Flame Strike", "Hallow"],
};

function unlocked(rows: Unlocks | undefined, level: number) {
  return Object.entries(rows ?? {}).flatMap(([at, spells]) => +at <= level ? spells : []);
}

export function subclassSpellBenefits(rules: RulesEngine, className: string, level: number, subclass?: string, terrain?: LandTerrain, bonus?: LandCantrip, spores?: SporesImport) {
  const valid = !!subclass && subclass === rules.subclassOf(className) && level >= rules.subclassLevel(className);
  const legacy = rules.id === "5e-2014";
  const circle = valid && legacy && className === "Druid";
  const terrainSpells = terrain && landTerrains(rules.id, className, level, subclass).includes(terrain)
    ? landSpells(rules.id, level, terrain) : [];
  const bonusCantrip = circle && bonus && LEGACY_LAND_CANTRIPS.includes(bonus) ? [bonus] : [];
  const fixed = valid ? unlocked((legacy ? LEGACY : REVISED)[className], level) : [];
  // SRD 5.2.1: these class grants do not depend on the chosen subclass.
  if (hasContactPatron(rules.id, className, level)) fixed.push(PATRON_SPELL);
  if (!legacy && className === "Ranger" && level >= 1) fixed.push("Hunter's Mark");
  if (!legacy && className === "Paladin") {
    if (level >= 2) fixed.push("Divine Smite");
    if (level >= 5) fixed.push("Find Steed");
  }
  const imported = spores && className === "Druid" && subclass === SPORES_CIRCLE ? sporesSpellNames(spores, rules, level) : [];
  // The private pack and campaign permission can disappear. Keep overlapping normal picks intact.
  const temporary = new Set([...(legacy ? [] : terrainSpells), ...imported]);
  return {
    prepared: new Set([...fixed, ...terrainSpells, ...bonusCantrip, ...imported]),
    temporary,
    // Preserve normal picks which overlap a revised terrain or private pack grant:
    // they still reserve their own pick, and remain when a grant changes or is disabled.
    fixed: new Set([...fixed, ...(legacy ? terrainSpells : []), ...bonusCantrip]),
    expanded: new Set(valid && legacy && className === "Warlock"
      ? unlocked(FIEND_2014, Math.max(0, ...rules.spellSlots(className, level).map(s => s.spellLevel))) : []),
    bonusCantrips: circle ? 1 : 0,
  };
}

export function subclassSpellChoices(rules: RulesEngine, className: string, benefits: ReturnType<typeof subclassSpellBenefits>, selected: readonly string[] = []) {
  return rules.spells.filter(s => (benefits.temporary.has(s.name) && selected.includes(s.name))
    || (!benefits.prepared.has(s.name) && (s.classes.includes(className) || benefits.expanded.has(s.name))));

}
