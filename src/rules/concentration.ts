import { tr } from "../i18n/locale";
import { profBonus } from "../data/srd";
import type { RollMode } from "../lib/dice";
import { mod } from "../lib/types";
import type { SurvivalSheet } from "./championSurvival";
import { d20Mode } from "./fighterChampion";
import { hpPatch, type HpAction } from "./hitPointChange";
import { invocationDraft } from "./invocations";
import { effectiveAbilities, rollBonuses, sum } from "./items";
import { projectClass } from "./multiclass";
import { canEndure } from "./relentlessEndurance";
import type { RulesEngine } from "./types";

type ConcentrationCheck =
  | { kind: "end"; spell: string }
  | { kind: "protected"; spell: string }
  | { kind: "save"; spell: string; dc: number; bonus: number; mode: RollMode; eldritchMind: boolean };

function track(c: SurvivalSheet, name: "Ranger" | "Warlock") {
  if (c.className !== name && !c.progression?.secondary?.[name]) return;
  try {
    return projectClass(c, name);
  } catch {
    // A malformed progression cannot grant benefits using the total level.
    return;
  }
}

/** SRD 5.1 and 5.2.1: one check per damage source, before temporary HP absorb any damage. */
export function concentrationCheck(
  c: SurvivalSheet, R: RulesEngine, action: HpAction,
  situational = { bonus: 0, advantage: false, disadvantage: false }, endure = false,
): ConcentrationCheck | null {
  const spell = c.concentration;
  if (action.kind !== "damage" || !spell) return null;
  const hp = hpPatch(c, R, action);
  if ((hp.currentHp ?? c.currentHp) === 0 && !(endure && canEndure(c, R, action))) return { kind: "end", spell };

  const revised = R.id === "5e-2024";
  if (revised && spell === "Hunter's Mark" && (track(c, "Ranger")?.level ?? 0) >= 13) {
    return { kind: "protected", spell };
  }

  const warlock = revised ? track(c, "Warlock") : undefined;
  const eldritchMind = !!warlock && invocationDraft(warlock.features ?? []).picks.includes("Eldritch Mind");
  const { bonus, mode } = constitutionSave(c, R, situational, eldritchMind);
  const dc = Math.max(10, Math.floor(action.amount / 2));
  return { kind: "save", spell, dc: revised ? Math.min(dc, 30) : dc, bonus, mode, eldritchMind };
}

/** Damage-triggered CON saves share modifiers, but Eldritch Mind only helps concentration. */
export function constitutionSave(
  c: SurvivalSheet, R: RulesEngine,
  situational = { bonus: 0, advantage: false, disadvantage: false }, featureAdvantage = false,
) {
  if (!Number.isInteger(situational.bonus) || Math.abs(situational.bonus) > 99) {
    throw new Error(tr("Der situative Bonus muss eine ganze Zahl von −99 bis +99 sein.", "The situational bonus must be an integer from −99 to +99."));
  }
  const exhaustion = R.exhaustionD20("save", c.exhaustion ?? 0);
  const items = c.items ?? [];
  const { con } = effectiveAbilities(R.id, c.abilities, items).abilities;
  const proficiency = c.savingThrows?.includes("con") ? profBonus(c.level) : 0;
  const bonus = mod(con) + proficiency + sum(rollBonuses(R.id, items).save("con")) + exhaustion.bonus + situational.bonus;
  if (!Number.isSafeInteger(bonus)) throw new Error(tr("Ungültiger Bonus für den Konstitutionsrettungswurf.", "Invalid Constitution saving throw bonus."));
  const mode = d20Mode(featureAdvantage || situational.advantage, exhaustion.disadvantage || situational.disadvantage);
  return { bonus, mode };
}
