// SRD 5.1 pp. 56–58 and SRD 5.2.1 pp. 24–26, individual class tables (CC BY 4.0).
import { tr } from "../i18n/locale";
import { mod, type Abilities } from "../lib/types";
import { profBonus } from "../data/srd";
import { advanceClass, classCasting, entryTraining, hitDicePools, spellPools, totalLevel,
  type AdvancementPolicy, type ClassLevel } from "./multiclass";
import { masteryCount } from "./weaponMastery";
import type { RulesEngine } from "./types";

/** The class being advanced owns the feature, learning and training limits.
 * Only character-wide benefits use the combined level. No starting package or saves. */
export function classStep(rules: RulesEngine, tracks: readonly ClassLevel[], target: string,
  abilities: Abilities, policy: AdvancementPolicy) {
  const next = advanceClass(tracks, target, abilities, policy);
  const level = totalLevel(next);
  const classLevel = next.find(t => t.className === target)!.level;
  const entry = classLevel === 1;
  const cls = rules.getClass(target)!;
  const training = entry ? entryTraining(rules.id, target) : undefined;
  const casting = (scores: Abilities) => classCasting(rules, next, scores).find(row => row.className === target);
  const expertise = rules.expertiseCount(target, classLevel);
  const masteries = masteryCount(rules.id, target, classLevel);
  return {
    next, level, classLevel, entry, training, proficiencyBonus: profBonus(level),
    hitDie: cls.hitDie, dice: hitDicePools(rules, next), slots: spellPools(rules, next),
    casting, spellbookAdditions: target === "Wizard" ? (entry ? 6 : 2) : 0,
    subclassDue: classLevel === rules.subclassLevel(target),
    asi: rules.asiLevels(target).includes(classLevel),
    epicBoon: rules.epicBoonLevel(target) === classLevel,
    newExpertise: expertise - (entry ? 0 : rules.expertiseCount(target, classLevel - 1)),
    newMasteries: masteries - (entry ? 0 : masteryCount(rules.id, target, classLevel - 1)),
    features: (subclass?: string) => rules.featuresFor(target, classLevel, subclass).filter(f => f.level === classLevel),
    hpGain(species: string, newCon: number, subclass?: string, die = cls.hitDie / 2 + 1) {
      if (!Number.isInteger(die) || die < 1 || die > cls.hitDie) throw new Error(tr("Ungültiger TP-Wurf.", "Invalid HP roll."));
      const con = mod(newCon);
      const retroactive = (con - mod(abilities.con)) * (level - 1);
      const tough = rules.getSpecies(species)?.hpPerLevel ?? 0;
      const draconic = target === "Sorcerer" && subclass === (rules.id === "5e-2014" ? "Draconic Bloodline" : "Draconic Sorcery");
      const unlock = rules.subclassLevel(target);
      const resilience = !draconic || classLevel < unlock ? 0 : classLevel === unlock ? classLevel : 1;
      return Math.max(1, die + con) + retroactive + tough + resilience;
    },
  };
}
