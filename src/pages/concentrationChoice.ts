import type { SurvivalSheet } from "../rules/championSurvival";
import { concentrationCheck, type SaveSituation } from "../rules/concentration";
import type { HpAction } from "../rules/hitPointChange";
import type { RulesEngine } from "../rules/types";

/** A manual result applies only to the displayed cast, hit and save, not another hit at the same DC. */
export function concentrationChoiceKey(sheet: SurvivalSheet, rules: RulesEngine, action: HpAction,
  options: SaveSituation, endure: boolean, check = concentrationCheck(sheet, rules, action, options, endure)) {
  if (check?.kind !== "save" || action.kind !== "damage") return undefined;
  return JSON.stringify([sheet.id, sheet.campaignId, rules.id, sheet.spellCasts?.[check.spell],
    sheet.currentHp, sheet.tempHp, sheet.maxHp, sheet.exhaustion, action.amount, action.critical, endure,
    options.benefits, options.eldritchMind, options.bonus, options.advantage, options.disadvantage, check]);
}
