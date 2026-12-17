import { tr } from "../i18n/locale";
import { FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import { checkLaterInitiates, initiateSources, validHumanSwap, validInitiateTransition, type InitiateSource } from "../rules/magicInitiate";
import type { SheetCharacter } from "../pages/sheetData";
import type { Character } from "./types";

/** Called inside the advancement transaction, after checking the original sheet. */
export function checkInitiateEdit(current: Character, patch: Partial<Character>) {
  const after = { ...current, ...patch };
  checkLaterInitiates(current, after, "advance");
  if (("magicInitiate" in patch && !validInitiateTransition(current, after))
    || ("humanOriginFeat" in patch && !validHumanSwap(current, after))) {
    throw new Error(tr("Die Auswahl für „Eingeweihter der Magie“ ist nicht gültig.", "Invalid Magic Initiate selection."));
  }
}

/** Read the live choice and spend the slot-free cast only once across tabs and party/individual rests. */
export function claimMagicInitiate(target: DocumentReference, name: string, concentration: boolean, source: InitiateSource = "feat") {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    const grant = current && initiateSources(current).find(g => g.source === source);
    if (!current || !grant || grant.picks.spell !== name) {
      throw new Error(tr("Dieser Zauber ist nicht für „Eingeweihter der Magie“ verfügbar.", "This spell is unavailable for Magic Initiate."));
    }
    if (current.usesUsed?.[grant.key]) throw new Error(tr("„Eingeweihter der Magie“ wurde bereits verbraucht.", "Magic Initiate has already been used."));
    // A competing source can use the same spell. Never replace its counter map
    // with an older snapshot while Firestore is checking transaction preconditions.
    tx.update(target, new FieldPath("usesUsed", grant.key), 1,
      new FieldPath("spellCasts", name), increment(1), "updatedAt", Date.now(),
      ...(concentration ? ["concentration", name] : []));
    return current.concentration;
  });
}
