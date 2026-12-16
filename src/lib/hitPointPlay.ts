import { runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { hpPatch, type HpAction } from "../rules/hitPointChange";
import { concentrationCheck } from "../rules/concentration";
import { rollD20 } from "../rules/fighterChampion";
import { PERSISTENT_RAGE_KEY, RAGE_KEY } from "../rules/barbarianRage";
import { RELENTLESS_RAGE_KEY, relentlessRage } from "../rules/relentlessRage";
import type { RulesEngine } from "../rules/types";
import { checkAdvancement } from "./advancement";

export type SaveOptions = NonNullable<Parameters<typeof concentrationCheck>[3]> & { relentless?: boolean };

/** Prepare once, outside Firestore retries. Ordinary saves compare totals, not natural faces. */
export function resolveHpChange(expected: SurvivalSheet, R: RulesEngine, action: HpAction, options?: SaveOptions) {
  const hp = hpPatch(expected, R, action);
  const check = concentrationCheck(expected, R, action, options);
  const relentless = options?.relentless ? relentlessRage(expected, R, action, options) : null;
  if (options?.relentless && !relentless) throw new Error("Relentless Rage ist nicht verfügbar.");
  const save = check?.kind === "save" ? check : relentless;
  const roll = save ? rollD20(save.bonus, save.mode) : undefined;
  if (relentless && roll && roll.total >= relentless.dc) hp.currentHp = relentless.hp;
  const usesUsed = relentless ? { ...expected.usesUsed, [RELENTLESS_RAGE_KEY]: relentless.attempts + 1 } : undefined;
  const ends = check?.kind === "end" || (check?.kind === "save" && roll && roll.total < check.dc);
  const patch = { ...hp, ...(ends ? { concentration: "" } : {}), ...(usesUsed ? { usesUsed } : {}) };
  return { patch, check, relentless, roll };
}

export async function claimHpChange(target: DocumentReference, expected: SurvivalSheet, R: RulesEngine, action: HpAction, options?: SaveOptions) {
  const result = resolveHpChange(expected, R, action, options);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || current.currentHp !== expected.currentHp || current.tempHp !== expected.tempHp
      || current.maxHp !== expected.maxHp || current.exhaustion !== expected.exhaustion
      || current.deathSaves?.success !== expected.deathSaves?.success
      || current.deathSaves?.fail !== expected.deathSaves?.fail) {
      throw new Error("Charakter oder HP geändert. Bitte erneut versuchen.");
    }
    const damage = action.kind === "damage";
    const spell = expected.concentration;
    if (damage && (current.concentration !== spell || (spell && current.spellCasts?.[spell] !== expected.spellCasts?.[spell]))) {
      throw new Error("Konzentration geändert.");
    }
    // Compare the save inputs as well as identity, edition and class progression.
    checkAdvancement(current, expected, damage && (spell || result.relentless) ? {
      abilities: expected.abilities, items: expected.items, savingThrows: expected.savingThrows, features: expected.features,
      ...(result.relentless ? { equipment: expected.equipment } : {}),
    } : {});
    const { usesUsed, ...hp } = result.patch;
    if (usesUsed) {
      const keys = [RAGE_KEY, PERSISTENT_RAGE_KEY, RELENTLESS_RAGE_KEY];
      if (keys.some(key => current.usesUsed?.[key] !== expected.usesUsed?.[key])
        || !relentlessRage(current, R, action, options)) {
        throw new Error("Rage geändert. Bitte erneut versuchen.");
      }
    }
    // Merge the whole map only in the demo; never overwrite another feature's concurrent use.
    const counter = usesUsed ? { [`usesUsed.${RELENTLESS_RAGE_KEY}`]: usesUsed[RELENTLESS_RAGE_KEY] } : {};
    tx.update(target, { ...hp, ...counter, updatedAt: Date.now() });
    return result;
  });
}
