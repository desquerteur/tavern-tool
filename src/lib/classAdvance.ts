import { tr } from "../i18n/locale";
import { skilledTraining } from "../rules/skilled";
import { SKILLS } from "../data/srd";
import { classStep } from "../rules/classStep";
import { classLevels, nextProgression, projectClass, spellPools, type AdvancementPolicy } from "../rules/multiclass";
import type { RulesEngine } from "../rules/types";
import type { Character, SecondaryClass } from "./types";

// SRD 5.1 and 5.2.1, Musical Instruments. This grants proficiency, not an inventory item.
export const INSTRUMENTS = ["Bagpipes", "Drum", "Dulcimer", "Flute", "Horn", "Lute", "Lyre", "Pan Flute", "Shawm", "Viol"];
export interface EntryPicks { skill?: string; instrument?: string }

/** Use an empty class record for the first step, never a level-1 starter template.
 * In particular, a new track has no spellbook, subclass, expertise or mastery picks. */
function emptyClass(c: Character, className: string): Character {
  const { ownerId, name, ruleset, species, background, abilities, maxHp, currentHp, tempHp,
    ac, speed, skillProficiencies, savingThrows, equipment, items, notes, pendingLevelUp } = c;
  return { ownerId, name, ruleset, species, background, abilities, maxHp, currentHp, tempHp,
    ac, speed, skillProficiencies, savingThrows, equipment, items, notes, pendingLevelUp,
    className, level: 0, spells: [], features: [] };
}

const classKeys = ["subclass", "spells", "features", "expertise", "preparedSpells", "savantSpells",
  "loreSpells", "weaponMasteries", "hunterChoices", "landTerrain", "landBonusCantrip"] as const;

export function classAdvance(rules: RulesEngine, root: Character, target: string, policy: AdvancementPolicy) {
  const tracks = classLevels(root);
  const step = classStep(rules, tracks, target, root.abilities, policy);
  const mixed = step.next.length > 1;
  if (mixed && root.pendingEdit) throw new Error(tr("Klär zuerst den offenen Änderungsantrag mit dem DM.", "Resolve the pending change request with the DM first."));
  if (mixed && step.entry && !root.subclass && tracks[0].level >= rules.subclassLevel(root.className)) {
    throw new Error(tr("Wähle zuerst die Unterklasse deiner Startklasse im Charakterbogen.", "Choose your starting class’s subclass on the character sheet first."));
  }
  const paths = Object.values(root.progression?.secondary ?? {});
  if (mixed && (root.sporesPackId || tracks.some(({ className }) => {
    const sub = className === root.className ? root.subclass : root.progression?.secondary[className].subclass;
    return sub && sub !== rules.subclassOf(className);
  }))) throw new Error(tr("Bei einer Klassenkombination sind nur SRD-Unterklassen verfügbar.", "Multiclassing only supports SRD subclasses."));
  const current = step.entry ? emptyClass(root, target) : projectClass(root, target);
  const { skills, tools } = skilledTraining(rules, root);
  const instrumentOptions = step.training?.instrument ? INSTRUMENTS.filter(i => !tools.includes(i)) : [];
  const expertise = [...(root.expertise ?? []), ...paths.flatMap(p => p.expertise ?? [])];
  const features = [...(root.features ?? []), ...paths.flatMap(p => p.features)];
  const allowed = step.training?.skill === "any" ? Object.keys(SKILLS)
    : step.training?.skill === "class" ? rules.getClass(target)!.skills : [];
  const skillOptions = allowed.filter(skill => !skills.includes(skill));
  const trainingDone = ({ skill, instrument }: EntryPicks) =>
    (skillOptions.length ? !!skill && skillOptions.includes(skill) : !skill)
    && (instrumentOptions.length ? !!instrument && instrumentOptions.includes(instrument) : !instrument);

  /** A wizard patch is relative to the projected class. Never spread that projection
   * onto the root: its level, choices and starter identity have different owners. */
  function finish(patch: Partial<Character>, picks: EntryPicks): Partial<Character> {
    if (!trainingDone(picks) || patch.level !== step.classLevel) throw new Error(tr("Unvollständige Klassenwahl.", "Your class selection is incomplete."));
    if (!mixed) return patch;
    if (target === root.className) {
      return { ...patch, level: step.level, progression: nextProgression(root, target, policy) };
    }
    const selected: SecondaryClass = {
      features: [], spells: [], ...root.progression?.secondary[target],
      ...Object.fromEntries(classKeys.filter(k => patch[k] !== undefined).map(k => [k, patch[k]])),
      ...(picks.skill && { skill: picks.skill }), ...(picks.instrument && { instrument: picks.instrument }),
    };
    const result: Partial<Character> = { level: step.level, progression: nextProgression(root, target, policy, selected) };
    for (const key of ["abilities", "currentHp", "maxHp", "ac", "pendingLevelUp", "magicInitiate", "humanOriginFeat", "laterInitiates"] as const) {
      if (patch[key] !== undefined) Object.assign(result, { [key]: patch[key] });
    }
    return result;
  }

  return { root, current, step, mixed, skills, expertise, features, skillOptions, instrumentOptions, trainingDone, finish,
    previousSlots: spellPools(rules, tracks) };
}

export type ClassAdvance = ReturnType<typeof classAdvance>;
