import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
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
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const grant = grantFor(current);
    if (!grant || !shown) throw new Error(tr("Dieser Zauber ist über dieses Klassenmerkmal nicht verfügbar.", "This class feature doesn’t grant this spell."));
    // A retried transaction must not consume the next Favored Enemy charge for the same click.
    if (grant.used !== shown.used) throw new Error(tr("Nutzungen geändert. Bitte erneut versuchen.", "The number of uses has changed. Please try again."));
    if (!grant.remaining) throw new Error(term(grant.name) + tr(" wurde bereits verbraucht.", " has already been used."));
    tx.update(target, new FieldPath("usesUsed", grant.key), grant.used + 1,
      new FieldPath("spellCasts", spell), increment(1), "updatedAt", Date.now(),
      ...(spell === "Hunter's Mark" ? ["concentration", spell] : []));
    return current.concentration;
  });
}
