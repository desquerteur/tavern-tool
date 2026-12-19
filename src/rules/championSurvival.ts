import { tr } from "../i18n/locale";
import type { RollResult } from "../lib/dice";
import { mod } from "../lib/types";
import type { SheetCharacter } from "../pages/sheetData";
import { d20Mode, rollD20 } from "./fighterChampion";
import { halflingTrait, luckyRoll } from "./halfling";
import { effectiveAbilities, rollBonuses, sum } from "./items";
import { projectClass } from "./multiclass";
import type { RulesEngine } from "./types";

export type SurvivalSheet = SheetCharacter & {
  exhaustion?: number;
  inspiration?: boolean;
  deathSaves?: { success: number; fail: number };
};

function championLevel(c: SurvivalSheet) {
  if (c.className !== "Fighter" && !c.progression?.secondary?.Fighter) return 0;
  try {
    const fighter = projectClass(c, "Fighter");
    return fighter.subclass === "Champion" ? fighter.level : 0;
  } catch {
    return 0; // Never fall back to total level for a broken progression.
  }
}

// Exhaustion 6 is fatal in both editions.
function viable(maxHp: number, exhaustion = 0) {
  return Number.isSafeInteger(maxHp) && maxHp > 0 && Number.isInteger(exhaustion) && exhaustion >= 0 && exhaustion < 6;
}

/** Champion (SRD 5.1 p. 25 / SRD 5.2.1 p. 49). Only healing is an amount available right now. */
export function championSurvival(c: SurvivalSheet, R: RulesEngine) {
  const level = championLevel(c);
  const revised = R.id === "5e-2024";
  const survivor = level >= 18;
  let healing = 0;
  if (survivor && viable(c.maxHp, c.exhaustion) && Number.isSafeInteger(c.currentHp) && c.currentHp > 0) {
    const max = R.exhaustionMaxHp(c.maxHp, c.exhaustion ?? 0);
    if (c.currentHp <= max / 2) {
      const { con } = effectiveAbilities(R.id, c.abilities, c.items ?? []).abilities;
      if (Number.isSafeInteger(con)) healing = Math.max(0, Math.min(5 + mod(con), max - c.currentHp));
    }
  }
  return { heroic: revised && level >= 10, survivor, defy: revised && survivor, movement: revised && level >= 3, healing };
}

/** `advantage` false drops Defy Death's Advantage (campaign roll benefits off, not armed); its 18–20 revival stays. */
function deathSaveContext(c: SurvivalSheet, R: RulesEngine, advantage: boolean) {
  const saves = c.deathSaves === undefined ? { success: 0, fail: 0 } : c.deathSaves;
  const ongoing = (n: number) => Number.isInteger(n) && n >= 0 && n < 3;
  if (c.currentHp !== 0 || !viable(c.maxHp, c.exhaustion) || !saves || !ongoing(saves.success) || !ongoing(saves.fail)) {
    throw new Error(tr("Kein Todesrettungswurf möglich.", "You cannot make a death saving throw right now."));
  }
  const defy = championSurvival(c, R).defy;
  const effect = R.exhaustionD20("deathsave", c.exhaustion ?? 0);
  const bonus = effect.bonus + sum(rollBonuses(R.id, c.items ?? []).save());
  if (!Number.isSafeInteger(bonus)) throw new Error(tr("Ungültiger Bonus für den Todesrettungswurf.", "Invalid death saving throw bonus."));
  return { ...saves, defy, bonus, mode: d20Mode(defy && advantage, effect.disadvantage) };
}

export function rollDeathSave(c: SurvivalSheet, R: RulesEngine, advantage = true): RollResult {
  const { bonus, mode } = deathSaveContext(c, R, advantage);
  return rollD20(bonus, mode);
}

type DeathSavePatch = { currentHp?: number; deathSaves: { success: number; fail: number } };

/** Recheck the original roll on transaction retries; never reroll or promote 18/19 to a natural 20.
 * With `luck`, also accept one Halfling Luck/Lucky replacement exactly as luckyRoll() builds it. */
export function deathSavePatch(c: SurvivalSheet, R: RulesEngine, roll: RollResult, luck = false, advantage = true): DeathSavePatch {
  const { success, fail, defy, mode, bonus } = deathSaveContext(c, R, advantage);
  const dice = roll?.rolls;
  const base = mode === "normal" ? 1 : 2;
  const invalid = () => new Error(tr("Ungültiger Todesrettungswurf.", "Invalid death saving throw."));
  const lucky = Array.isArray(dice) && dice.length === base + 1;
  if (!Array.isArray(dice) || roll.mode !== mode || roll.modifier !== bonus || (dice.length !== base && !lucky)
    || dice.some(d => !d || d.sides !== 20 || typeof d.kept !== "boolean" || !Number.isInteger(d.value) || d.value < 1 || d.value > 20)) {
    throw invalid();
  }
  if (lucky) {
    // SRD 5.1 Lucky / SRD 5.2 Luck: a death saving throw is a saving throw (a D20 Test).
    if (!luck || !halflingTrait({ species: c.species, ruleset: R.id })) throw invalid();
    const original = dice.slice(0, base);
    const replacement = dice[base].value;
    const expected = luckyRoll({ ...roll, rolls: original }, undefined, () => replacement);
    if (expected.rolls.length !== dice.length || expected.rolls.some((d, i) => d.kept !== dice[i].kept)) throw invalid();
  }
  const kept = dice.filter(d => d.kept);
  const face = kept[0]?.value;
  if (kept.length !== 1 || (!lucky && dice.some(d => mode === "adv" ? d.value > face : d.value < face))
    || roll.total !== face + bonus || roll.nat1 !== (face === 1) || roll.nat20 !== (face === 20) || roll.criticalHit) throw invalid();

  if (face === 20 || (defy && face >= 18)) return { currentHp: 1, deathSaves: { success: 0, fail: 0 } };
  if (face === 1 || roll.total < 10) return { deathSaves: { success, fail: Math.min(3, fail + (face === 1 ? 2 : 1)) } };
  // The sheet represents Stable with three successes, not a separate flag.
  return { deathSaves: { success: success + 1, fail: success === 2 ? 0 : fail } };
}
