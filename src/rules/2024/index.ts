import { tr } from "../../i18n/locale";
// Rules 2024: System Reference Document 5.2 by Wizards of the Coast LLC, licensed under CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode). Wraps the SRD 5.2 data the app was built on
// (src/data/srd.ts, progression.ts, spells.json); condition summaries are our own German wording.
import { ALL_SPELLS, getSpell } from "../../data/spellDetails";
import {
  SUBCLASS_LEVEL, expertiseCount, featuresFor, isClassFeatureName, spellSlots, subclassOf,
} from "../../data/progression";
import { BACKGROUNDS, CLASSES, SPECIES, getClass } from "../../data/srd";
import { mod, type Abilities } from "../../lib/types";
import { armorFromEquipment, bardicDie, cantripsAt, clampLevel } from "../common";
import type { D20Kind, RulesEngine, RulesSpecies } from "../types";

const FULL_PREP = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const HALF_PREP = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
/** SRD 5.2 class tables: prepared spells (level 1+) per character level. */
const PREPARED: Record<string, number[]> = {
  Bard: FULL_PREP, Cleric: FULL_PREP, Druid: FULL_PREP,
  Sorcerer: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  Warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  Wizard: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
  Paladin: HALF_PREP, Ranger: HALF_PREP,
};
/** SRD 5.2 starting-gold alternative (instead of the equipment package). */
const CLASS_GOLD: Record<string, number> = {
  Barbarian: 75, Bard: 90, Cleric: 110, Druid: 50, Fighter: 155, Monk: 50,
  Paladin: 150, Ranger: 150, Rogue: 100, Sorcerer: 50, Warlock: 100, Wizard: 55,
};

const species: RulesSpecies[] = SPECIES.map((s) => ({
  ...s,
  ...(s.name === "Human" ? { skillChoice: 1 } : {}),
  ...(s.name === "Dwarf" ? { hpPerLevel: 1 } : {}),
}));

const isDraconic = (className: string, subclass: string | undefined, level: number) =>
  className === "Sorcerer" && subclass === "Draconic Sorcery" && level >= SUBCLASS_LEVEL;

/** SRD 5.2 conditions (short German summaries, own wording). */
const CONDITIONS = [
  ["Blinded", "Sieht nichts; Angriffe mit Disadvantage, Angriffe gegen dich mit Advantage."],
  ["Charmed", "Greift den Bezauberer nicht an; er hat Advantage auf soziale Checks gegen dich."],
  ["Deafened", "Hört nichts; Checks, die Hören brauchen, scheitern."],
  ["Exhaustion", "Stufen 1–6: −2 pro Stufe auf alle d20-Tests, −5 ft Speed pro Stufe; Stufe 6 = Tod."],
  ["Frightened", "Disadvantage auf Checks und Angriffe, solange die Quelle sichtbar ist; nicht näher heran."],
  ["Grappled", "Speed 0; Disadvantage auf Angriffe gegen andere als den Greifer; kann mitgezogen werden."],
  ["Incapacitated", "Keine Actions, Bonus Actions oder Reactions; Concentration endet; Disadvantage auf Initiative."],
  ["Invisible", "Unsichtbar: Advantage auf Initiative und Angriffe, Angriffe gegen dich mit Disadvantage."],
  ["Paralyzed", "Incapacitated, Speed 0; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits."],
  ["Petrified", "Versteinert: Incapacitated, Resistance gegen allen Schaden, Immunität gegen Poisoned."],
  ["Poisoned", "Disadvantage auf Attack Rolls und Ability Checks."],
  ["Prone", "Liegend: Disadvantage auf Angriffe; Nahangriffe gegen dich mit Advantage, Fernangriffe mit Disadvantage."],
  ["Restrained", "Speed 0; Disadvantage auf Angriffe und Dex Saves; Angriffe gegen dich mit Advantage."],
  ["Stunned", "Incapacitated; Str/Dex Saves scheitern; Angriffe gegen dich mit Advantage."],
  ["Unconscious", "Bewusstlos und Prone; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits."],
].map(([name, summary]) => ({ name, summary }));

