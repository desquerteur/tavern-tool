import type { SheetCharacter } from "../pages/sheetData";
import { limitedUses } from "./classResources";
import { getRuleset, getRulesIfLoaded } from "./index";
import { projectClass } from "./multiclass";

export const HANDS_KEY = "Lay on Hands";
export type HandsChoice = { self: boolean; heal: number; diseases: number; poisons: number; conditions: string[] };

// SRD 5.1 and 5.2.1: the pool and Restoring Touch both use Paladin level.
export function layOnHands(c: SheetCharacter & { exhaustion?: number }) {
  if (c.className !== "Paladin" && !c.progression?.secondary?.Paladin) return;
  let paladin;
  try {
    paladin = projectClass(c, "Paladin");
  } catch {
    return; // Do not infer class level from a malformed progression.
  }
  const pool = limitedUses({ ...paladin, species: "" }).find(use => use.key === HANDS_KEY);
  if (!pool || !Number.isInteger(c.currentHp) || c.currentHp < 0 || !Number.isInteger(c.maxHp) || c.maxHp < 1) return;
  if (c.usesUsed !== undefined && (!c.usesUsed || typeof c.usesUsed !== "object" || Array.isArray(c.usesUsed))) return;
  const spent = c.usesUsed?.[HANDS_KEY];
  const used = spent === undefined ? 0 : spent;
  if (!Number.isInteger(used) || used < 0 || used > pool.max) return;

  const old = getRuleset(c) === "5e-2014";
  const exhaustion = Math.max(0, Math.min(6, c.exhaustion ?? 0));
  // The classic engine loads lazily; never fall back to the revised HP cap.
  const cap = getRulesIfLoaded(c.ruleset)?.exhaustionMaxHp(c.maxHp, exhaustion)
    ?? (exhaustion >= 4 ? Math.max(1, Math.floor(c.maxHp / 2)) : c.maxHp);
  const conditions = old ? [] : ["Poisoned"];
  if (!old && paladin.level >= 14) conditions.push("Blinded", "Charmed", "Deafened", "Frightened", "Paralyzed", "Stunned");
  return { old, level: paladin.level, used, max: pool.max, missing: Math.max(0, cap - c.currentHp), conditions };
}

export function handsCost(pool: NonNullable<ReturnType<typeof layOnHands>>, choice: HandsChoice): number {
  if (!choice) return 0;
  const { self, heal, diseases, poisons, conditions } = choice;
  if (typeof self !== "boolean" || !Array.isArray(conditions) || (self && heal > pool.missing)
    || ![heal, diseases, poisons].every(n => Number.isInteger(n) && n >= 0)) return 0;
  if (pool.old) {
    if (conditions.length || (heal && (diseases || poisons))) return 0;
  } else if (diseases || poisons
    || pool.conditions.filter(name => conditions.includes(name)).length !== conditions.length) return 0;
  const cost = heal + 5 * (diseases + poisons + conditions.length);
  return cost > 0 && cost <= pool.max - pool.used ? cost : 0;
}
