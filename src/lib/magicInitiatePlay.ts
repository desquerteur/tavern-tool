import { runTransaction, type DocumentReference } from "firebase/firestore";
import { initiateList, MAGIC_INITIATE, validInitiate, validInitiateTransition } from "../rules/magicInitiate";
import type { SheetCharacter } from "../pages/sheetData";
import type { Character } from "./types";

/** Called inside the advancement transaction, after checking the original sheet. */
export function checkInitiateEdit(current: Character, patch: Partial<Character>) {
  if (patch.magicInitiate && !validInitiateTransition(current, { ...current, ...patch })) {
    throw new Error("Die Auswahl für Magic Initiate ist nicht gültig.");
  }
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
