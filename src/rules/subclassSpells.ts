// Tables adapted from Wizards of the Coast LLC's SRD 5.1 and SRD 5.2 (CC-BY-4.0).
// The 2014 Fiend expands its class spell list, whereas the revised patron prepares spells.
import { landSpells, landTerrains, LEGACY_LAND_CANTRIPS, type LandCantrip, type LandTerrain } from "./druidLand";
import type { RulesEngine } from "./types";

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

export function subclassSpellBenefits(rules: RulesEngine, className: string, level: number, subclass?: string, terrain?: LandTerrain, bonus?: LandCantrip) {
  const valid = !!subclass && subclass === rules.subclassOf(className) && level >= rules.subclassLevel(className);
  const legacy = rules.id === "5e-2014";
  const circle = valid && legacy && className === "Druid";
  const terrainSpells = terrain && landTerrains(rules.id, className, level, subclass).includes(terrain)
    ? landSpells(rules.id, level, terrain) : [];
  const bonusCantrip = circle && bonus && LEGACY_LAND_CANTRIPS.includes(bonus) ? [bonus] : [];
  const fixed = valid ? unlocked((legacy ? LEGACY : REVISED)[className], level) : [];
  const temporary = new Set(legacy ? [] : terrainSpells);
  return {
    prepared: new Set([...fixed, ...terrainSpells, ...bonusCantrip]),
    temporary,
    // Preserve normal picks which temporarily overlap a revised terrain grant: they
    // still reserve their normal pick and remain available after the terrain changes.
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
