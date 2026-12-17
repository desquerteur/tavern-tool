import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { draconicFlight, FLIGHT, FLIGHT_ACTIVE, LARGE_ACTIVE, LARGE_FORM, largeForm } from "../rules/largeForm";
import { checkAdvancement } from "./advancement";

function formActions(state: typeof largeForm, useKey: string, activeKey: string, unavailable: () => string) {
  function checkTransition(c: SurvivalSheet, start: boolean) {
    const form = state(c);
    if (!(start ? form?.available : form?.active)) throw new Error(unavailable());
  }

  function patch(c: SurvivalSheet, start: boolean) {
    checkTransition(c, start);
    return { usesUsed: { ...c.usesUsed, [useKey]: 1, [activeKey]: start ? 1 : 0 } };
  }

  async function claim(target: DocumentReference, expected: SurvivalSheet, start: boolean) {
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
      const active = new FieldPath("usesUsed", activeKey);
      if (start) {
        tx.update(target, new FieldPath("usesUsed", useKey), 1, active, 1, "updatedAt", Date.now());
      } else {
        tx.update(target, active, 0, "updatedAt", Date.now());
      }
    });
  }

  return { patch, claim };
}

export const { patch: largeFormPatch, claim: claimLargeForm } = formActions(largeForm, LARGE_FORM, LARGE_ACTIVE,
  () => tr("Große Gestalt ist nicht verfügbar.", "Large Form is unavailable."));

export const { patch: flightPatch, claim: claimFlight } = formActions(draconicFlight, FLIGHT, FLIGHT_ACTIVE,
  () => tr("Drakonischer Flug ist nicht verfügbar.", "Draconic Flight is unavailable."));
