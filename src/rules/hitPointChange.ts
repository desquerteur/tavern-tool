import { tr } from "../i18n/locale";
import type { SurvivalSheet } from "./championSurvival";
import { getRuleset, type RulesEngine } from "./index";

export type HpAction =
  | { kind: "damage"; amount: number; critical: boolean }
  | { kind: "heal" | "correct" | "temp"; amount: number }
  | { kind: "stabilize" };

type HpPatch = Partial<Pick<SurvivalSheet, "currentHp" | "tempHp" | "deathSaves">>;
const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;

/** SRD 5.1 pp. 97–99 / 5.2.1 pp. 17–18. Damage is entered after resistance and other modifiers. */
export function hpPatch(c: SurvivalSheet, R: RulesEngine, action: HpAction): HpPatch {
  if (R.id !== getRuleset(c)) throw new Error(tr("Regelversion geändert.", "The ruleset changed."));
  const { currentHp, maxHp, exhaustion = 0, tempHp = 0, deathSaves = { success: 0, fail: 0 } } = c;
  if (!valid(maxHp) || maxHp === 0 || !valid(exhaustion) || exhaustion > 6) {
    throw new Error(tr("Ungültiges TP-Maximum oder ungültige Erschöpfungsstufe.", "Invalid maximum HP or Exhaustion level."));
  }
  if (action.kind !== "stabilize" && (!valid(action.amount)
    || (action.amount === 0 && action.kind !== "correct" && action.kind !== "temp"))) {
    throw new Error(tr("Bitte gib einen gültigen ganzzahligen TP-Wert ein.", "Enter a valid whole number of HP."));
  }
  if (action.kind === "temp") return { tempHp: action.amount };
  const max = R.exhaustionMaxHp(maxHp, exhaustion);
  const reset = { success: 0, fail: 0 };
  if (action.kind === "correct") {
    if (action.amount > max) throw new Error(tr(`Maximal ${max} TP möglich.`, `The maximum is ${max} HP.`));
    return { currentHp: action.amount, deathSaves: reset };
  }
  if (!valid(currentHp) || currentHp > max || !valid(tempHp) || !deathSaves
    || !valid(deathSaves.success) || deathSaves.success > 3 || !valid(deathSaves.fail) || deathSaves.fail > 3) {
    throw new Error(tr("Bitte korrigiere zuerst die TP oder die Todesrettungswürfe.", "Correct the HP or death saving throws first."));
  }
  if (deathSaves.fail === 3 || exhaustion === 6) throw new Error(tr("Der Charakter ist tot.", "The character is dead."));
  const stable = deathSaves.success === 3;
  if (action.kind === "stabilize") {
    if (currentHp !== 0 || stable) throw new Error(tr("Stabilisieren ist gerade nicht möglich.", "You cannot stabilize this character right now."));
    return { deathSaves: { success: 3, fail: 0 } };
  }
  if (action.kind === "heal") {
    return { currentHp: Math.min(max, currentHp + action.amount), ...(currentHp === 0 ? { deathSaves: reset } : {}) };
  }
  if (action.kind !== "damage" || typeof action.critical !== "boolean") throw new Error(tr("Ungültiger Schaden.", "Invalid damage."));
  const absorbed = Math.min(tempHp, action.amount);
  const patch: HpPatch = absorbed ? { tempHp: tempHp - absorbed } : {};
  if (currentHp === 0) {
    // Temp HP prevent HP loss, not taking damage. Three successes encode Stable, not banked saves.
    const { success, fail } = stable ? reset : deathSaves;
    patch.deathSaves = { success, fail: action.amount >= max ? 3 : Math.min(3, fail + (action.critical ? 2 : 1)) };
  } else if (action.amount > absorbed) {
    const loss = action.amount - absorbed;
    patch.currentHp = Math.max(0, currentHp - loss);
    if (patch.currentHp === 0) patch.deathSaves = { success: 0, fail: loss - currentHp >= max ? 3 : 0 };
  }
  return patch;
}
