// Game data from the System Reference Document 5.2 by Wizards of the Coast LLC,
// licensed under CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/legalcode).
import type { Ability } from "../lib/types";

export const ABILITIES: Ability[] = ["str", "dex", "con", "int", "wis", "cha"];
export const ABILITY_NAMES: Record<Ability, string> = {
  str: "Strength", dex: "Dexterity", con: "Constitution",
  int: "Intelligence", wis: "Wisdom", cha: "Charisma",
};
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const SKILLS: Record<string, Ability> = {
  "Acrobatics": "dex", "Animal Handling": "wis", "Arcana": "int", "Athletics": "str",
  "Deception": "cha", "History": "int", "Insight": "wis", "Intimidation": "cha",
  "Investigation": "int", "Medicine": "wis", "Nature": "int", "Perception": "wis",
  "Performance": "cha", "Persuasion": "cha", "Religion": "int", "Sleight of Hand": "dex",
  "Stealth": "dex", "Survival": "wis",
};

/** AC = base + Dex (capped by dexMax) + optional second ability + shield. */
export interface Armor { base: number; dexMax?: number; extra?: Ability; shield?: boolean }

export interface SrdClass {
  name: string;
  hitDie: number;
  primary: string;
  saves: Ability[];
  skills: string[];
  skillCount: number;
  features: string[];
  caster?: Ability;
  equipment: string[];
  armor: Armor;
  /** Armor Class formula without the starting package. */
  unarmored?: Ability;
}

