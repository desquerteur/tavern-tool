import { profBonus } from "../data/srd";
import type { SheetCharacter } from "../pages/sheetData";
import { classLevels } from "./multiclass";

export type GnomeChoice = {
  lineage: "Forest Gnome" | "Rock Gnome";
  ability: "int" | "wis" | "cha";
};
type Source = { species: string; ruleset?: string; features?: readonly string[] };

export function gnomeFeature({ lineage, ability }: GnomeChoice): string {
  return "Gnomish Lineage: " + lineage + " | " + ability + " (Gnome)";
}

export function isGnomeMarker(feature: string): boolean {
  return /^\s*gnomish\s+lineage\s*:/i.test(feature);
}

export function gnomeChoice({ species, ruleset, features }: Source): GnomeChoice | undefined {
  if (species !== "Gnome" || (ruleset !== undefined && ruleset !== "5e-2024" && ruleset !== "2024")
    || !Array.isArray(features) || features.some(f => typeof f !== "string")) return;
  const markers = features.filter(isGnomeMarker);
  if (markers.length !== 1) return;
  for (const lineage of ["Forest Gnome", "Rock Gnome"] as const) {
    for (const ability of ["int", "wis", "cha"] as const) {
      if (markers[0] === gnomeFeature({ lineage, ability })) return { lineage, ability };
    }
  }
}

function sheetChoice(c: SheetCharacter) {
  const choice = gnomeChoice(c);
  if (!choice) return;
  try {
    classLevels(c);
    return choice;
  } catch {
    return; // Do not infer spell access from inconsistent progressions.
  }
}

// SRD 5.2.1 p. 85: the 2014 Rock Gnome's Tinker trait is not a spell grant.
export function gnomeSpells(c: SheetCharacter): string[] {
  const choice = sheetChoice(c);
  if (!choice) return [];
  return choice.lineage === "Rock Gnome" ? ["Mending", "Prestidigitation"] : ["Minor Illusion", "Speak with Animals"];
}

export function gnomeGrants(c: SheetCharacter) {
  const { usesUsed = {} } = c;
  if (sheetChoice(c)?.lineage !== "Forest Gnome" || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return [];
  const key = "Gnomish Lineage";
  const max = profBonus(c.level);
  const { [key]: used = 0 } = usesUsed;
  if (!Number.isInteger(used) || used < 0 || used > max) return [];
  return [{ spell: "Speak with Animals", key, name: key, max, used, remaining: max - used }];
}

// SRD 5.1 Gnome Cunning is limited to magic. SRD 5.2.1 removes that condition.
export function gnomeSaveAdvantage(c: Source, ability: string, againstMagic = false): boolean {
  if (!["int", "wis", "cha"].includes(ability)) return false;
  if (c.ruleset === "5e-2014" || c.ruleset === "2014") return c.species === "Rock Gnome" && againstMagic;
  return c.species === "Gnome" && (c.ruleset === undefined || c.ruleset === "5e-2024" || c.ruleset === "2024");
}
