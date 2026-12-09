// Rules 2014: System Reference Document 5.1 by Wizards of the Coast LLC, licensed under CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode). Class core data, races and the background of the
// SRD 5.1; condition summaries are our own German wording. Generated feature/spell data: src/data/srd51/
// (scripts/gen-srd51.mjs).
import type { Ability } from "../../lib/types";
import type { RulesBackground, RulesClass, RulesSpecies } from "../types";

const ALL_SKILLS = [
  "Acrobatics", "Animal Handling", "Arcana", "Athletics", "Deception", "History", "Insight", "Intimidation",
  "Investigation", "Medicine", "Nature", "Perception", "Performance", "Persuasion", "Religion", "Sleight of Hand",
  "Stealth", "Survival",
];

/** SRD 5.1 classes. Equipment: the first option of each starting-equipment choice. */
export const CLASSES_2014: RulesClass[] = [
  { name: "Barbarian", hitDie: 12, primary: "Strength", saves: ["str", "con"], skillCount: 2,
    skills: ["Animal Handling", "Athletics", "Intimidation", "Nature", "Perception", "Survival"],
    features: ["Rage", "Unarmored Defense"],
    equipment: ["Greataxe", "2 Handaxes", "Explorer's Pack", "4 Javelins"] },
  { name: "Bard", hitDie: 8, primary: "Charisma", saves: ["dex", "cha"], skillCount: 3, skills: ALL_SKILLS,
    features: ["Bardic Inspiration", "Spellcasting"], caster: "cha",
    equipment: ["Rapier", "Diplomat's Pack", "Lute", "Leather Armor", "Dagger"] },
  { name: "Cleric", hitDie: 8, primary: "Wisdom", saves: ["wis", "cha"], skillCount: 2,
    skills: ["History", "Insight", "Medicine", "Persuasion", "Religion"],
    features: ["Spellcasting", "Divine Domain"], caster: "wis",
    equipment: ["Mace", "Scale Mail", "Light Crossbow", "20 Bolts", "Priest's Pack", "Shield", "Holy Symbol"] },
  { name: "Druid", hitDie: 8, primary: "Wisdom", saves: ["int", "wis"], skillCount: 2,
    skills: ["Arcana", "Animal Handling", "Insight", "Medicine", "Nature", "Perception", "Religion", "Survival"],
    features: ["Druidic", "Spellcasting"], caster: "wis",
    equipment: ["Shield", "Scimitar", "Leather Armor", "Explorer's Pack", "Druidic Focus"] },
  { name: "Fighter", hitDie: 10, primary: "Strength oder Dexterity", saves: ["str", "con"], skillCount: 2,
    skills: ["Acrobatics", "Animal Handling", "Athletics", "History", "Insight", "Intimidation", "Perception", "Survival"],
    features: ["Fighting Style", "Second Wind"],
    equipment: ["Chain Mail", "Longsword", "Shield", "Light Crossbow", "20 Bolts", "Dungeoneer's Pack"] },
  { name: "Monk", hitDie: 8, primary: "Dexterity & Wisdom", saves: ["str", "dex"], skillCount: 2,
    skills: ["Acrobatics", "Athletics", "History", "Insight", "Religion", "Stealth"],
    features: ["Unarmored Defense", "Martial Arts"],
    equipment: ["Shortsword", "Dungeoneer's Pack", "10 Darts"] },
  { name: "Paladin", hitDie: 10, primary: "Strength & Charisma", saves: ["wis", "cha"], skillCount: 2,
    skills: ["Athletics", "Insight", "Intimidation", "Medicine", "Persuasion", "Religion"],
    features: ["Divine Sense", "Lay on Hands"], caster: "cha", castingFrom: 2,
    equipment: ["Longsword", "Shield", "5 Javelins", "Priest's Pack", "Chain Mail", "Holy Symbol"] },
  { name: "Ranger", hitDie: 10, primary: "Dexterity & Wisdom", saves: ["str", "dex"], skillCount: 3,
    skills: ["Animal Handling", "Athletics", "Insight", "Investigation", "Nature", "Perception", "Stealth", "Survival"],
    features: ["Favored Enemy", "Natural Explorer"], caster: "wis", castingFrom: 2,
    equipment: ["Scale Mail", "2 Shortswords", "Dungeoneer's Pack", "Longbow", "20 Arrows"] },
  { name: "Rogue", hitDie: 8, primary: "Dexterity", saves: ["dex", "int"], skillCount: 4,
    skills: ["Acrobatics", "Athletics", "Deception", "Insight", "Intimidation", "Investigation", "Perception", "Performance", "Persuasion", "Sleight of Hand", "Stealth"],
    features: ["Expertise", "Sneak Attack", "Thieves' Cant"],
    equipment: ["Rapier", "Shortbow", "20 Arrows", "Burglar's Pack", "Leather Armor", "2 Daggers", "Thieves' Tools"] },
  { name: "Sorcerer", hitDie: 6, primary: "Charisma", saves: ["con", "cha"], skillCount: 2,
    skills: ["Arcana", "Deception", "Insight", "Intimidation", "Persuasion", "Religion"],
    features: ["Spellcasting", "Sorcerous Origin"], caster: "cha",
    equipment: ["Light Crossbow", "20 Bolts", "Component Pouch", "Dungeoneer's Pack", "2 Daggers"] },
  { name: "Warlock", hitDie: 8, primary: "Charisma", saves: ["wis", "cha"], skillCount: 2,
    skills: ["Arcana", "Deception", "History", "Intimidation", "Investigation", "Nature", "Religion"],
    features: ["Otherworldly Patron", "Pact Magic"], caster: "cha",
    equipment: ["Light Crossbow", "20 Bolts", "Component Pouch", "Scholar's Pack", "Leather Armor", "Quarterstaff", "2 Daggers"] },
  { name: "Wizard", hitDie: 6, primary: "Intelligence", saves: ["int", "wis"], skillCount: 2,
    skills: ["Arcana", "History", "Insight", "Investigation", "Medicine", "Religion"],
    features: ["Spellcasting", "Arcane Recovery"], caster: "int",
    equipment: ["Quarterstaff", "Component Pouch", "Scholar's Pack", "Spellbook"] },
];

