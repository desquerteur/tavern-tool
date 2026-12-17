import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { getRules } from "../rules/index";
import { sheetClasses } from "../rules/sheetProgression";
import { wildResurgence } from "../rules/wildResurgence";
import { sameCastingSource } from "./advancement";

// The table tracks turn timing. Exchanging a slot is not casting a spell.
export function resurgencePatch(c: SheetCharacter, choice: string) {
  const shape = wildResurgence(c);
  if (!shape) throw new Error(tr("Wilde Wiederkehr ist nicht verfügbar.", "Wild Resurgence is unavailable."));
  const gain = choice === "gain";
  if (gain && (shape.granted || !shape.remaining)) throw new Error(tr("Kein zusätzlicher Zauberplatz verfügbar.", "No additional spell slot is available."));
  if (!gain && shape.remaining) throw new Error(tr("Tiergestalt ist noch nicht aufgebraucht.", "You still have uses of Wild Shape left."));

  const key = gain ? "1" : choice;
  const slot = sheetClasses(c, getRules(c.ruleset)).slots.find(row => row.key === key);
  const slotsUsed = { ...c.slotsUsed };
  const used = slotsUsed[key] === undefined ? 0 : slotsUsed[key];
  if (!slot || !Number.isInteger(used) || used < 0 || used > slot.total || (!gain && used === slot.total)) {
    throw new Error(tr("Dieser Zauberplatz ist nicht verfügbar.", "This spell slot is unavailable."));
  }
  if (gain) slotsUsed.wildResurgence = 1;
  else slotsUsed[key] = used + 1;
  return { slotsUsed, usesUsed: { ...c.usesUsed, "Wild Shape": shape.used + (gain ? 1 : -1) } };
}

export function claimResurgence(target: DocumentReference, expected: SheetCharacter, choice: string): Promise<void> {
  const key = choice === "gain" ? "wildResurgence" : choice;
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current?.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)
      || current.slotsUsed?.wildResurgence !== expected.slotsUsed?.wildResurgence) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const shown = resurgencePatch(expected, choice);
    const patch = resurgencePatch(current, choice);
    if (patch.usesUsed["Wild Shape"] !== shown.usesUsed["Wild Shape"] || patch.slotsUsed[key] !== shown.slotsUsed[key]) {
      throw new Error(tr("Tiergestalt oder Zauberplätze geändert. Bitte erneut versuchen.", "Wild Shape or spell slots have changed. Please try again."));
    }
    tx.update(target, new FieldPath("usesUsed", "Wild Shape"), patch.usesUsed["Wild Shape"],
      new FieldPath("slotsUsed", key), patch.slotsUsed[key], "updatedAt", Date.now());
  });
}
