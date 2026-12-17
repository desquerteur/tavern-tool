import { profBonus } from "../data/srd";
import { mod } from "../lib/types";
import type { SurvivalSheet } from "./championSurvival";
import { effectiveAbilities } from "./items";
import { classLevels } from "./multiclass";

export const BREATH_KEY = "Breath Weapon";

// SRD 5.1 pp. 5–6 and SRD 5.2.1 p. 84. Only the legacy edition fixes shape and save by ancestry.
export const DRAGONS = [
  { id: "Black", type: "Acid", shape: "line", save: "DEX" },
  { id: "Blue", type: "Lightning", shape: "line", save: "DEX" },
  { id: "Brass", type: "Fire", shape: "line", save: "DEX" },
  { id: "Bronze", type: "Lightning", shape: "line", save: "DEX" },
  { id: "Copper", type: "Acid", shape: "line", save: "DEX" },
  { id: "Gold", type: "Fire", shape: "cone", save: "DEX" },
  { id: "Green", type: "Poison", shape: "cone", save: "CON" },
  { id: "Red", type: "Fire", shape: "cone", save: "DEX" },
  { id: "Silver", type: "Cold", shape: "cone", save: "CON" },
  { id: "White", type: "Cold", shape: "cone", save: "CON" },
] as const;

export function dragonFeature(id: string) {
  return `Draconic Ancestry: ${id} (Dragonborn)`;
}

// Include malformed selections for repair, not the generic species trait.
export function isDragonMarker(feature: string) {
  return /^\s*draconic\s+ancestry\s*:/i.test(feature);
}

export function dragonChoice(features?: readonly string[]) {
  if (!Array.isArray(features) || features.some(f => typeof f !== "string")) return;
  const markers = features.filter(isDragonMarker);
  if (markers.length === 1) return DRAGONS.find(d => dragonFeature(d.id) === markers[0]);
}

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

export function breathWeapon(c: SurvivalSheet) {
  const edition: unknown = c.ruleset;
  const old = edition === "5e-2014" || edition === "2014";
  if (c.species !== "Dragonborn" || (!old && edition !== undefined && edition !== "5e-2024" && edition !== "2024")) return;
  const choice = dragonChoice(c.features);
  const { level, currentHp, maxHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 },
    usesUsed = {}, items = [] } = c;
  if (!choice || !valid(maxHp) || !maxHp || !valid(currentHp, maxHp) || !valid(tempHp)
    || !valid(exhaustion, 6) || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 3)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)
    || !valid(c.abilities?.con, 30) || !c.abilities.con || !Array.isArray(items)
    || items.some(item => !item || typeof item !== "object" || Array.isArray(item))) return;

  let con: number;
  try {
    classLevels(c);
    con = effectiveAbilities(old ? "5e-2014" : "5e-2024", c.abilities, items).abilities.con;
  } catch {
    return; // Never fall back to base CON or a guessed level on malformed sheets.
  }
  const pb = profBonus(level);
  const max = old ? 1 : pb;
  const { [BREATH_KEY]: used = 0 } = usesUsed;
  if (!valid(con, 30) || !con || !valid(used, max)) return;
  const dc = 8 + mod(con) + pb;
  const expression = old
    ? level >= 16 ? "5d6" : level >= 11 ? "4d6" : level >= 6 ? "3d6" : "2d6"
    : level >= 17 ? "4d10" : level >= 11 ? "3d10" : level >= 5 ? "2d10" : "1d10";
  const available = used < max && currentHp > 0 && exhaustion < 6 && deathSaves.fail < 3;
  return { choice, old, dc, expression, max, used, available,
    save: old ? choice.save : "DEX" as const, shape: old ? choice.shape : undefined };
}
