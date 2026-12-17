import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { HANDS_KEY, handsCost, layOnHands, type HandsChoice } from "../rules/layOnHands";
import { sameCastingSource } from "./advancement";

type HandsSheet = SheetCharacter & { exhaustion?: number; deathSaves?: { success: number; fail: number } };

export function handsPatch(c: HandsSheet, choice: HandsChoice) {
  const pool = layOnHands(c);
  if (!pool) throw new Error(tr("Handauflegen ist nicht verfügbar.", "Lay on Hands is unavailable."));
  const cost = handsCost(pool, choice);
  if (!cost) throw new Error(tr("Ungültige Auswahl für Handauflegen.", "Invalid Lay on Hands choice."));
  const healing = choice.self && choice.heal > 0;
  return {
    usesUsed: { ...c.usesUsed, [HANDS_KEY]: pool.used + cost },
    ...(healing ? { currentHp: c.currentHp + choice.heal } : {}),
    ...(healing && c.currentHp === 0 ? { deathSaves: { success: 0, fail: 0 } } : {}),
  };
}

export function claimHands(target: DocumentReference, expected: HandsSheet, choice: HandsChoice): Promise<void> {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as HandsSheet | undefined;
    if (!current?.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const shown = handsPatch(expected, choice);
    const patch = handsPatch(current, choice);
    if (patch.usesUsed[HANDS_KEY] !== shown.usesUsed[HANDS_KEY]
      || (patch.currentHp !== undefined && (current.currentHp !== expected.currentHp
        || current.maxHp !== expected.maxHp || current.exhaustion !== expected.exhaustion))
      || (patch.deathSaves && (current.deathSaves?.success !== expected.deathSaves?.success
        || current.deathSaves?.fail !== expected.deathSaves?.fail))) {
      throw new Error(tr("Heilvorrat oder TP geändert. Bitte erneut versuchen.", "The healing pool or HP has changed. Please try again."));
    }
    tx.update(target, new FieldPath("usesUsed", HANDS_KEY), patch.usesUsed[HANDS_KEY],
      ...(patch.currentHp !== undefined ? ["currentHp", patch.currentHp] : []),
      ...(patch.deathSaves ? ["deathSaves", patch.deathSaves] : []), "updatedAt", Date.now());
  });
}
