// Circle tables adapted from SRD 5.1 p. 22 and SRD 5.2 p. 46 (CC-BY-4.0).
import type { Character } from "../lib/types";
import { classLevels, projectClass, spellPools } from "./multiclass";
import { getRules, normalizeRuleset } from "./index";
import { FULL_SLOTS, slotRows } from "./common";

const LEGACY = {
  Arctic: [["Hold Person", "Spike Growth"], ["Sleet Storm", "Slow"], ["Freedom of Movement", "Ice Storm"], ["Commune with Nature", "Cone of Cold"]],
  Coast: [["Mirror Image", "Misty Step"], ["Water Breathing", "Water Walk"], ["Control Water", "Freedom of Movement"], ["Conjure Elemental", "Scrying"]],
  Desert: [["Blur", "Silence"], ["Create Food and Water", "Protection from Energy"], ["Blight", "Hallucinatory Terrain"], ["Insect Plague", "Wall of Stone"]],
  Forest: [["Barkskin", "Spider Climb"], ["Call Lightning", "Plant Growth"], ["Divination", "Freedom of Movement"], ["Commune with Nature", "Tree Stride"]],
  Grassland: [["Invisibility", "Pass without Trace"], ["Daylight", "Haste"], ["Divination", "Freedom of Movement"], ["Dream", "Insect Plague"]],
  Mountain: [["Spider Climb", "Spike Growth"], ["Lightning Bolt", "Meld into Stone"], ["Stone Shape", "Stoneskin"], ["Passwall", "Wall of Stone"]],
  Swamp: [["Acid Arrow", "Darkness"], ["Water Walk", "Stinking Cloud"], ["Freedom of Movement", "Locate Creature"], ["Insect Plague", "Scrying"]],
} as const;

const REVISED = {
  Arid: [["Blur", "Burning Hands", "Fire Bolt"], ["Fireball"], ["Blight"], ["Wall of Stone"]],
  Polar: [["Fog Cloud", "Hold Person", "Ray of Frost"], ["Sleet Storm"], ["Ice Storm"], ["Cone of Cold"]],
  Temperate: [["Misty Step", "Shocking Grasp", "Sleep"], ["Lightning Bolt"], ["Freedom of Movement"], ["Tree Stride"]],
  Tropical: [["Acid Splash", "Ray of Sickness", "Web"], ["Stinking Cloud"], ["Polymorph"], ["Insect Plague"]],
} as const;

export type LandTerrain = keyof typeof LEGACY | keyof typeof REVISED;
export const LAND_CIRCLE = "Circle of the Land";
export const LAND_RECOVERY = "lr:circle-spell";
export const LEGACY_LAND_CANTRIPS = ["Druidcraft", "Guidance", "Mending", "Poison Spray", "Produce Flame", "Resistance", "Shillelagh"] as const;
export type LandCantrip = typeof LEGACY_LAND_CANTRIPS[number];

export function landTerrains(edition: Character["ruleset"], className: string, level: number, subclass?: string): LandTerrain[] {
  return className === "Druid" && subclass === LAND_CIRCLE && level >= 3
    ? Object.keys(normalizeRuleset(edition) === "5e-2014" ? LEGACY : REVISED) as LandTerrain[] : [];
}

export function landSpells(edition: Character["ruleset"], level: number, terrain: LandTerrain | undefined) {
  const table: Partial<Record<LandTerrain, readonly (readonly string[])[]>> = normalizeRuleset(edition) === "5e-2014" ? LEGACY : REVISED;
  return level >= 3 && terrain && Object.hasOwn(table, terrain) ? (table[terrain] ?? []).slice(0, Math.floor((level - 1) / 2)).flat() : [];
}

export function landCantripChoices(current: readonly string[], normalLimit: number): readonly LandCantrip[] {
  const picked = LEGACY_LAND_CANTRIPS.filter(n => current.includes(n));
  // Existing sheets may have already filled the legacy bonus slot. Identify one of those
  // picks instead of silently granting another cantrip or deleting an existing selection.
  return picked.length > normalLimit ? picked : LEGACY_LAND_CANTRIPS;
}

export function revisedLand(c: Pick<Character, "ruleset" | "className" | "subclass" | "level">) {
  return normalizeRuleset(c.ruleset) !== "5e-2014" && landTerrains(c.ruleset, c.className, c.level, c.subclass).length > 0;
}

/** Project only for feature lookups. Campaign releases and counters stay on the original sheet. */
export function revisedLandTrack(c: Character): Character | undefined {
  if (normalizeRuleset(c.ruleset) === "5e-2014" || (c.progression ? !c.progression.levels.Druid : c.className !== "Druid")) return;
  const druid = c.progression ? projectClass(c, "Druid") : c;
  return revisedLand(druid) ? druid : undefined;
}

export const LAND_SLOT_RECOVERY = "lr:circle-slots";
type RecoverySheet = Pick<Character, "ruleset" | "className" | "subclass" | "level" | "slotsUsed" | "progression"> & {
  usesUsed?: Record<string, number>;
};

export function landRecoveryBudget(c: RecoverySheet) {
  const druid = c.className === "Druid" ? c : c.progression?.secondary?.Druid;
  if (druid?.subclass !== LAND_CIRCLE) return 0;
  let level = c.level;
  if (c.progression !== undefined) {
    try {
      level = classLevels(c).find(row => row.className === "Druid")?.level ?? 0;
    } catch {
      // An incomplete progression must never grant recovery from the character level.
      return 0;
    }
  }
  return Number.isInteger(level)
    && level >= (normalizeRuleset(c.ruleset) === "5e-2014" ? 2 : 6) && level <= 20 ? Math.ceil(level / 2) : 0;
}

export function landRecoveryOptions(c: RecoverySheet) {
  const budget = landRecoveryBudget(c);
  if (!budget || c.usesUsed?.[LAND_SLOT_RECOVERY]) return [];
  const slots = c.progression ? spellPools(getRules(c.ruleset), classLevels(c)).filter(r => r.key !== "pact")
    : slotRows(FULL_SLOTS[c.level - 1]);
  return slots.flatMap(({ key, spellLevel, total }) => {
    const used = c.slotsUsed?.[key] ?? 0;
    return spellLevel <= 5 && spellLevel <= budget && Number.isInteger(used) && used > 0 && used <= total
      ? [{ key, spellLevel, used }] : [];
  });
}

/** Returns the remaining expended slots, rejecting the entire choice if it is no longer legal. */
export function recoverLandSlots(c: RecoverySheet, choice: Readonly<Record<string, number>>) {
  const options = landRecoveryOptions(c);
  const remaining = { ...c.slotsUsed };
  let cost = 0;
  for (const [key, count] of Object.entries(choice)) {
    const row = options.find(slot => slot.key === key);
    if (!row || !Number.isInteger(count) || count < 1 || count > row.used) {
      throw new Error("Die gewählten Spell Slots sind nicht mehr verfügbar.");
    }
    cost += count * row.spellLevel;
    remaining[key] = row.used - count;
  }
  if (!cost || cost > landRecoveryBudget(c)) throw new Error("Die Auswahl überschreitet das Slot-Budget oder ist leer.");
  return remaining;
}
