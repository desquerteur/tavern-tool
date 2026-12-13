import { FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { canRecall, recallCost } from "../rules/featEligibility";
import { getRules, type SlotRow } from "../rules/index";
import { classLevels, spellPools } from "../rules/multiclass";
import { withResurgenceSlot } from "../rules/resurgenceSlots";
import { wildCompanion } from "../rules/wildCompanion";
import { sameCastingSource } from "./advancement";

function slotUsed(c: SheetCharacter, row: SlotRow) {
  const slots = c.slotsUsed;
  if (slots !== undefined && (!slots || typeof slots !== "object" || Array.isArray(slots))) {
    throw new Error("Ungültige Zauberplätze.");
  }
  const value = slots?.[row.key];
  const used = value === undefined ? 0 : value;
  if (!Number.isInteger(used) || used < 0 || used >= row.total) throw new Error("Dieser Slot ist nicht mehr verfügbar.");
  return used;
}

export function claimWildCompanion(target: DocumentReference, expected: SheetCharacter, row: SlotRow | undefined,
  recallRoll: number | undefined): Promise<void> {
  const shown = wildCompanion(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || !current.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error("Charakter geändert. Bitte erneut versuchen.");
    }
    const companion = wildCompanion(current);
    if (!shown || !companion) throw new Error("Wild Companion ist nicht verfügbar.");

    // A transaction retry must not consume the next charge or reroll Spell Recall.
    let payment: [FieldPath, number] | [] = [];
    if (row === undefined) {
      if (recallRoll !== undefined || !companion.remaining || companion.used !== shown.used) {
        throw new Error("Wild Shape ist nicht mehr verfügbar. Bitte erneut versuchen.");
      }
      payment = [new FieldPath("usesUsed", "Wild Shape"), companion.used + 1];
    } else {
      const rules = getRules(current.ruleset);
      const slot = withResurgenceSlot(current, spellPools(rules, classLevels(current))).find(s => s.key === row.key);
      if (!slot || slot.spellLevel !== row.spellLevel || slot.total !== row.total) {
        throw new Error("Dieser Slot ist nicht mehr verfügbar.");
      }
      const used = slotUsed(current, slot);
      if (used !== slotUsed(expected, slot)) throw new Error("Zauberplätze geändert. Bitte erneut versuchen.");
      if (canRecall(rules, current, slot.spellLevel) !== (recallRoll !== undefined)) {
        throw new Error("Ungültiger Wurf für Spell Recall.");
      }
      if (recallRoll === undefined || recallCost(slot.spellLevel, recallRoll)) {
        payment = [new FieldPath("slotsUsed", slot.key), used + 1];
      }
    }
    tx.update(target, new FieldPath("spellCasts", "Find Familiar"), increment(1), "updatedAt", Date.now(), ...payment);
  });
}
