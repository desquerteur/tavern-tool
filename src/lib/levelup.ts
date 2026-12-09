// Level-up rules shared by the "Stufenaufstieg" wizard (src/pages/LevelUp.tsx).
// Rule differences between rule versions are kept behind small functions here, so the wizard can switch
// on the character's ruleset (2014 = SRD 5.1, 2024 = SRD 5.2) once src/rules provides it.
import { SUBCLASS_LEVEL, asiLevels, type Feature } from "../data/progression";
import { getRules, fitsRuleset } from "../rules";
import { isTceSporesEntry, sporesFeatures, sporesImports, SPORES_LABEL, type SporesImport } from "../rules/druidSpores";
import { getClass } from "../data/srd";
import { metamagicCount, invocationCount } from "../data/feats";
import type { ContentEntry } from "./contentPacks";
import { mod, type Abilities, type Character } from "./types";

export type HpMethod = "average" | "roll" | "max";

/** SRD 5.1 (2014) subclass levels; SRD 5.2 (2024) uses level 3 for every class. */
const SUBCLASS_LEVEL_2014: Record<string, number> = { Cleric: 1, Sorcerer: 1, Warlock: 1, Druid: 2, Wizard: 2 };

const is2014 = (ruleset?: string) => !!ruleset && ruleset.includes("2014");

/** Class level at which the subclass is chosen. */
export function subclassLevelFor(className: string, ruleset?: string): number {
  return is2014(ruleset) ? SUBCLASS_LEVEL_2014[className] ?? 3 : SUBCLASS_LEVEL;
}

/** Does this level grant Ability Score Improvement? (At 19: Epic Boon in 2024, a normal ASI in 2014.) */
export function isAsiLevel(className: string, level: number): boolean {
  return asiLevels(className).includes(level);
}

/** Epic Boon feats exist only in the 2024 rules. */
export const hasEpicBoons = (ruleset?: string) => !is2014(ruleset);

/** Hit Point die value for a level after the first, per campaign method. */
export function hpDieValue(hitDie: number, method: HpMethod, rolled?: number): number {
  if (method === "max") return hitDie;
  if (method === "roll") return rolled ?? hitDie / 2 + 1;
  return hitDie / 2 + 1;
}

export interface ImportedSubclass { name: string; source: string; className: string; features: Feature[]; text: string }

/** Subclasses from the user's imported 5etools packs for a class, with their features per level. */
export function importedSubclasses(entries: ContentEntry[], className: string): ImportedSubclass[] {
  return entries
    .filter((e) => e.type === "subclass" && (e.info?.Klasse ?? "").toLowerCase() === className.toLowerCase())
    .map((e) => {
      const features: Feature[] = [];
      for (const m of e.entriesText.matchAll(/— Level (\d+): (.+?) —/g)) {
        features.push({ level: Number(m[1]), name: m[2], summary: "", subclass: true });
      }
      return { name: e.name, source: e.source, className, features, text: e.entriesText };
    });
}

/** All subclass options for a class: the SRD one plus imported ones (if allowed). */
export function subclassOptions(className: string, imported: ContentEntry[], allowImported: boolean, ruleset?: string) {
  const R = getRules(ruleset);
  const name = R.subclassOf(className);
  const srd = name ? { name, features: R.featuresFor(className, 20, name).filter((f) => f.subclass) } : undefined;
  const out: { id: string; name: string; source: string; label?: string; features: Feature[]; srd: boolean; packId?: string; spores?: SporesImport }[] = [];
  if (srd) out.push({ ...srd, id: srd.name, source: R.srd, srd: true });
  if (allowImported) {
    for (const s of importedSubclasses(imported.filter((e) => !isTceSporesEntry(e) && fitsRuleset(e.source, R.id)), className)) {
      if (!out.some((o) => o.name === s.name)) out.push({ id: `import:${s.name}`, name: s.name, source: s.source, features: s.features, srd: false });
    }
    for (const e of sporesImports(imported, className, true)) {
      out.push({ id: `spores:${e.packId}`, name: e.name, source: e.source, label: SPORES_LABEL,
        features: sporesFeatures(e.spores, R), srd: false, packId: e.packId, spores: e.spores });
    }
  }
  return out;
}

/** Feature list entries for an imported subclass up to a level (SRD subclass features come from progression). */
export const importedFeatureNames = (features: Feature[], from: number, to: number) =>
  features.filter((f) => f.level >= from && f.level <= to).map((f) => `${f.name} (Unterklasse)`);

/** Counts of class choices that grow with level. */
export const choiceCounts = (className: string, level: number, ruleset?: string) => ({
  metamagic: className === "Sorcerer" ? (is2014(ruleset) ? level < 3 ? 0 : level < 10 ? 2 : level < 17 ? 3 : 4 : metamagicCount(level)) : 0,
  invocations: className === "Warlock" ? (is2014(ruleset) ? level < 2 ? 0 : level < 5 ? 2 : level < 7 ? 3 : level < 9 ? 4 : level < 12 ? 5 : level < 15 ? 6 : level < 18 ? 7 : 8 : invocationCount(level)) : 0,
});

/** Features list entries that record a class choice, e.g. "Quickened Spell (Metamagic)". */
export const choiceTag = (name: string, kind: string) => `${name} (${kind})`;
export const choicesOf = (features: string[], kind: string) =>
  features.filter((f) => f.endsWith(` (${kind})`)).map((f) => f.slice(0, -(kind.length + 3)));

export interface HpInput {
  c: Character;
  newLevel: number;            // = c.level for a subclass-only change
  dieValue: number;            // 0 for a subclass-only change
  newAbilities: Abilities;
  subclass?: string;
  ruleset?: string;
}

/**
 * Hit Point gain: new level (die + Con, min 1), Dwarven Toughness, Draconic Resilience (all Sorcerer levels
 * when chosen now, otherwise +1) and the retroactive Con bonus when Constitution's modifier rises.
 */
export function hpGain({ c, newLevel, dieValue, newAbilities, subclass, ruleset }: HpInput): number {
  const levelGain = newLevel > c.level;
  const oldCon = mod(c.abilities.con);
  const newCon = mod(newAbilities.con);
  let gain = 0;
  if (levelGain) {
    gain += Math.max(1, dieValue + newCon);
    if (c.species === (is2014(ruleset) ? "Hill Dwarf" : "Dwarf")) gain += 1;
  }
  gain += (newCon - oldCon) * c.level; // earlier levels profit from a higher Con modifier
  const draconicNow = c.className === "Sorcerer" && subclass === (is2014(ruleset) ? "Draconic Bloodline" : "Draconic Sorcery");
  const draconicBefore = c.className === "Sorcerer" && c.subclass === (is2014(ruleset) ? "Draconic Bloodline" : "Draconic Sorcery");
  if (draconicNow && !draconicBefore) gain += newLevel;
  else if (draconicNow && levelGain) gain += 1;
  return gain;
}

export const hitDieOf = (className: string) => getClass(className)?.hitDie ?? 8;
