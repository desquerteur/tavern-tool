import type { SurvivalSheet } from "./championSurvival";
import { classLevels } from "./multiclass";

export const LARGE_FORM = "Large Form";
export const LARGE_ACTIVE = "Large Form:active";
export const FLIGHT = "Draconic Flight";
export const FLIGHT_ACTIVE = "Draconic Flight:active";

type SpeciesLevel = { species: string; ruleset?: unknown; level: number };

// Both revised traits use character level, independent of the ancestry choice.
function revisedLevelFive({ ruleset, level }: SpeciesLevel) {
  return (ruleset === undefined || ruleset === "5e-2024" || ruleset === "2024")
    && Number.isInteger(level) && level >= 5 && level <= 20;
}

export function isLargeFormEligible(c: SpeciesLevel) {
  return c.species === "Goliath" && revisedLevelFive(c);
}

export function isFlightEligible(c: SpeciesLevel) {
  return c.species === "Dragonborn" && revisedLevelFive(c);
}

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

export function largeForm(c: SurvivalSheet) {
  if (isLargeFormEligible(c)) return formState(c, LARGE_FORM, LARGE_ACTIVE);
}

export function draconicFlight(c: SurvivalSheet) {
  if (isFlightEligible(c)) return formState(c, FLIGHT, FLIGHT_ACTIVE);
}

function formState(c: SurvivalSheet, useKey: string, activeKey: string) {
  try {
    classLevels(c);
  } catch {
    return; // Reject mismatched totals rather than unlocking the trait early.
  }
  const { usesUsed = {}, currentHp, maxHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 } } = c;
  if (!usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return;
  const { [useKey]: spent = 0, [activeKey]: active = 0 } = usesUsed;
  if (!valid(spent, 1) || !valid(active, spent)) return;

  // Only activation costs a Bonus Action. Ending never refunds the Long Rest use.
  const available = spent === 0 && valid(maxHp) && valid(currentHp, maxHp) && currentHp > 0
    && valid(tempHp) && valid(exhaustion, 5) && !!deathSaves && valid(deathSaves.success, 3) && valid(deathSaves.fail, 2);
  return { active: active === 1, available };
}
