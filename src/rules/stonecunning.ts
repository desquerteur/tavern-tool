import { profBonus } from "../data/srd";
import { mod } from "../lib/types";
import type { SurvivalSheet } from "./championSurvival";
import { classLevels } from "./multiclass";

export const STONE_KEY = "Stonecunning";

export function isStonecunningEligible({ species, ruleset, level }: { species: string; ruleset?: unknown; level: number }) {
  return species === "Dwarf" && (ruleset === undefined || ruleset === "5e-2024" || ruleset === "2024")
    && Number.isInteger(level) && level >= 1 && level <= 20;
}

function proficiency(c: SurvivalSheet) {
  try {
    classLevels(c);
    return profBonus(c.level);
  } catch {
    return; // Do not infer proficiency from an inconsistent multiclass total.
  }
}

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

/** SRD 5.2.1: only activation spends a use. Stone contact and elapsed game time are table decisions. */
export function stonecunning(c: SurvivalSheet) {
  if (!isStonecunningEligible(c)) return;
  const max = proficiency(c);
  const { currentHp, maxHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 }, usesUsed = {} } = c;
  if (!max || !valid(maxHp) || !maxHp || !valid(currentHp, maxHp) || !valid(tempHp)
    || !valid(exhaustion, 6) || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 3)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return;
  const { [STONE_KEY]: used = 0 } = usesUsed;
  if (!valid(used, max)) return;
  return { max, used, available: used < max && currentHp > 0 && exhaustion < 6 && deathSaves.fail < 3 };
}

/** SRD 5.1: stonework origins only. Double proficiency replaces the normal skill contribution. */
export function stoneHistory(c: SurvivalSheet, intelligence: number, checkBonus: number) {
  const edition: unknown = c.ruleset;
  if (c.species !== "Hill Dwarf" || (edition !== "5e-2014" && edition !== "2014")
    || !valid(intelligence, 30) || !intelligence || !Number.isSafeInteger(checkBonus)) return;
  const pb = proficiency(c);
  if (!pb) return;
  const bonus = mod(intelligence) + 2 * pb + checkBonus;
  if (Number.isSafeInteger(bonus)) return bonus;
}