export const CLASSES: SrdClass[] = [
  { name: "Barbarian", hitDie: 12, primary: "Strength", saves: ["str", "con"], skillCount: 2,
    skills: ["Animal Handling", "Athletics", "Intimidation", "Nature", "Perception", "Survival"],
    features: ["Rage", "Unarmored Defense", "Weapon Mastery"],
    equipment: ["Greataxe", "4 Handaxes", "Explorer's Pack", "15 GP"], armor: { base: 10, extra: "con" }, unarmored: "con" },
  { name: "Bard", hitDie: 8, primary: "Charisma", saves: ["dex", "cha"], skillCount: 3, skills: Object.keys(SKILLS),
    features: ["Bardic Inspiration", "Spellcasting"], caster: "cha",
    equipment: ["Leather Armor", "2 Daggers", "Musical Instrument", "Entertainer's Pack", "19 GP"], armor: { base: 11 } },
  { name: "Cleric", hitDie: 8, primary: "Wisdom", saves: ["wis", "cha"], skillCount: 2,
    skills: ["History", "Insight", "Medicine", "Persuasion", "Religion"],
    features: ["Spellcasting", "Divine Order"], caster: "wis",
    equipment: ["Chain Shirt", "Shield", "Mace", "Holy Symbol", "Priest's Pack", "7 GP"], armor: { base: 13, dexMax: 2, shield: true } },
  { name: "Druid", hitDie: 8, primary: "Wisdom", saves: ["int", "wis"], skillCount: 2,
    skills: ["Arcana", "Animal Handling", "Insight", "Medicine", "Nature", "Perception", "Religion", "Survival"],
    features: ["Spellcasting", "Druidic", "Primal Order"], caster: "wis",
    equipment: ["Leather Armor", "Shield", "Sickle", "Druidic Focus (Quarterstaff)", "Explorer's Pack", "Herbalism Kit", "9 GP"], armor: { base: 11, shield: true } },
  { name: "Fighter", hitDie: 10, primary: "Strength oder Dexterity", saves: ["str", "con"], skillCount: 2,
    skills: ["Acrobatics", "Animal Handling", "Athletics", "History", "Insight", "Intimidation", "Persuasion", "Perception", "Survival"],
    features: ["Fighting Style", "Second Wind", "Weapon Mastery"],
    equipment: ["Chain Mail", "Greatsword", "Flail", "8 Javelins", "Dungeoneer's Pack", "4 GP"], armor: { base: 16, dexMax: 0 } },
  { name: "Monk", hitDie: 8, primary: "Dexterity & Wisdom", saves: ["str", "dex"], skillCount: 2,
    skills: ["Acrobatics", "Athletics", "History", "Insight", "Religion", "Stealth"],
    features: ["Martial Arts", "Unarmored Defense"],
    equipment: ["Spear", "5 Daggers", "Artisan's Tools", "Explorer's Pack", "11 GP"], armor: { base: 10, extra: "wis" }, unarmored: "wis" },
  { name: "Paladin", hitDie: 10, primary: "Strength & Charisma", saves: ["wis", "cha"], skillCount: 2,
    skills: ["Athletics", "Insight", "Intimidation", "Medicine", "Persuasion", "Religion"],
    features: ["Lay On Hands", "Spellcasting", "Weapon Mastery"], caster: "cha",
    equipment: ["Chain Mail", "Shield", "Longsword", "6 Javelins", "Holy Symbol", "Priest's Pack", "9 GP"], armor: { base: 16, dexMax: 0, shield: true } },
  { name: "Ranger", hitDie: 10, primary: "Dexterity & Wisdom", saves: ["str", "dex"], skillCount: 3,
    skills: ["Animal Handling", "Athletics", "Insight", "Investigation", "Nature", "Perception", "Stealth", "Survival"],
    features: ["Spellcasting", "Favored Enemy", "Weapon Mastery"], caster: "wis",
    equipment: ["Studded Leather Armor", "Scimitar", "Shortsword", "Longbow", "20 Arrows", "Druidic Focus", "Explorer's Pack", "7 GP"], armor: { base: 12 } },
  { name: "Rogue", hitDie: 8, primary: "Dexterity", saves: ["dex", "int"], skillCount: 4,
    skills: ["Acrobatics", "Athletics", "Deception", "Insight", "Intimidation", "Investigation", "Perception", "Persuasion", "Sleight of Hand", "Stealth"],
    features: ["Expertise", "Sneak Attack", "Thieves' Cant", "Weapon Mastery"],
    equipment: ["Leather Armor", "2 Daggers", "Shortsword", "Shortbow", "20 Arrows", "Thieves' Tools", "Burglar's Pack", "8 GP"], armor: { base: 11 } },
  { name: "Sorcerer", hitDie: 6, primary: "Charisma", saves: ["con", "cha"], skillCount: 2,
    skills: ["Arcana", "Deception", "Insight", "Intimidation", "Persuasion", "Religion"],
    features: ["Spellcasting", "Innate Sorcery"], caster: "cha",
    equipment: ["Spear", "2 Daggers", "Arcane Focus (Crystal)", "Dungeoneer's Pack", "28 GP"], armor: { base: 10 } },
  { name: "Warlock", hitDie: 8, primary: "Charisma", saves: ["wis", "cha"], skillCount: 2,
    skills: ["Arcana", "Deception", "History", "Intimidation", "Investigation", "Nature", "Religion"],
    features: ["Eldritch Invocations", "Pact Magic"], caster: "cha",
    equipment: ["Leather Armor", "Sickle", "2 Daggers", "Arcane Focus (Orb)", "Book (occult lore)", "Scholar's Pack", "15 GP"], armor: { base: 11 } },
  { name: "Wizard", hitDie: 6, primary: "Intelligence", saves: ["int", "wis"], skillCount: 2,
    skills: ["Arcana", "History", "Insight", "Investigation", "Medicine", "Nature", "Religion"],
    features: ["Spellcasting", "Ritual Adept", "Arcane Recovery"], caster: "int",
    equipment: ["2 Daggers", "Arcane Focus (Quarterstaff)", "Robe", "Spellbook", "Scholar's Pack", "5 GP"], armor: { base: 10 } },
];

