import { tr } from "../../i18n/locale";
// Rules 2014: System Reference Document 5.1 by Wizards of the Coast LLC, licensed under CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode). Loaded lazily (src/rules/index.ts) because of the
// spell data. Spell class lists: 5e-bits/5e-database (MIT); texts: Open5e document srd-2014.
import type { SpellDetail } from "../../data/spellDetails";
import spellData from "../../data/srd51/spells.json";
import featureData from "../../data/srd51/features.json";
import featData from "../../data/srd51/feats.json";
import { mod, type Abilities } from "../../lib/types";
import {
  FULL_CASTERS, FULL_SLOTS, HALF_CASTERS, armorFromEquipment, bardicDie, cantripsAt, clampLevel, pactSlots, slotRows,
} from "../common";
import { hunterGroups } from "../rangerHunter";
import type { D20Kind, Feature, RulesEngine } from "../types";
import {
  BACKGROUNDS_2014, CLASSES_2014, CONDITIONS_2014, GOLD_2014, KNOWN_2014, PREPARED_ABILITY_2014,
  RACES_2014, SUBCLASS_LEVEL_2014,
} from "./data";

type Row = [number, string, string];
const FEATURES = featureData as unknown as Record<string, { rows: Row[]; subclass?: { name: string; rows: Row[] } }>;
const SPELLS = spellData as SpellDetail[];
const SPELL_BY_NAME = new Map(SPELLS.map((s) => [s.name, s]));

const subclassLevel = (className: string) => SUBCLASS_LEVEL_2014[className] ?? 3;
const asiLevels = (className: string) => (className === "Fighter" ? [4, 6, 8, 12, 14, 16, 19]
  : className === "Rogue" ? [4, 8, 10, 12, 16, 19] : [4, 8, 12, 16, 19]);
const toFeatures = (rows: Row[], subclass = false): Feature[] =>
  rows.map(([level, name, summary]) => ({ level, name, summary, subclass }));
const ASI_TEXT = "Ein Attribut um 2 oder zwei Attribute um 1 erhöhen (max. 20) – oder ein Feat, falls erlaubt.";

const isDraconic = (className: string, subclass: string | undefined) =>
  className === "Sorcerer" && subclass === FEATURES.Sorcerer?.subclass?.name;

/** SRD 5.1 Exhaustion: cumulative effects per level. */
function exhaustionD20(kind: D20Kind, level: number) {
  const l = Math.max(0, Math.min(6, level));
  const checkKinds: D20Kind[] = ["check", "skill", "initiative"];
  const dis = (checkKinds.includes(kind) && l >= 1) || ((kind === "attack" || kind === "save" || kind === "deathsave") && l >= 3);
  return { bonus: 0, disadvantage: dis, notes: dis ? [`Disadvantage (Exhaustion ${l})`] : [] };
}

