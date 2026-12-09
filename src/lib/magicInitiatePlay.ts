import { runTransaction, type DocumentReference } from "firebase/firestore";
import { initiateList, MAGIC_INITIATE, sameInitiate, validInitiate, validInitiateTransition } from "../rules/magicInitiate";
import type { SheetCharacter } from "../pages/sheetData";
import type { Character } from "./types";

/** Check the reviewed background, level and choices inside the same write as a backfill or replacement. */
export function checkInitiateEdit(current: Character, expected: Character, patch: Partial<Character>) {
  if (!patch.magicInitiate) return;
  if (current.level !== expected.level || current.background !== expected.background || current.ruleset !== expected.ruleset
    || current.campaignId !== expected.campaignId || !sameInitiate(current.magicInitiate, expected.magicInitiate)) {
    throw new Error("Der Charakterbogen wurde geändert. Bitte öffne die Auswahl erneut.");
  }
  if (!validInitiateTransition(current, { ...current, ...patch })) throw new Error("Die Auswahl für Magic Initiate ist nicht gültig.");
}

export function commitInitiateChoice(target: DocumentReference, expected: Character, patch: Partial<Character>) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    if (!current) throw new Error("Der Charakterbogen ist nicht mehr verfügbar.");
    checkInitiateEdit(current, expected, patch);
    tx.update(target, { ...patch, updatedAt: Date.now() });
  });
}

/** Read the live choice and spend the slot-free cast only once across tabs and party/individual rests. */
export function claimMagicInitiate(target: DocumentReference, name: string, concentration: boolean) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || !validInitiate(initiateList(current), current.magicInitiate) || current.magicInitiate.spell !== name) {
      throw new Error("Dieser Zauber ist nicht für Magic Initiate verfügbar.");
    }
    if (current.usesUsed?.[MAGIC_INITIATE]) throw new Error("Magic Initiate wurde bereits verbraucht.");
    tx.update(target, {
      usesUsed: { ...current.usesUsed, [MAGIC_INITIATE]: 1 },
      spellCasts: { ...current.spellCasts, [name]: (current.spellCasts?.[name] ?? 0) + 1 },
      ...(concentration && { concentration: name }),
      updatedAt: Date.now(),
    });
    return current.concentration;
  });
}
