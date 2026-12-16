import type { SurvivalSheet } from "./championSurvival";
import { hpPatch, type HpAction } from "./hitPointChange";
import type { RulesEngine } from "./types";

export const RELENTLESS_ENDURANCE_KEY = "Relentless Endurance";

/** SRD 5.1 Half-Orc / 5.2.1 Orc: once per long rest, before falling unconscious. */
export function canEndure(c: SurvivalSheet, R: RulesEngine, action: HpAction): boolean {
  if (action.kind !== "damage" || c.currentHp <= 0 || c.species !== (R.id === "5e-2014" ? "Half-Orc" : "Orc")) return false;
  const uses = c.usesUsed;
  if (uses !== undefined && (!uses || typeof uses !== "object" || Array.isArray(uses)
    || (uses[RELENTLESS_ENDURANCE_KEY] !== undefined && uses[RELENTLESS_ENDURANCE_KEY] !== 0))) return false;
  try {
    const hp = hpPatch(c, R, action);
    return hp.currentHp === 0 && hp.deathSaves?.fail === 0;
  } catch {
    // A preview with invalid damage or stale sheet data must not offer the trait.
    return false;
  }
}