export const rules2014: RulesEngine = {
  id: "5e-2014",
  get label() { return tr("Regeln 2014 (SRD 5.1)", "Rules 2014 (SRD 5.1)"); },
  short: "2014",
  srd: "SRD 5.1",
  speciesLabel: "Volk",
  abilityBonusSource: "species",
  originFeat: false,
  weaponMastery: false,
  inspirationLabel: "Inspiration",
  sources: { core: "phb", monsters: "mm", items: "dmg" },

  classes: CLASSES_2014,
  species: RACES_2014,
  backgrounds: BACKGROUNDS_2014,
  feats: featData as { name: string; summary: string; prerequisite?: string }[],
  conditions: CONDITIONS_2014,
  spells: SPELLS,

  getClass: (name) => CLASSES_2014.find((c) => c.name === name),
  getSpecies: (name) => RACES_2014.find((s) => s.name === name),
  getBackground: (name) => BACKGROUNDS_2014.find((b) => b.name === name),
  getSpell: (name) => SPELL_BY_NAME.get(name),
  classSpells: (className, level) => SPELLS.filter((s) => s.classes.includes(className) && (level === undefined || s.level === level)),

  subclassLevel,
  subclassOf: (className) => FEATURES[className]?.subclass?.name,
  featuresFor(className, level, subclass) {
    const data = FEATURES[className];
    if (!data) return [];
    const groups = hunterGroups({ ruleset: "5e-2014", className, level, subclass });
    const sub = data.subclass && data.subclass.name === subclass ? toFeatures(data.subclass.rows, true).map(feature => {
      const group = groups.find(g => g.label === feature.name);
      return group ? { ...feature, summary: "Wähle dauerhaft: " + group.options.join(", ") + "." } : feature;
    }) : [];
    const asi = asiLevels(className).map((l) => ({ level: l, name: "Ability Score Improvement", summary: ASI_TEXT }));
    return [...toFeatures(data.rows), ...asi, ...sub].filter((f) => f.level <= level).sort((a, b) => a.level - b.level);
  },
  isClassFeatureName: (className, name) =>
    name === "Ability Score Improvement" || (FEATURES[className]?.rows ?? []).some(([, n]) => n === name),
  asiLevels,
  epicBoonLevel: () => undefined,

  spellSlots(className, level) {
    const lvl = clampLevel(level);
    if (className === "Warlock") return pactSlots(lvl);
    if (FULL_CASTERS.includes(className)) return slotRows(FULL_SLOTS[lvl - 1]);
    // SRD 5.1 half casters (Paladin, Ranger) start casting at level 2: full table at half the level, rounded up.
    if (HALF_CASTERS.includes(className)) return lvl < 2 ? [] : slotRows(FULL_SLOTS[Math.ceil(lvl / 2) - 1]);
    return [];
  },
  cantrips: cantripsAt,
  spellCount(className, level, abilities: Abilities) {
    const lvl = clampLevel(level);
    const known = KNOWN_2014[className];
    if (known) return { count: known[lvl - 1], kind: "known" };
    const ability = PREPARED_ABILITY_2014[className];
    if (!ability) return { count: 0, kind: "prepared" };
    if (className === "Paladin") return { count: lvl < 2 ? 0 : Math.max(1, Math.floor(lvl / 2) + mod(abilities[ability])), kind: "prepared" };
    return { count: Math.max(1, lvl + mod(abilities[ability])), kind: "prepared" };
  },
  expertiseCount: (className, level) =>
    className === "Rogue" ? (level >= 6 ? 4 : 2) : className === "Bard" ? (level >= 10 ? 4 : level >= 3 ? 2 : 0) : 0,

  maxHitPoints(className, level, con, speciesName, subclass) {
    const cls = CLASSES_2014.find((c) => c.name === className);
    if (!cls) return 0;
    const conMod = mod(con);
    const race = RACES_2014.find((r) => r.name === speciesName);
    return Math.max(1, cls.hitDie + conMod)
      + (level - 1) * Math.max(1, cls.hitDie / 2 + 1 + conMod)
      + (race?.hpPerLevel ?? 0) * level
      // Draconic Resilience (Draconic Bloodline, chosen at level 1): +1 HP per Sorcerer level.
      + (isDraconic(className, subclass) && level >= subclassLevel(className) ? level : 0);
  },
  armorClass(equipment, abilities, className, level, subclass) {
    return armorFromEquipment(equipment, abilities, (dex, shield) => {
      if (className === "Barbarian") return 10 + dex + mod(abilities.con) + shield;
      if (className === "Monk" && !shield) return 10 + dex + mod(abilities.wis);
      // Draconic Resilience: 13 + Dex without armor.
      if (isDraconic(className, subclass) && level >= subclassLevel(className)) return 13 + dex + shield;
      return undefined;
    });
  },

  exhaustionD20,
  exhaustionSpeed: (speed, level) => (level >= 5 ? 0 : level >= 2 ? Math.floor(speed / 2) : speed),
  exhaustionMaxHp: (maxHp, level) => (level >= 4 ? Math.max(1, Math.floor(maxHp / 2)) : maxHp),
  exhaustionText: "1: Disadv. auf Checks · 2: Speed halb · 3: Disadv. auf Angriffe/Saves · 4: HP-Max halb · 5: Speed 0",
  // SRD 5.1: a Long Rest restores up to half the total Hit Dice (minimum 1).
  longRestHitDice: (level) => Math.max(1, Math.floor(level / 2)),

  startingGold(className) {
    const [count, sides, mult] = GOLD_2014[className] ?? [4, 4, 10];
    return { fixed: Math.round(count * (sides + 1) / 2) * mult, count, sides, mult };
  },
  bardicDie,
};
