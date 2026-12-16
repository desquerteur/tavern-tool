import type { SurvivalSheet } from "./championSurvival";
import { classLevels } from "./multiclass";

export const LARGE_FORM = "Large Form";
export const LARGE_ACTIVE = "Large Form:active";

// SRD 5.2.1 p. 86: character level, independent of any Giant Ancestry choice.
export function isLargeFormEligible({ species, ruleset, level }: { species: string; ruleset?: unknown; level: number }) {
  return species === "Goliath" && (ruleset === undefined || ruleset === "5e-2024" || ruleset === "2024")
    && Number.isInteger(level) && level >= 5 && level <= 20;
}

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

export function largeForm(c: SurvivalSheet) {
  if (!isLargeFormEligible(c)) return;
  try {
    classLevels(c);
  } catch {
    return; // Reject mismatched totals rather than unlocking the trait early.
  }
  const { usesUsed = {}, currentHp, maxHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 } } = c;
  if (!usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return;
  const { [LARGE_FORM]: spent = 0, [LARGE_ACTIVE]: active = 0 } = usesUsed;
  if (!valid(spent, 1) || !valid(active, spent)) return;

  // Only activation costs a Bonus Action. Ending never refunds the Long Rest use.
  const available = spent === 0 && valid(maxHp) && valid(currentHp, maxHp) && currentHp > 0
    && valid(tempHp) && valid(exhaustion, 5) && !!deathSaves && valid(deathSaves.success, 3) && valid(deathSaves.fail, 2);
  return { active: active === 1, available };
}
