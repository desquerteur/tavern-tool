import { barbarianRage } from "./barbarianRage";
import type { SurvivalSheet } from "./championSurvival";
import { constitutionSave } from "./concentration";
import { hpPatch, type HpAction } from "./hitPointChange";
import type { RulesEngine } from "./types";

export const RELENTLESS_RAGE_KEY = "Relentless Rage";

/** SRD 5.1 / 5.2.1: the player confirms active Rage, even after spending the last use. */
export function relentlessRage(
  c: SurvivalSheet, R: RulesEngine, action: HpAction, options?: Parameters<typeof constitutionSave>[2],
) {
  if (action.kind !== "damage" || c.concentration) return null;
  const rage = barbarianRage(c);
  if (!rage || rage.level < 11 || (!rage.legacy && rage.heavy)) return null;
  const after = hpPatch(c, R, action);
  if (after.currentHp !== 0 || after.deathSaves?.fail === 3) return null;

  const { [RELENTLESS_RAGE_KEY]: attempts = 0 } = c.usesUsed ?? {};
  if (!Number.isSafeInteger(attempts) || attempts < 0) return null;
  const dc = 10 + 5 * attempts;
  if (!Number.isSafeInteger(dc)) return null;
  const hp = rage.legacy ? 1 : Math.min(2 * rage.level, R.exhaustionMaxHp(c.maxHp, c.exhaustion ?? 0));
  return { dc, attempts, hp, ...constitutionSave(c, R, options) };
}
