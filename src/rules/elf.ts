import { SPELLS } from "../data/spells";
import type { SheetCharacter } from "../pages/sheetData";
import { classLevels } from "./multiclass";

export type ElfChoice = {
  lineage: "Drow" | "High Elf" | "Wood Elf";
  ability: "int" | "wis" | "cha";
  skill: "Insight" | "Perception" | "Survival";
  cantrip: string;
};

// SRD 5.2.1 pp. 84–85: starting cantrip, then always-prepared spells at character levels 3 and 5.
export const ELF_LINEAGES: Record<ElfChoice["lineage"], readonly [string, string, string]> = {
  Drow: ["Dancing Lights", "Faerie Fire", "Darkness"],
  "High Elf": ["Prestidigitation", "Detect Magic", "Misty Step"],
  "Wood Elf": ["Druidcraft", "Longstrider", "Pass without Trace"],
};

export function elfCantrips(legacy: boolean): string[] {
  // The lists differ only by Elementalism. Keep the 2014 spell bundle lazy; test both against their engines.
  return SPELLS.Wizard[0].filter(name => !legacy || name !== "Elementalism");
}

export function elfFeature(choice: ElfChoice, legacy = false): string {
  return `Elven Lineage: ${choice.lineage} | ${choice.ability} | ${choice.skill} | ${choice.cantrip} (${legacy ? "High Elf" : "Elf"})`;
}

// Include malformed selections for repair, not the generic species trait.
export function isElfMarker(feature: string): boolean {
  return /^\s*elven\s+lineage\s*:/i.test(feature);
}

type ElfSource = { species: string; ruleset?: string; features?: readonly string[] };

export function elfChoice({ species, ruleset, features }: ElfSource): ElfChoice | undefined {
  const legacy = ruleset === "5e-2014" || ruleset === "2014";
  if (!legacy && ruleset !== undefined && ruleset !== "5e-2024" && ruleset !== "2024") return;
  if (species !== (legacy ? "High Elf" : "Elf") || !Array.isArray(features) || features.some(f => typeof f !== "string")) return;
  const markers: string[] = features.filter(isElfMarker);
  if (markers.length !== 1) return;
  const [lineage, ability, skill, cantrip] = markers[0].slice("Elven Lineage: ".length, -(` (${species})`.length)).split(" | ");
  if (lineage !== "High Elf" && lineage !== "Wood Elf" && lineage !== "Drow") return;
  if (ability !== "int" && ability !== "wis" && ability !== "cha") return;
  if (skill !== "Insight" && skill !== "Perception" && skill !== "Survival") return;
  // SRD 5.1 High Elves have a fixed skill and ability. Revised High Elves can swap cantrips after a Long Rest.
  if (legacy && (lineage !== "High Elf" || ability !== "int" || skill !== "Perception")) return;
  if (lineage === "High Elf" ? !elfCantrips(legacy).includes(cantrip) : cantrip !== ELF_LINEAGES[lineage][0]) return;
  const choice: ElfChoice = { lineage, ability, skill, cantrip };
  if (elfFeature(choice, legacy) === markers[0]) return choice;
}

function resources(species: string, level: number, choice?: ElfChoice) {
  if (!choice || species !== "Elf" || !Number.isInteger(level) || level < 3 || level > 20) return [];
  const [, third, fifth] = ELF_LINEAGES[choice.lineage];
  const grants = [{ key: "Elven Lineage 3", spell: third }];
  if (level >= 5) grants.push({ key: "Elven Lineage 5", spell: fifth });
  return grants;
}

// The resource panel supplies an already validated total level, not a class track.
export function elfResources(c: ElfSource & { level: number }) {
  return resources(c.species, c.level, elfChoice(c));
}

function sheetChoice(c: SheetCharacter) {
  const choice = elfChoice(c);
  if (!choice) return;
  try {
    classLevels(c);
    return choice;
  } catch {
    return; // Do not infer unlocks from inconsistent progressions.
  }
}

export function elfSpells(c: SheetCharacter): string[] {
  const choice = sheetChoice(c);
  return choice ? [choice.cantrip, ...resources(c.species, c.level, choice).map(g => g.spell)] : [];
}

export function elfGrants(c: SheetCharacter) {
  const { usesUsed = {} } = c;
  if (!usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return [];
  return resources(c.species, c.level, sheetChoice(c)).flatMap(({ key, spell }) => {
    const { [key]: used = 0 } = usesUsed;
    if (used !== 0 && used !== 1) return [];
    return [{ spell, key, name: key, max: 1, used, remaining: 1 - used }];
  });
}
