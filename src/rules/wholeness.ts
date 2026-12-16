import { mod } from "../lib/types";
import type { SurvivalSheet } from "./championSurvival";
import { limitedUses } from "./classResources";
import { getRuleset, getRulesIfLoaded } from "./index";
import { effectiveAbilities } from "./items";
import { martialArtsDie } from "./monkInitiative";
import { projectClass } from "./multiclass";

export const WHOLENESS_KEY = "Wholeness of Body";

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

export function wholenessHpCap({ ruleset, maxHp, exhaustion = 0 }: SurvivalSheet) {
  // Before the classic rules finish loading, still respect their reduced maximum.
  return getRulesIfLoaded(ruleset)?.exhaustionMaxHp(maxHp, exhaustion)
    ?? (exhaustion >= 4 ? Math.max(1, Math.floor(maxHp / 2)) : maxHp);
}

/** SRD 5.1 / 5.2.1: only a conscious Open Hand Monk can take the action. */
export function wholeness(c: SurvivalSheet) {
  if (c.className !== "Monk" && !c.progression?.secondary?.Monk) return;
  const edition = getRuleset(c);
  const old = edition === "5e-2014";
  let monk;
  try {
    monk = projectClass(c, "Monk");
    if (!old) {
      const { items = [] } = c;
      if (!valid(c.abilities?.wis, 30) || c.abilities.wis === 0 || !Array.isArray(items)) return;
      const { abilities } = effectiveAbilities(edition, c.abilities, items);
      if (!valid(abilities.wis, 30) || abilities.wis === 0) return;
      monk.abilities = abilities;
    }
  } catch {
    return; // Malformed progression or inventory.
  }
  const pool = limitedUses({ ...monk, species: "" }).find(use => use.key === WHOLENESS_KEY);
  if (!pool) return;
  const { maxHp, currentHp, exhaustion = 0, tempHp = 0, deathSaves = { success: 0, fail: 0 }, usesUsed = {} } = c;
  if (!valid(maxHp) || maxHp === 0 || !valid(exhaustion, 6) || !valid(tempHp)
    || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 3)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return;
  const cap = wholenessHpCap(c);
  const { [WHOLENESS_KEY]: used = 0 } = usesUsed;
  if (!valid(currentHp, cap) || !valid(used)) return;

  // Unequipping a Wisdom item can lower the maximum below the number already spent.
  const available = used < pool.max && currentHp > 0 && currentHp < cap && exhaustion < 6 && deathSaves.fail < 3;
  return { old, level: monk.level, max: pool.max, used, die: old ? 0 : martialArtsDie(monk.level),
    wis: old ? 0 : mod(monk.abilities.wis), available };
}
