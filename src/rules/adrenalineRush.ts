import { profBonus } from "../data/srd";
import type { SurvivalSheet } from "./championSurvival";
import { classLevels } from "./multiclass";

export const ADRENALINE_KEY = "Adrenaline Rush";

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

/** SRD 5.2.1 Orc: both the pool and the temporary HP use total character proficiency. */
export function adrenalineRush(c: SurvivalSheet) {
  // Missing edition and legacy "2024" are revised sheets; reject corrupt edition tags.
  const edition: unknown = c.ruleset;
  if (c.species !== "Orc" || (edition !== undefined && edition !== "5e-2024" && edition !== "2024")) return;
  const { currentHp, maxHp, tempHp = 0, speed, exhaustion = 0, deathSaves = { success: 0, fail: 0 }, usesUsed = {} } = c;
  if (!valid(maxHp) || !maxHp || !valid(currentHp, maxHp) || !valid(tempHp) || !valid(speed)
    || !valid(exhaustion, 6) || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 3)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return;
  try {
    classLevels(c);
  } catch {
    return; // Do not trust a total that disagrees with the class tracks.
  }
  const max = profBonus(c.level);
  const { [ADRENALINE_KEY]: used = 0 } = usesUsed;
  if (!valid(used, max)) return;
  return { max, used, available: used < max && currentHp > 0 && exhaustion < 6 && deathSaves.fail < 3 };
}
