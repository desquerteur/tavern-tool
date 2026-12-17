import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { LARGE_ACTIVE, LARGE_FORM, largeForm } from "../rules/largeForm";
import { checkAdvancement } from "./advancement";

function checkTransition(c: SurvivalSheet, start: boolean) {
  const form = largeForm(c);
  if (!(start ? form?.available : form?.active)) throw new Error(tr("Große Gestalt ist nicht verfügbar.", "Large Form is unavailable."));
}

export function largeFormPatch(c: SurvivalSheet, start: boolean) {
  checkTransition(c, start);
  return { usesUsed: { ...c.usesUsed, [LARGE_FORM]: 1, [LARGE_ACTIVE]: start ? 1 : 0 } };
}

export async function claimLargeForm(target: DocumentReference, expected: SurvivalSheet, start: boolean) {
  checkTransition(expected, start);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const { species, currentHp, maxHp, tempHp, exhaustion, deathSaves } = current;
    const inputs = start ? { species, currentHp, maxHp, tempHp, exhaustion, deathSaves } : { species };
    checkAdvancement(current, expected, inputs);
    // Each transition has exactly one valid source state. Recheck it on every retry.
    checkTransition(current, start);
    const active = new FieldPath("usesUsed", LARGE_ACTIVE);
    if (start) {
      tx.update(target, new FieldPath("usesUsed", LARGE_FORM), 1, active, 1, "updatedAt", Date.now());
    } else {
      tx.update(target, active, 0, "updatedAt", Date.now());
    }
  });
}