export const SPECIES = [
  { name: "Dragonborn", speed: 30, traits: ["Breath Weapon", "Damage Resistance"] },
  { name: "Dwarf", speed: 30, traits: ["Dwarven Resilience", "Dwarven Toughness"] },
  { name: "Elf", speed: 30, traits: ["Fey Ancestry", "Trance"] },
  { name: "Gnome", speed: 30, traits: ["Gnomish Cunning", "Gnomish Lineage"] },
  { name: "Goliath", speed: 35, traits: ["Giant Ancestry", "Powerful Build"] },
  { name: "Halfling", speed: 30, traits: ["Brave", "Luck"] },
  { name: "Human", speed: 30, traits: ["Resourceful", "Skillful"] },
  { name: "Orc", speed: 30, traits: ["Adrenaline Rush", "Relentless Endurance"] },
  { name: "Tiefling", speed: 30, traits: ["Fiendish Legacy", "Otherworldly Presence"] },
];

export const BACKGROUNDS: { name: string; abilities: Ability[]; skills: string[]; feat: string }[] = [
  { name: "Acolyte", abilities: ["int", "wis", "cha"], skills: ["Insight", "Religion"], feat: "Magic Initiate (Cleric)" },
  { name: "Criminal", abilities: ["dex", "con", "int"], skills: ["Sleight of Hand", "Stealth"], feat: "Alert" },
  { name: "Sage", abilities: ["con", "int", "wis"], skills: ["Arcana", "History"], feat: "Magic Initiate (Wizard)" },
  { name: "Soldier", abilities: ["str", "dex", "con"], skills: ["Athletics", "Intimidation"], feat: "Savage Attacker" },
];

/** Level 0 (cantrips) and level 1 spells per caster class. */
export const SPELLS: Record<string, { cantrips: string[]; level1: string[] }> = {
  Bard: { cantrips: ["Dancing Lights", "Light", "Mage Hand", "Prestidigitation", "Vicious Mockery"],
    level1: ["Charm Person", "Cure Wounds", "Faerie Fire", "Healing Word", "Sleep", "Thunderwave"] },
  Cleric: { cantrips: ["Guidance", "Light", "Sacred Flame", "Spare the Dying", "Thaumaturgy"],
    level1: ["Bless", "Cure Wounds", "Guiding Bolt", "Healing Word", "Sanctuary", "Shield of Faith"] },
  Druid: { cantrips: ["Druidcraft", "Guidance", "Poison Spray", "Produce Flame", "Shillelagh"],
    level1: ["Cure Wounds", "Entangle", "Faerie Fire", "Goodberry", "Healing Word", "Thunderwave"] },
  Paladin: { cantrips: [], level1: ["Bless", "Cure Wounds", "Divine Favor", "Divine Smite", "Heroism", "Shield of Faith"] },
  Ranger: { cantrips: [], level1: ["Cure Wounds", "Entangle", "Fog Cloud", "Goodberry", "Hunter's Mark", "Longstrider"] },
  Sorcerer: { cantrips: ["Acid Splash", "Fire Bolt", "Light", "Mage Hand", "Ray of Frost", "Shocking Grasp"],
    level1: ["Burning Hands", "Chromatic Orb", "Mage Armor", "Magic Missile", "Shield", "Sleep"] },
  Warlock: { cantrips: ["Chill Touch", "Eldritch Blast", "Mage Hand", "Minor Illusion", "Prestidigitation"],
    level1: ["Armor of Agathys", "Charm Person", "Hellish Rebuke", "Hex", "Protection from Evil and Good"] },
  Wizard: { cantrips: ["Fire Bolt", "Light", "Mage Hand", "Minor Illusion", "Prestidigitation", "Ray of Frost"],
    level1: ["Detect Magic", "Feather Fall", "Mage Armor", "Magic Missile", "Shield", "Sleep", "Thunderwave"] },
};

export const getClass = (name: string) => CLASSES.find((c) => c.name === name);
export const profBonus = (level: number) => 2 + Math.floor((level - 1) / 4);
