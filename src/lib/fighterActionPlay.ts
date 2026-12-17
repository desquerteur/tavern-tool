import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { fighterAction, type FighterAction } from "../rules/fighterActions";
import { checkAdvancement, sameCastingSource } from "./advancement";

type FighterSheet = SheetCharacter & { exhaustion?: number };

export function fighterActionPatch(c: FighterSheet, key: FighterAction) {
  const pool = fighterAction(c, key);
  if (!pool || pool.used >= pool.max) throw new Error(term(key) + tr(" ist nicht verfügbar.", " is unavailable."));
  return { usesUsed: { ...c.usesUsed, [key]: pool.used + 1 } };
}

export function claimFighterAction(target: DocumentReference, expected: FighterSheet, key: FighterAction): Promise<void> {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as FighterSheet | undefined;
    if (!current?.ownerId || current.ownerId !== expected.ownerId || current.id !== expected.id
      || !sameCastingSource(expected, current)) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const shown = fighterAction(expected, key);
    const pool = fighterAction(current, key);
    if (!shown || !pool || pool.level !== shown.level || pool.used !== shown.used || pool.max !== shown.max
      || (key === "Indomitable" && current.exhaustion !== expected.exhaustion)) {
      throw new Error(term(key) + tr(" geändert. Bitte erneut versuchen.", " has changed. Please try again."));
    }
    if (key === "Indomitable") {
      // Reuse the order-independent Firestore field comparison for the save inputs.
      const { abilities, savingThrows, equipment, items } = expected;
      checkAdvancement(current, expected, { abilities, savingThrows, equipment, items });
    }
    const { usesUsed } = fighterActionPatch(current, key);
    tx.update(target, new FieldPath("usesUsed", key), usesUsed[key], "updatedAt", Date.now());
  });
}
