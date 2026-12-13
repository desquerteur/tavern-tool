import { FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { getRuleset } from "../rules";
import { classLevels } from "../rules/multiclass";
import { CONTACT_PATRON, hasContactPatron, PATRON_SPELL } from "../rules/subclassSpells";
import { sameCastingSource } from "./advancement";

/** Only the patron-specific casting bypasses the slot and automatically succeeds on the save. */
export function claimContactPatron(target: DocumentReference, expected: SheetCharacter) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error("Charakter geändert. Bitte erneut versuchen.");
    }
    const edition = getRuleset(current);
    if (!classLevels(current).some(track => hasContactPatron(edition, track.className, track.level))) {
      throw new Error("Contact Patron ist erst ab Warlock-Stufe 9 nach den Regeln von 2024 verfügbar.");
    }
    if ((current.usesUsed?.[CONTACT_PATRON] ?? 0) !== 0) throw new Error("Contact Patron wurde bereits verbraucht.");
    tx.update(target, new FieldPath("usesUsed", CONTACT_PATRON), 1,
      new FieldPath("spellCasts", PATRON_SPELL), increment(1), "updatedAt", Date.now());
    return current.concentration;
  });
}
