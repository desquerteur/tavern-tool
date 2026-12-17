import { tr } from "../i18n/locale";

// SRD 5.2.1 pp. 86–88; SRD 5.1 pp. 24, 31, 36. Feature eligibility is
// character-wide, while each class unlocks features on its own level table.
import { FEATS, STYLE_ALTERNATIVES, type Feat } from "../data/feats";
import type { Abilities, Character } from "../lib/types";
import { classLevels, type ClassLevel } from "./multiclass";
import type { RulesEngine } from "./types";

export const RECALL = "Boon of Spell Recall";
const hasFeature = (rules: RulesEngine, tracks: readonly ClassLevel[], feature: string) =>
  tracks.some(t => rules.featuresFor(t.className, t.level).some(f => f.name === feature));

export function ownsChoice(features: readonly string[], name: string) {
  return features.includes(name + " (Feat)") || features.includes(name + " (Fighting Style)")
    || features.includes(name + " (Champion Fighting Style)")
    || features.includes("Lessons of the First Ones: " + name + " (Eldritch Invocation)");
}

export function eligibleFeat(rules: RulesEngine, tracks: readonly ClassLevel[], features: readonly string[],
  abilities: Abilities, feat: Feat) {
  return (feat.repeatable || !ownsChoice(features, feat.name))
    && (!feat.minLevel || tracks.reduce((n, track) => n + track.level, 0) >= feat.minLevel)
    && (!feat.ability13 || feat.ability13.some(a => abilities[a] >= 13))
    && (feat.category !== "epic-boon" || rules.id === "5e-2024")
    && (feat.category !== "fighting-style" || hasFeature(rules, tracks, "Fighting Style"))
    && (feat.name !== RECALL || hasFeature(rules, tracks, "Spellcasting"));
}

const legacyStyles: Record<string, string[]> = {
  Fighter: ["Archery", "Defense", "Dueling", "Great Weapon Fighting", "Protection", "Two-Weapon Fighting"],
  Paladin: ["Defense", "Dueling", "Great Weapon Fighting", "Protection"],
  Ranger: ["Archery", "Defense", "Dueling", "Two-Weapon Fighting"],
};
const descriptions: Record<string, string> = {
  Archery: "+2 auf Angriffswürfe mit Fernkampfwaffen.",
  Defense: "+1 AC in Rüstung.",
  Dueling: "+2 Schaden mit einer einhändig geführten Nahkampfwaffe, wenn du keine weitere Waffe führst.",
  "Great Weapon Fighting": "Bei zweihändig geführter Nahkampfwaffe (Two-Handed oder Versatile) Schadenswürfel von 1 oder 2 einmal neu würfeln.",
  Protection: "Mit Schild als Reaktion Nachteil auf einen sichtbaren Angriff gegen eine andere Kreatur innerhalb von 5 ft. geben.",
  "Two-Weapon Fighting": "Attributsmodifikator auch auf den Schaden des Zusatzangriffs.",
};
export function styleChoices(id: string, cls: string, features: readonly string[]) {
  const options = id === "5e-2014" ? (legacyStyles[cls] ?? []).map(name => ({ name, summary: descriptions[name] }))
    : [...FEATS.filter(f => f.category === "fighting-style"), ...(STYLE_ALTERNATIVES[cls] ? [STYLE_ALTERNATIVES[cls]] : [])];
  return options.filter(f => !ownsChoice(features, f.name));
}

export function canRecall(rules: RulesEngine, sheet: Character, grade: number) {
  if (rules.id !== "5e-2024" || sheet.level < 19 || !Number.isInteger(grade) || grade < 1 || grade > 4) return false;
  const paths = [sheet, ...Object.values(sheet.progression?.secondary ?? {})];
  return paths.some(p => p.features?.includes(RECALL + " (Feat)")) && hasFeature(rules, classLevels(sheet), "Spellcasting");
}

export function recallCost(grade: number, face: number) {
  if (!Number.isInteger(face) || face < 1 || face > 4) throw new Error(tr("Ungültiges W4-Ergebnis.", "Invalid d4 result."));
  return grade === face ? 0 : 1;
}
