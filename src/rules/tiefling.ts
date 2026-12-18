import type { SheetCharacter } from "../pages/sheetData";
import { classLevels } from "./multiclass";

// SRD 5.2.1 p. 86. SRD 5.1 p. 7 shares the Infernal spells, but not Fire Bolt.
export const TIEFLING_LEGACIES = {
  Abyssal: { resistance: "Poison", cantrip: "Poison Spray", third: "Ray of Sickness", fifth: "Hold Person" },
  Chthonic: { resistance: "Necrotic", cantrip: "Chill Touch", third: "False Life", fifth: "Ray of Enfeeblement" },
  Infernal: { resistance: "Fire", cantrip: "Fire Bolt", third: "Hellish Rebuke", fifth: "Darkness" },
} as const;

export type TieflingChoice = {
  lineage: keyof typeof TIEFLING_LEGACIES;
  ability: "int" | "wis" | "cha";
  size: "Small" | "Medium";
};
type Source = { species: string; ruleset?: string; features?: readonly string[] };
const legacy = (c: Source) => c.ruleset === "5e-2014" || c.ruleset === "2014";

export function tieflingFeature({ lineage, ability, size }: TieflingChoice): string {
  return `Fiendish Legacy: ${lineage} | ${ability} | ${size} (Tiefling)`;
}

// Recognize malformed selections for repair without consuming the generic trait.
export function isTieflingMarker(feature: string): boolean {
  return /^\s*fiendish\s+legacy\s*:/i.test(feature);
}

export function tieflingChoice(c: Source): TieflingChoice | undefined {
  const { species, ruleset, features = [] } = c;
  if (species !== "Tiefling" || !Array.isArray(features) || features.some(f => typeof f !== "string")) return;
  const markers: string[] = features.filter(isTieflingMarker);
  if (legacy(c)) {
    if (!markers.length) return { lineage: "Infernal", ability: "cha", size: "Medium" };
    return;
  }
  if (markers.length !== 1 || (ruleset !== undefined && ruleset !== "5e-2024" && ruleset !== "2024")) return;
  const [lineage, ability, size] = markers[0].slice("Fiendish Legacy: ".length, -" (Tiefling)".length).split(" | ");
  if (lineage !== "Abyssal" && lineage !== "Chthonic" && lineage !== "Infernal") return;
  if (ability !== "int" && ability !== "wis" && ability !== "cha") return;
  if (size !== "Small" && size !== "Medium") return;
  const choice: TieflingChoice = { lineage, ability, size };
  if (tieflingFeature(choice) === markers[0]) return choice;
}

// The resource panel supplies the validated total level, not a single class track.
function resources(c: Source & { level: number }, choice?: TieflingChoice) {
  if (!choice || !Number.isInteger(c.level) || c.level < 3 || c.level > 20) return [];
  const { third, fifth } = TIEFLING_LEGACIES[choice.lineage];
  const prefix = legacy(c) ? "Infernal Legacy" : "Fiendish Legacy";
  const grants: { key: string; spell: typeof third | typeof fifth }[] = [{ key: prefix + " 3", spell: third }];
  if (c.level >= 5) grants.push({ key: prefix + " 5", spell: fifth });
  return grants;
}

type ResourceSource = Source & { level: number; usesUsed?: Record<string, number> };

// Special rests may only remove valid counters. A malformed entry must not block
// the other spell or affect which spells are prepared.
function trackedResources(c: ResourceSource, choice?: TieflingChoice) {
  const { usesUsed = {} } = c;
  if (!usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return [];
  return resources(c, choice).filter(({ key }) => {
    const { [key]: used = 0 } = usesUsed;
    return used === 0 || used === 1;
  });
}

export function tieflingResources(c: ResourceSource) {
  return trackedResources(c, tieflingChoice(c));
}

function sheetChoice(c: SheetCharacter) {
  const choice = tieflingChoice(c);
  if (!choice) return;
  try {
    classLevels(c);
    return choice;
  } catch {
    return; // Do not infer spell access from inconsistent progressions.
  }
}

export function tieflingSpells(c: SheetCharacter): string[] {
  const choice = sheetChoice(c);
  if (!choice) return [];
  const spells = ["Thaumaturgy"];
  if (!legacy(c)) spells.push(TIEFLING_LEGACIES[choice.lineage].cantrip);
  return [...spells, ...resources(c, choice).map(g => g.spell)];
}

export function tieflingGrants(c: SheetCharacter) {
  return trackedResources(c, sheetChoice(c)).map(({ key, spell }) => {
    const used = c.usesUsed?.[key] ?? 0;
    return { spell, key, name: key, max: 1, used, remaining: 1 - used };
  });
}
