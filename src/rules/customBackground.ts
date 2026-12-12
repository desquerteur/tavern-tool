// SRD 5.1, Languages and Customizing a Background, pp. 58–61 (Wizards of the Coast LLC, CC BY 4.0).
import { SKILLS } from "../data/srd";
import type { Character } from "../lib/types";
import { CLASSES_2014, CUSTOM_BACKGROUND, RACES_2014 } from "./2014/data";

export const personality = {
  trait1: "Charakterzug 1", trait2: "Charakterzug 2", ideal: "Ideal", bond: "Bindung", flaw: "Schwäche",
};
export const pickLabels = { standard: "Sprache", language: "Sprache (SL)", tool: "Werkzeug (SL)" };
type Kind = keyof typeof pickLabels;
export type BackgroundDetails = Record<keyof typeof personality, string> & {
  kind1: Kind; kind2: Kind; pick1: string; pick2: string;
  /** Null = Shelter of the Faithful, otherwise a feature negotiated with the GM. */
  feature: string | null; approved: boolean;
};
export const emptyDetails: BackgroundDetails = {
  kind1: "standard", kind2: "standard", pick1: "", pick2: "", feature: null, approved: false,
  trait1: "", trait2: "", ideal: "", bond: "", flaw: "",
};
export const customAllowed = (edition: string, allowed?: string[]) => edition === "5e-2014" && !allowed?.length;
export const needsGM = (d: BackgroundDetails) => d.feature !== null || d.kind1 !== "standard" || d.kind2 !== "standard";
const standard = ["Dwarvish", "Elvish", "Giant", "Gnomish", "Goblin", "Halfling", "Orc"];
const racial = new Map(Object.entries({
  "Hill Dwarf": "Dwarvish", "High Elf": "Elvish", "Half-Elf": "Elvish", "Lightfoot Halfling": "Halfling",
  "Rock Gnome": "Gnomish", "Half-Orc": "Orc", "Dragonborn": "Draconic", Tiefling: "Infernal",
}));
export const languages = (species: string) => standard.filter(l => l !== racial.get(species));
const key = (s: string) => s.trim().toLowerCase();
const text = (s: unknown, n: number): s is string => typeof s === "string" && s.length <= n && !!s.trim();

export function backgroundError(name: string, skills: string[], d: BackgroundDetails, species: string,
  granted: string[], allowGM: boolean): string {
  if (!text(name, 60) || ["acolyte", key(CUSTOM_BACKGROUND.name)].includes(key(name))) return "Gib deinem Hintergrund einen eigenen Namen.";
  if (!Array.isArray(skills) || skills.length !== 2 || new Set(skills).size !== 2
    || skills.some(s => typeof s !== "string" || !Object.hasOwn(SKILLS, s) || granted.includes(s))) {
    return "Wähle zwei verschiedene Skills, die du noch nicht beherrschst.";
  }
  if (!d || typeof d !== "object" || Object.keys(d).some(k => !Object.hasOwn(emptyDetails, k))) return "Prüfe deinen Hintergrund.";
  if (!allowGM && needsGM(d)) return "In dieser Kampagne sind nur die Standardsprachen und das SRD-Merkmal erlaubt.";
  for (const i of [1, 2] as const) {
    const kind = d[`kind${i}`], pick = d[`pick${i}`];
    if (!text(pick, 60) || typeof kind !== "string" || !Object.hasOwn(pickLabels, kind)
      || (kind === "standard" && !languages(species).includes(pick))
      || (kind !== "tool" && ["common", racial.get(species)?.toLowerCase()].includes(key(pick)))) {
      return "Wähle zwei zusätzliche Sprachen oder Werkzeuge.";
    }
  }
  if (key(d.pick1) === key(d.pick2)) return "Die beiden Kenntnisse müssen verschieden sein.";
  if (d.feature !== null && !text(d.feature, 600)) return "Beschreibe dein eigenes Merkmal.";
  if (typeof d.approved !== "boolean" || d.approved !== needsGM(d)) return "Bestätige die Absprache mit deiner Spielleitung.";
  if (Object.keys(personality).some(k => !text(d[k as keyof typeof personality], 180))) return "Ergänze die fünf Angaben zur Persönlichkeit.";
  return "";
}

/** Validate the persisted skill partition (background, class, fixed race, optional race). */
export function validCustomSheet(c: Character, allowGM: boolean): boolean {
  const cls = CLASSES_2014.find(v => v.name === c.className);
  const race = RACES_2014.find(v => v.name === c.species);
  const all = c.skillProficiencies, skills = c.backgroundSkills;
  if (!customAllowed(c.ruleset ?? "") || !cls || !c.customBackground || !Array.isArray(skills) || !Array.isArray(all)
    || new Set(all).size !== all.length || all.some(s => typeof s !== "string" || !Object.hasOwn(SKILLS, s))
    || !skills.every(s => all.includes(s))) return false;
  const fixed = race?.skills ?? [];
  const own = all.filter(s => !skills.includes(s) && !fixed.includes(s));
  return fixed.every(s => all.includes(s)) && own.length === cls.skillCount + (race?.skillChoice ?? 0)
    && own.slice(0, cls.skillCount).every(s => cls.skills.includes(s))
    && !backgroundError(c.background, skills, c.customBackground, c.species, [...own, ...fixed], allowGM);
}
