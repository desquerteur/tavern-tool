// Feats and class options from the System Reference Document 5.2 by Wizards of the Coast LLC, licensed under
// CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/legalcode). Names are SRD terms; the one-line
// summaries are our own German wording and do not replace the full rules text.
import type { Ability } from "../lib/types";

export type FeatCategory = "origin" | "general" | "fighting-style" | "epic-boon";

export interface Feat {
  name: string;
  category: FeatCategory;
  summary: string;
  /** Minimum character level (General 4, Epic Boon 19). */
  minLevel?: number;
  /** At least one of these abilities must be 13 or higher. */
  ability13?: Ability[];
  /** May be taken more than once. */
  repeatable?: boolean;
  /** +1 to one of these abilities, up to `max`. */
  asi?: { abilities: Ability[]; max: number };
}

const ALL: Ability[] = ["str", "dex", "con", "int", "wis", "cha"];

export const FEATS: Feat[] = [
  // Origin feats
  { name: "Alert", category: "origin", summary: "Proficiency Bonus auf Initiative; Initiative mit einem Verbündeten tauschen." },
  { name: "Magic Initiate", category: "origin", repeatable: true,
    summary: "Zwei Cantrips und ein Level-1-Zauber aus der Cleric-, Druid- oder Wizard-Liste." },
  { name: "Savage Attacker", category: "origin", summary: "Einmal pro Zug den Waffenschaden zweimal würfeln und das bessere Ergebnis nehmen." },
  { name: "Skilled", category: "origin", repeatable: true, summary: "Proficiency in drei Skills oder Werkzeugen deiner Wahl." },
  // General feats
  { name: "Grappler", category: "general", minLevel: 4, ability13: ["str", "dex"], asi: { abilities: ["str", "dex"], max: 20 },
    summary: "Schlag und Packen in einem; Advantage gegen gepackte Ziele; sie zu ziehen kostet keine Extra-Bewegung." },
  // Fighting Style feats (only with the Fighting Style feature)
  { name: "Archery", category: "fighting-style", summary: "+2 auf Angriffe mit Fernkampfwaffen." },
  { name: "Defense", category: "fighting-style", summary: "+1 AC, solange du Rüstung trägst." },
  { name: "Great Weapon Fighting", category: "fighting-style",
    summary: "Bei zweihändigen Nahkampfwaffen zählen 1 und 2 auf Schadenswürfeln als 3." },
  { name: "Two-Weapon Fighting", category: "fighting-style", summary: "Attributsmodifikator auch auf den Schaden des Zusatzangriffs." },
  // Epic Boon feats (level 19+)
  { name: "Boon of Combat Prowess", category: "epic-boon", minLevel: 19, asi: { abilities: ALL, max: 30 },
    summary: "Einmal pro Zug einen verfehlten Angriff in einen Treffer verwandeln." },
  { name: "Boon of Dimensional Travel", category: "epic-boon", minLevel: 19, asi: { abilities: ALL, max: 30 },
    summary: "Nach einer Attack- oder Magic-Action bis zu 30 ft teleportieren." },
  { name: "Boon of Fate", category: "epic-boon", minLevel: 19, asi: { abilities: ALL, max: 30 },
    summary: "2d4 zu oder von einem d20-Test in Sichtweite addieren oder abziehen." },
  { name: "Boon of Irresistible Offense", category: "epic-boon", minLevel: 19, asi: { abilities: ["str", "dex"], max: 30 },
    summary: "Waffenschaden ignoriert Resistance; eine natürliche 20 macht zusätzlichen Schaden." },
  { name: "Boon of Spell Recall", category: "epic-boon", minLevel: 19, asi: { abilities: ["int", "wis", "cha"], max: 30 },
    summary: "Einmal pro Long Rest einen Zauber bis Level 4 ohne Slot wirken." },
  { name: "Boon of the Night Spirit", category: "epic-boon", minLevel: 19, asi: { abilities: ALL, max: 30 },
    summary: "In Dämmerlicht und Dunkelheit unsichtbar werden; Resistance gegen fast alle Schadensarten im Dunkeln." },
  { name: "Boon of Truesight", category: "epic-boon", minLevel: 19, asi: { abilities: ALL, max: 30 },
    summary: "Truesight auf 60 ft." },
];

export const CATEGORY_LABELS: Record<FeatCategory, string> = {
  origin: "Origin Feat", general: "General Feat", "fighting-style": "Fighting Style", "epic-boon": "Epic Boon",
};

/** Class-specific alternatives to a Fighting Style feat (SRD 5.2). */
export const STYLE_ALTERNATIVES: Record<string, { name: string; summary: string }> = {
  Paladin: { name: "Blessed Warrior", summary: "Zwei Cleric-Cantrips, die als Paladin-Zauber zählen." },
  Ranger: { name: "Druidic Warrior", summary: "Zwei Druid-Cantrips, die als Ranger-Zauber zählen." },
};

/** Metamagic options (SRD 5.2). */
export const METAMAGIC: { name: string; summary: string }[] = [
  { name: "Careful Spell", summary: "Verbündete bestehen den Rettungswurf gegen deinen Zauber automatisch." },
  { name: "Distant Spell", summary: "Doppelte Reichweite, Berührung wird zu 30 ft." },
  { name: "Empowered Spell", summary: "Einige Schadenswürfel neu würfeln." },
  { name: "Extended Spell", summary: "Doppelte Wirkungsdauer, Advantage auf Concentration." },
  { name: "Heightened Spell", summary: "Ein Ziel hat Disadvantage auf den Rettungswurf." },
  { name: "Quickened Spell", summary: "Wirkzeit Action wird zur Bonus Action." },
  { name: "Seeking Spell", summary: "Einen verfehlten Zauberangriff neu würfeln." },
  { name: "Subtle Spell", summary: "Ohne verbale, somatische und materielle Komponenten wirken." },
  { name: "Transmuted Spell", summary: "Schadensart eines Zaubers gegen eine andere tauschen." },
  { name: "Twinned Spell", summary: "Ein Zauber mit einem Ziel trifft ein zweites Ziel." },
];

/** Metamagic options known at a Sorcerer level. */
export const metamagicCount = (level: number) => (level >= 17 ? 6 : level >= 10 ? 4 : level >= 2 ? 2 : 0);

/** Eldritch Invocations known at a Warlock level (SRD 5.2 table). */
export const invocationCount = (level: number) =>
  level >= 18 ? 10 : level >= 15 ? 9 : level >= 12 ? 8 : level >= 9 ? 7 : level >= 7 ? 6 : level >= 5 ? 5 : level >= 2 ? 3 : level >= 1 ? 1 : 0;
