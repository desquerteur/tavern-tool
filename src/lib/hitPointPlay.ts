import { runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { hpPatch, type HpAction } from "../rules/hitPointChange";
import type { RulesEngine } from "../rules/types";
import { checkAdvancement } from "./advancement";

export function claimHpChange(target: DocumentReference, expected: SurvivalSheet, R: RulesEngine, action: HpAction) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || current.currentHp !== expected.currentHp || current.tempHp !== expected.tempHp
      || current.maxHp !== expected.maxHp || current.exhaustion !== expected.exhaustion
      || current.deathSaves?.success !== expected.deathSaves?.success
      || current.deathSaves?.fail !== expected.deathSaves?.fail) {
      throw new Error("Charakter oder HP geändert. Bitte erneut versuchen.");
    }
    checkAdvancement(current, expected, {});
    const patch = hpPatch(current, R, action);
    tx.update(target, { ...patch, updatedAt: Date.now() });
    return patch;
  });
}
