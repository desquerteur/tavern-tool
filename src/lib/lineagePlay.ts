import { FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import { getSpell } from "../data/spellDetails";
import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import type { SheetCharacter } from "../pages/sheetData";
import { tieflingGrants } from "../rules/tiefling";
import { gnomeGrants } from "../rules/gnome";
import { elfGrants } from "../rules/elf";
import { sameCastingSource } from "./advancement";

export function claimLineageCast(target: DocumentReference, expected: SheetCharacter, name: string,
  concentration: boolean): Promise<string | undefined> {
  const grantFor = (sheet: SheetCharacter) => {
    const grants = sheet.species === "Tiefling" ? tieflingGrants : sheet.species === "Gnome" ? gnomeGrants : elfGrants;
    return grants(sheet).find(g => g.spell === name);
  };
  const shown = grantFor(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || !current.ownerId || current.ownerId !== expected.ownerId || current.species !== expected.species
      || !sameCastingSource(expected, current)) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const grant = grantFor(current);
    if (!grant || !shown || getSpell(name)?.concentration !== concentration) {
      throw new Error(tr("Dieser Zauber ist über diese Abstammung nicht verfügbar.", "This lineage doesn’t grant this spell."));
    }
    if (shown.used !== grant.used) throw new Error(tr("Nutzungen geändert. Bitte erneut versuchen.", "The number of uses has changed. Please try again."));
    if (!grant.remaining) throw new Error(term(grant.name) + tr(" wurde bereits verbraucht.", " has already been used."));
    tx.update(target, new FieldPath("usesUsed", grant.key), grant.used + 1,
      new FieldPath("spellCasts", name), increment(1), "updatedAt", Date.now(),
      ...(concentration ? ["concentration", name] : []));
    return current.concentration;
  });
}
