import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { BARDIC_KEY, bardicInspiration, keepsPeerless, validPeerless, type BardicChoice } from "../rules/bardicInspiration";
import { getRules } from "../rules/index";
import { sheetClasses } from "../rules/sheetProgression";
import { sameCastingSource } from "./advancement";

function bardicChange(c: SheetCharacter, choice: BardicChoice) {
  const pool = bardicInspiration(c);
  if (!pool) throw new Error(tr("Bardische Inspiration ist nicht verfügbar.", "Bardic Inspiration is unavailable."));
  if ((choice.kind === "give" || (choice.kind === "cutting" && pool.cutting)) && pool.used < pool.max) {
    return { pool, spent: pool.used + 1 };
  }
  if (choice.kind === "peerless" && validPeerless(pool, choice)) {
    return { pool, spent: keepsPeerless(pool, choice) ? pool.used : pool.used + 1 };
  }
  if (choice.kind === "initiative" && pool.superior) return { pool, spent: pool.used - pool.superior };
  if (choice.kind !== "slot" || !pool.font || !pool.used) throw new Error(tr("Diese Aktion ist nicht verfügbar.", "This action is unavailable."));

  // Font spends a slot, including Pact Magic, without casting a spell.
  const { key } = choice;
  const slots = c.slotsUsed;
  if (slots !== undefined && (!slots || typeof slots !== "object" || Array.isArray(slots))) {
    throw new Error(tr("Ungültige Zauberplätze.", "Invalid spell slots."));
  }
  const row = sheetClasses(c, getRules(c.ruleset)).slots.find(slot => slot.key === key);
  const used = slots?.[key] === undefined ? 0 : slots[key];
  if (!row || !Number.isInteger(used) || used < 0 || used >= row.total) {
    throw new Error(tr("Dieser Zauberplatz ist nicht verfügbar.", "This spell slot is unavailable."));
  }
  return { pool, spent: pool.used - 1, slot: { key, spent: used + 1, total: row.total } };
}

export function bardicPatch(c: SheetCharacter, choice: BardicChoice) {
  const { pool, spent, slot } = bardicChange(c, choice);
  if (spent === pool.used) return {};
  return {
    usesUsed: { ...c.usesUsed, [BARDIC_KEY]: spent },
    ...(slot ? { slotsUsed: { ...c.slotsUsed, [slot.key]: slot.spent } } : {}),
  };
}

export function claimBardic(target: DocumentReference, expected: SheetCharacter, choice: BardicChoice): Promise<void> {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current?.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const shown = bardicChange(expected, choice);
    const { pool, spent, slot } = bardicChange(current, choice);
    if (pool.max !== shown.pool.max || pool.used !== shown.pool.used
      || slot?.spent !== shown.slot?.spent || slot?.total !== shown.slot?.total) {
      throw new Error(tr("Bardische Inspiration oder Zauberplätze geändert. Bitte erneut versuchen.", "Bardic Inspiration or spell slots have changed. Please try again."));
    }
    if (spent === pool.used) return;
    tx.update(target, new FieldPath("usesUsed", BARDIC_KEY), spent,
      ...(slot ? [new FieldPath("slotsUsed", slot.key), slot.spent] : []), "updatedAt", Date.now());
  });
}
