// Common interface of the rules engines (src/rules/2014 = SRD 5.1, src/rules/2024 = SRD 5.2).
// Everything that differs between the two rules versions goes through a RulesEngine, so builder,
// sheet, level-up and dice never branch on the version themselves.
import type { SpellDetail } from "../data/spellDetails";
import type { Abilities, Ability } from "../lib/types";

export type Ruleset = "5e-2014" | "5e-2024";

export interface RulesClass {
  name: string;
  hitDie: number;
  primary: string;
  saves: Ability[];
  skills: string[];
  skillCount: number;
  /** Level-1 feature names (shown on the class card, written to the character). */
  features: string[];
  caster?: Ability;
  /** First character level with spellcasting (2014 Paladin/Ranger: 2). */
  castingFrom?: number;
  equipment: string[];
}

export interface RulesSpecies {
  name: string;
  /** 2014 subrace: the parent race ("Dwarf" for "Hill Dwarf"). */
  base?: string;
  speed: number;
  traits: string[];
  /** Fixed ability score increases (2014 races). */
  asi?: Partial<Abilities>;
  /** Free +1 increases to pick (2014 Half-Elf: two, not Charisma). */
  asiChoice?: { count: number; amount: number; exclude?: Ability[] };
  /** Skill proficiencies the species grants outright (2014 Elf: Perception). */
  skills?: string[];
  /** Skills of free choice (2024 Human: 1, 2014 Half-Elf: 2). */
  skillChoice?: number;
  /** Extra Hit Points per level (Dwarven Toughness). */
  hpPerLevel?: number;
}

export interface RulesBackground {
  name: string;
  /** 2024: the three abilities the +2/+1 (or +1/+1/+1) may go to; 2014: empty. */
  abilities: Ability[];
  skills: string[];
  /** 2024 origin feat; "" in 2014. */
  feat: string;
  /** 2014 custom background: the player names it and picks two skills. */
  custom?: boolean;
}

export interface Feature { level: number; name: string; summary: string; subclass?: boolean }

export interface SlotRow { key: string; label: string; spellLevel: number; total: number }

export type D20Kind = "check" | "skill" | "initiative" | "save" | "attack" | "deathsave";

/** How a condition changes one d20 roll: a flat bonus/penalty and/or Disadvantage. */
export interface D20Effect { bonus: number; disadvantage: boolean; notes: string[] }

export interface SpellCount {
  /** Leveled spells the character may have ready (prepared or known). */
  count: number;
  kind: "prepared" | "known";
}

export interface RulesEngine {
  id: Ruleset;
  /** "Regeln 2014 (SRD 5.1)" / "Regeln 2024 (SRD 5.2)" */
  label: string;
  short: string;
  srd: "SRD 5.1" | "SRD 5.2";
  /** German label of the "race/species" step and field. */
  speciesLabel: "Volk" | "Spezies";
  /** Where the ability score increases come from. */
  abilityBonusSource: "species" | "background";
  /** Background grants an origin feat at level 1 (2024). */
  originFeat: boolean;
  /** Weapon Mastery exists (2024). */
  weaponMastery: boolean;
  /** "Inspiration" (2014, granted by the DM) or "Heroic Inspiration" (2024). */
  inspirationLabel: string;
  /** 5e.tools source abbreviations of this version (core books), for filtered links. */
  sources: { core: string; monsters: string; items: string };

  classes: RulesClass[];
  species: RulesSpecies[];
  backgrounds: RulesBackground[];
  feats: { name: string; summary: string; prerequisite?: string }[];
  conditions: { name: string; summary: string }[];
  spells: SpellDetail[];

  getClass(name: string): RulesClass | undefined;
  getSpecies(name: string): RulesSpecies | undefined;
  getBackground(name: string): RulesBackground | undefined;
  getSpell(name: string): SpellDetail | undefined;
  classSpells(className: string, level?: number): SpellDetail[];

  subclassLevel(className: string): number;
  /** The SRD subclass of a class (one per class in both SRDs). */
  subclassOf(className: string): string | undefined;
  featuresFor(className: string, level: number, subclass?: string): Feature[];
  isClassFeatureName(className: string, name: string): boolean;
  /** Levels with an Ability Score Improvement (or a feat if allowed). */
  asiLevels(className: string): number[];
  /** 2024: Epic Boon level (19); 2014: none. */
  epicBoonLevel(className: string): number | undefined;

  spellSlots(className: string, level: number): SlotRow[];
  cantrips(className: string, level: number): number;
  spellCount(className: string, level: number, abilities: Abilities): SpellCount;
  expertiseCount(className: string, level: number): number;

  maxHitPoints(className: string, level: number, con: number, species: string, subclass?: string): number;
  armorClass(equipment: string[], abilities: Abilities, className: string, level: number, subclass?: string): number;

  /** Effect of the Exhaustion level on a d20 roll of this kind. */
  exhaustionD20(kind: D20Kind, level: number): D20Effect;
  exhaustionSpeed(baseSpeed: number, level: number): number;
  exhaustionMaxHp(maxHp: number, level: number): number;
  /** One line describing the Exhaustion rule of this version (for the sheet). */
  exhaustionText: string;
  /** Hit Dice regained on a Long Rest. */
  longRestHitDice(level: number): number;

  /** Starting gold instead of the equipment package: fixed amount and the dice for "roll". */
  startingGold(className: string): { fixed: number; count: number; sides: number; mult: number };
  bardicDie(level: number): number;
}