export const rules2024: RulesEngine = {
  id: "5e-2024",
  get label() { return tr("Regeln 2024 (SRD 5.2)", "Rules 2024 (SRD 5.2)"); },
  short: "2024",
  srd: "SRD 5.2",
  speciesLabel: "Spezies",
  abilityBonusSource: "background",
  originFeat: true,
  weaponMastery: true,
  inspirationLabel: "Heroic Inspiration",
  sources: { core: "xphb", monsters: "xmm", items: "xdmg" },

  classes: CLASSES,
  species,
  backgrounds: BACKGROUNDS,
  feats: [
    { name: "Alert", summary: "Origin Feat: Proficiency Bonus auf Initiative, Initiative tauschen." },
    { name: "Magic Initiate", summary: "Origin Feat: zwei Cantrips und ein Level-1-Zauber einer Liste." },
    { name: "Savage Attacker", summary: "Origin Feat: Waffenschaden einmal pro Zug zweimal würfeln." },
    { name: "Skilled", summary: "Origin Feat: drei Skills oder Tools nach Wahl." },
    { name: "Grappler", summary: "General Feat (ab Level 4): +1 Str/Dex, Vorteile beim Greifen.", prerequisite: "Level 4+, Str oder Dex 13+" },
  ],
  conditions: CONDITIONS,
  spells: ALL_SPELLS,

  getClass,
  getSpecies: (name) => species.find((s) => s.name === name),
  getBackground: (name) => BACKGROUNDS.find((b) => b.name === name),
  getSpell,
  classSpells: (className, level) => ALL_SPELLS.filter((s) => s.classes.includes(className) && (level === undefined || s.level === level)),

  subclassLevel: () => SUBCLASS_LEVEL,
  subclassOf,
  featuresFor,
  isClassFeatureName,
  asiLevels: (className) => (className === "Fighter" ? [4, 6, 8, 12, 14, 16]
    : className === "Rogue" ? [4, 8, 10, 12, 16] : [4, 8, 12, 16]),
  epicBoonLevel: () => 19,

  spellSlots,
  cantrips: cantripsAt,
  spellCount: (className, level) => ({ count: PREPARED[className]?.[clampLevel(level) - 1] ?? 0, kind: "prepared" }),
  expertiseCount,

  maxHitPoints(className, level, con, speciesName, subclass) {
    const cls = getClass(className);
    if (!cls) return 0;
    const conMod = mod(con);
    return Math.max(1, cls.hitDie + conMod)
      + (level - 1) * Math.max(1, cls.hitDie / 2 + 1 + conMod)
      + (speciesName === "Dwarf" ? level : 0)
      + (isDraconic(className, subclass, level) ? level : 0);
  },
  armorClass(equipment, abilities: Abilities, className, level, subclass) {
    return armorFromEquipment(equipment, abilities, (dex, shield) => {
      if (className === "Barbarian") return 10 + dex + mod(abilities.con) + shield;
      if (className === "Monk" && !shield) return 10 + dex + mod(abilities.wis);
      if (isDraconic(className, subclass, level)) return 10 + dex + mod(abilities.cha) + shield;
      return undefined;
    });
  },

  // SRD 5.2: each Exhaustion level gives −2 on every D20 Test and −5 ft Speed; level 6 is death.
  exhaustionD20: (_kind: D20Kind, level) => {
    const l = Math.max(0, Math.min(6, level));
    return { bonus: -2 * l, disadvantage: false, notes: l ? [`−${2 * l} Exhaustion`] : [] };
  },
  exhaustionSpeed: (speed, level) => Math.max(0, speed - 5 * Math.max(0, Math.min(6, level))),
  exhaustionMaxHp: (maxHp) => maxHp,
  exhaustionText: "−2 auf d20-Tests, −5 ft Speed pro Stufe",
  longRestHitDice: (level) => level,

  startingGold: (className) => ({ fixed: CLASS_GOLD[className] ?? 0, count: 5, sides: 4, mult: 10 }),
  bardicDie,
};
