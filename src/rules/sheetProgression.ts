import { getRuleset } from "./index";
import type { Character } from "../lib/types";
import type { RulesEngine } from "./types";
import { classLevels, projectClass, spellPools } from "./multiclass";
import { hitDiceRecovery, multiclassResources } from "./multiclassRecovery";
import { FLIGHT_ACTIVE, LARGE_ACTIVE } from "./largeForm";
import { RELENTLESS_RAGE_KEY } from "./relentlessRage";
import { withResurgenceSlot } from "./resurgenceSlots";
import { longRestUses, shortRestUses } from "./classResources";

type PlaySheet = Character & { hitDiceUsed?: number; usesUsed?: Record<string, number> };
export function sheetClasses(c: PlaySheet, rules: RulesEngine) {
  // Unrecognized imported single classes must remain readable.
  const tracks = c.progression ? classLevels(c) : [{ className: c.className, level: c.level }];
  const paths = tracks.map(t => c.progression ? projectClass(c, t.className) : c);
  const primary = paths[0];
  const secondary = paths.slice(1);
  const title = tracks.map(t => t.className + " " + t.level).join(" / ");
  const slots = withResurgenceSlot(c, c.progression ? spellPools(rules, tracks) : rules.spellSlots(c.className, c.level));
  const dice = c.progression ? hitDiceRecovery(rules, tracks, c.hitDiceSpent ?? c.hitDiceUsed, c.pendingHitDiceRecovery) : undefined;
  const diceLabel = dice ? Object.entries(dice.pools).map(([size, n]) =>
    (n - dice.spent[Number(size)]) + "/" + n + " d" + size).join(" · ") : undefined;
  return { tracks, paths, primary, secondary, title, slots, dice, diceLabel };
}

export const hasPact = (c: Character) => c.className === "Warlock" || !!c.progression?.levels.Warlock;
// Relentless Rage tracks attempts, not a limited pool, even with unlimited Rage in 2014.
function resetsRelentlessRage(c: PlaySheet) {
  const level = c.progression ? c.progression.levels.Barbarian : c.className === "Barbarian" ? c.level : 0;
  return Number.isInteger(level) && level >= 11 && level <= 20;
}

export type RestTiming = { variant?: string; shortHours?: number };

export function rechargeShort(c: PlaySheet, rest?: RestTiming) {
  const next = c.progression ? multiclassResources(c, classLevels(c)).shortRest : shortRestUses(c);
  // For rests under ten minutes, the table tracks each trait's remaining time.
  if (rest?.variant === "heroic" || (rest?.shortHours ?? 1) < 1 / 6) {
    delete next[LARGE_ACTIVE];
    delete next[FLIGHT_ACTIVE];
  }
  if ((c.usesUsed?.[RELENTLESS_RAGE_KEY] ?? 0) > 0 && resetsRelentlessRage(c)) next[RELENTLESS_RAGE_KEY] = 0;
  return next;
}

export function rechargeLong(c: PlaySheet) {
  const next = c.progression ? multiclassResources(c, classLevels(c)).longRest : longRestUses(c);
  if (resetsRelentlessRage(c)) delete next[RELENTLESS_RAGE_KEY];
  return next;
}

export function mixedDiceRest(c: PlaySheet, rules: RulesEngine, mode: "all" | "half") {
  const tracks = classLevels(c);
  const budget = mode === "all" ? c.level
    : Math.min(c.level, Math.max(1, Math.floor(c.level / 2)) + (c.pendingHitDiceRecovery ?? 0));
  const dice = hitDiceRecovery(rules, tracks, c.hitDiceSpent ?? c.hitDiceUsed, budget);
  const hitDiceSpent = dice.needsChoice ? dice.spent : dice.recover();
  return { hitDiceSpent, hitDiceUsed: Object.values(hitDiceSpent).reduce((a, b) => a + b, 0),
    pendingHitDiceRecovery: dice.needsChoice ? dice.recoverable : 0 };
}

/** SRD 5.2.1: finishing a Short Rest reduces Exhaustion independently of the Magic action. */
export function tirelessRest(c: Pick<Character, "level" | "className" | "ruleset" | "progression"> & { exhaustion?: number }): { exhaustion?: number } {
  const fatigue = c.exhaustion ?? 0;
  if (getRuleset(c) !== "5e-2024" || !Number.isInteger(fatigue) || fatigue < 1 || fatigue >= 6
    || (c.className !== "Ranger" && !c.progression?.levels?.Ranger)) return {};
  try {
    if (classLevels(c).some(t => t.className === "Ranger" && t.level >= 10)) return { exhaustion: fatigue - 1 };
  } catch {
    // Invalid progression must not grant features based on the total level.
  }
  return {};
}
