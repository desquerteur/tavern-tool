import { tr } from "../i18n/locale";
import type { SurvivalSheet } from "./championSurvival";
import { getRuleset } from "./index";
import { projectClass } from "./multiclass";

export const METABOLISM_KEY = "Uncanny Metabolism";
/**
 * `rolled: null` is manual Uncanny Metabolism (campaign healing off or unreadable): Focus is
 * restored and the use is marked, but no die is rolled and HP stays with the player.
 */
export type MonkChoice = { kind: "perfect" } | { kind: "metabolism"; rolled: number | null };

/** Revised Monk Martial Arts die, shared by class and subclass healing. */
export function martialArtsDie(level: number) {
  return level >= 17 ? 12 : level >= 11 ? 10 : level >= 5 ? 8 : 6;
}

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

/** Initiative options, not automatic effects: Perfect Focus is the alternative to Metabolism. */
export function monkInitiative(c: SurvivalSheet) {
  if (c.className !== "Monk" && !c.progression?.secondary?.Monk) return;
  let level: number;
  try {
    level = projectClass(c, "Monk").level;
  } catch {
    return; // Do not infer class features from total level on a malformed sheet.
  }
  const old = getRuleset(c) === "5e-2014";
  if (level < (old ? 20 : 2)) return;
  const { maxHp, currentHp, exhaustion = 0, tempHp = 0, deathSaves = { success: 0, fail: 0 }, usesUsed = {} } = c;
  const cap = old && exhaustion >= 4 ? Math.max(1, Math.floor(maxHp / 2)) : maxHp;
  if (!valid(maxHp) || maxHp === 0 || !valid(currentHp, cap) || !valid(tempHp) || !valid(exhaustion, 5)
    || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 2)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed)) return;

  const key = old ? "Ki Points" : "Focus Points";
  const { [key]: spent = 0, [METABOLISM_KEY]: count = 0 } = usesUsed;
  if (!valid(spent, level) || (!old && !valid(count, 1))) return;
  const used = !old && count === 1;
  const die = old ? 10 : martialArtsDie(level);
  const remaining = level - spent;
  const perfect = old ? (remaining === 0 ? 4 : 0) : level >= 15 ? Math.max(0, 4 - remaining) : 0;
  return { level, old, key, spent, die, metabolism: !old && !used && spent > 0, perfect, used };
}

export function monkGain(points: number, old: boolean) {
  return "+" + points + tr(
    (old ? " Ki-Punkt" : " Fokuspunkt") + (points === 1 ? "" : "e"),
    (old ? " Ki Point" : " Focus Point") + (points === 1 ? "" : "s"),
  );
}
