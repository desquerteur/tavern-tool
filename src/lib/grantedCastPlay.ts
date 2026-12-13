import { FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { grantedCasts } from "../rules/grantedCasts";
import { sameCastingSource } from "./advancement";

export function claimGrantedCast(target: DocumentReference, expected: SheetCharacter, className: string, spell: string) {
  const grantFor = (sheet: SheetCharacter) => grantedCasts(sheet).find(g => g.className === className && g.spell === spell);
  const shown = grantFor(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || !current.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error("Charakter geändert. Bitte erneut versuchen.");
    }
    const grant = grantFor(current);
    if (!grant || !shown) throw new Error("Dieser Zauber ist über dieses Klassenmerkmal nicht verfügbar.");
    // A retried transaction must not consume the next Favored Enemy charge for the same click.
    if (grant.used !== shown.used) throw new Error("Nutzungen geändert. Bitte erneut versuchen.");
    if (!grant.remaining) throw new Error(grant.name + " wurde bereits verbraucht.");
    tx.update(target, new FieldPath("usesUsed", grant.key), grant.used + 1,
      new FieldPath("spellCasts", spell), increment(1), "updatedAt", Date.now(),
      ...(spell === "Hunter's Mark" ? ["concentration", spell] : []));
    return current.concentration;
  });
}