/** SRD 5.1 starting wealth by class (dice × multiplier gp). */
export const GOLD_2014: Record<string, [count: number, sides: number, mult: number]> = {
  Barbarian: [2, 4, 10], Bard: [5, 4, 10], Cleric: [5, 4, 10], Druid: [2, 4, 10], Fighter: [5, 4, 10], Monk: [5, 4, 1],
  Paladin: [5, 4, 10], Ranger: [5, 4, 10], Rogue: [4, 4, 10], Sorcerer: [3, 4, 10], Warlock: [4, 4, 10], Wizard: [4, 4, 10],
};

/** SRD 5.1 subclass level per class (others: 3). */
export const SUBCLASS_LEVEL_2014: Record<string, number> = { Cleric: 1, Sorcerer: 1, Warlock: 1, Druid: 2, Wizard: 2 };

/** SRD 5.1 races; a race with an SRD subrace is offered as that subrace (base traits included). */
export const RACES_2014: RulesSpecies[] = [
  { name: "Hill Dwarf", base: "Dwarf", speed: 25, asi: { con: 2, wis: 1 }, hpPerLevel: 1,
    traits: ["Darkvision", "Dwarven Resilience", "Dwarven Combat Training", "Tool Proficiency", "Stonecunning", "Dwarven Toughness"] },
  { name: "High Elf", base: "Elf", speed: 30, asi: { dex: 2, int: 1 }, skills: ["Perception"],
    traits: ["Darkvision", "Keen Senses", "Fey Ancestry", "Trance", "Elf Weapon Training", "Cantrip", "Extra Language"] },
  { name: "Lightfoot Halfling", base: "Halfling", speed: 25, asi: { dex: 2, cha: 1 },
    traits: ["Lucky", "Brave", "Halfling Nimbleness", "Naturally Stealthy"] },
  { name: "Human", speed: 30, asi: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, traits: ["Extra Language"] },
  { name: "Dragonborn", speed: 30, asi: { str: 2, cha: 1 }, traits: ["Draconic Ancestry", "Breath Weapon", "Damage Resistance"] },
  { name: "Rock Gnome", base: "Gnome", speed: 25, asi: { int: 2, con: 1 },
    traits: ["Darkvision", "Gnome Cunning", "Artificer's Lore", "Tinker"] },
  { name: "Half-Elf", speed: 30, asi: { cha: 2 }, asiChoice: { count: 2, amount: 1, exclude: ["cha"] }, skillChoice: 2,
    traits: ["Darkvision", "Fey Ancestry", "Skill Versatility"] },
  { name: "Half-Orc", speed: 30, asi: { str: 2, con: 1 }, skills: ["Intimidation"],
    traits: ["Darkvision", "Menacing", "Relentless Endurance", "Savage Attacks"] },
  { name: "Tiefling", speed: 30, asi: { int: 1, cha: 2 }, traits: ["Darkvision", "Hellish Resistance", "Infernal Legacy"] },
];

