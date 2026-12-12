import { FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { castableArcana, warlockTrack } from "../rules/mysticArcanum";
import type { RulesEngine } from "../rules/types";
import { sameCastingSource } from "./advancement";

// Match the existing classResources key so manual corrections and both rest paths stay in sync.
export const arcanumKey = (grade: number) => "Mystic Arcanum " + grade;

export function claimArcanum(target: DocumentReference, expected: SheetCharacter, rules: RulesEngine, name: string) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error("Charakter geändert. Bitte erneut versuchen.");
    }
    const { level, picks } = warlockTrack(current);
    const spell = rules.getSpell(name);
    if (!spell || !castableArcana(rules, level, picks).includes(name)) {
      throw new Error("Dieser Zauber ist nicht als Mystic Arcanum verfügbar.");
    }
    const key = arcanumKey(spell.level);
    if ((current.usesUsed?.[key] ?? 0) !== 0) throw new Error(key + " wurde bereits verbraucht.");
    tx.update(target, new FieldPath("usesUsed", key), 1, new FieldPath("spellCasts", name), increment(1),
      "updatedAt", Date.now(), ...(spell.concentration ? ["concentration", name] : []));
    return current.concentration;
  });
}
