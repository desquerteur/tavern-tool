import { runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { hpPatch, type HpAction } from "../rules/hitPointChange";
import { concentrationCheck } from "../rules/concentration";
import { rollD20 } from "../rules/fighterChampion";
import type { RulesEngine } from "../rules/types";
import { checkAdvancement } from "./advancement";

export type SaveOptions = NonNullable<Parameters<typeof concentrationCheck>[3]>;

/** Prepare once, outside Firestore retries. Ordinary saves compare totals, not natural faces. */
export function resolveHpChange(expected: SurvivalSheet, R: RulesEngine, action: HpAction, options?: SaveOptions) {
  const hp = hpPatch(expected, R, action);
  const check = concentrationCheck(expected, R, action, options);
  const roll = check?.kind === "save" ? rollD20(check.bonus, check.mode) : undefined;
  const ends = check?.kind === "end" || (check?.kind === "save" && roll && roll.total < check.dc);
  return { patch: { ...hp, ...(ends ? { concentration: "" } : {}) }, check, roll };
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
    checkAdvancement(current, expected, damage && spell ? {
      abilities: expected.abilities, items: expected.items, savingThrows: expected.savingThrows, features: expected.features,
    } : {});
    tx.update(target, { ...result.patch, updatedAt: Date.now() });
    return result;
  });
}