/** SRD 5.1 contains a single background (Acolyte); a custom background names itself and picks two skills. */
export const BACKGROUNDS_2014: RulesBackground[] = [
  { name: "Acolyte", abilities: [], skills: ["Insight", "Religion"], feat: "" },
];
export const CUSTOM_BACKGROUND: RulesBackground = { name: "Eigener Hintergrund", abilities: [], skills: [], feat: "", custom: true };

/** SRD 5.1 conditions (short German summaries, own wording). */
export const CONDITIONS_2014 = [
  ["Blinded", "Sieht nichts; Angriffe mit Disadvantage, Angriffe gegen dich mit Advantage."],
  ["Charmed", "Greift den Bezauberer nicht an; er hat Advantage auf soziale Checks gegen dich."],
  ["Deafened", "Hört nichts; Checks, die Hören brauchen, scheitern."],
  ["Exhaustion", "1: Disadvantage auf Ability Checks · 2: Speed halbiert · 3: Disadvantage auf Angriffe und Saves · 4: HP-Maximum halbiert · 5: Speed 0 · 6: Tod."],
  ["Frightened", "Disadvantage auf Checks und Angriffe, solange die Quelle sichtbar ist; nicht freiwillig näher heran."],
  ["Grappled", "Speed 0; endet, wenn der Greifer Incapacitated ist oder weggestoßen wird."],
  ["Incapacitated", "Keine Actions und keine Reactions."],
  ["Invisible", "Unsichtbar: eigene Angriffe mit Advantage, Angriffe gegen dich mit Disadvantage."],
  ["Paralyzed", "Incapacitated, kann sich nicht bewegen oder sprechen; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits."],
  ["Petrified", "Versteinert: Incapacitated, Resistance gegen allen Schaden, immun gegen Gift und Krankheit."],
  ["Poisoned", "Disadvantage auf Attack Rolls und Ability Checks."],
  ["Prone", "Liegend: Disadvantage auf Angriffe; Nahangriffe gegen dich mit Advantage, Fernangriffe mit Disadvantage."],
  ["Restrained", "Speed 0; Disadvantage auf Angriffe und Dex Saves; Angriffe gegen dich mit Advantage."],
  ["Stunned", "Incapacitated, kann sich nicht bewegen; Str/Dex Saves scheitern; Angriffe gegen dich mit Advantage."],
  ["Unconscious", "Bewusstlos und Prone; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits."],
].map(([name, summary]) => ({ name, summary }));

/** SRD 5.1 spells known (Bard, Ranger, Sorcerer, Warlock) per level 1..20. */
export const KNOWN_2014: Record<string, number[]> = {
  Bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  Ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  Sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  Warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
};
/** Prepared casters: ability + level (Paladin: half level), minimum 1. */
export const PREPARED_ABILITY_2014: Record<string, Ability> = { Cleric: "wis", Druid: "wis", Wizard: "int", Paladin: "cha" };
