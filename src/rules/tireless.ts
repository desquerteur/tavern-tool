import { mod } from "../lib/types";
import type { SurvivalSheet } from "./championSurvival";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { effectiveAbilities } from "./items";
import { projectClass } from "./multiclass";

export const TIRELESS_KEY = "Tireless";

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

/** SRD 5.2.1: only the Magic action consumes uses; full HP does not prevent it. */
export function tireless(c: SurvivalSheet) {
  const edition = getRuleset(c);
  if (edition !== "5e-2024" || (c.className !== "Ranger" && !c.progression?.secondary?.Ranger)) return;
  const { maxHp, currentHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 },
    usesUsed = {}, items = [] } = c;
  if (!valid(maxHp) || maxHp === 0 || !valid(currentHp, maxHp) || !valid(tempHp) || !valid(exhaustion, 6)
    || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 3)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)
    || !valid(c.abilities?.wis, 30) || !c.abilities.wis || !Array.isArray(items)) return;
  const { [TIRELESS_KEY]: used = 0 } = usesUsed;
  if (!valid(used)) return;

  let ranger;
  try {
    ranger = projectClass(c, "Ranger");
    ranger.abilities = effectiveAbilities(edition, c.abilities, items).abilities;
  } catch {
    return; // Malformed progression or inventory.
  }
  if (!valid(ranger.abilities.wis, 30) || !ranger.abilities.wis) return;
  const pool = limitedUses({ ...ranger, species: "" }).find(use => use.key === TIRELESS_KEY);
  if (!pool) return;
  // Removing a Wisdom item may lower the maximum below the number already spent.
  const available = used < pool.max && currentHp > 0 && exhaustion < 6 && deathSaves.fail < 3;
  return { level: ranger.level, wis: mod(ranger.abilities.wis), max: pool.max, used, available };
}
