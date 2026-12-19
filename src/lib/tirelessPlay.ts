import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { TIRELESS_KEY, tireless } from "../rules/tireless";
import { checkAdvancement } from "./advancement";
import { checkTemporaryHpPolicy } from "./temporaryHpPlay";

function tirelessPool(c: SurvivalSheet) {
  const pool = tireless(c);
  if (!pool?.available) throw new Error(tr("Unermüdlichkeit ist nicht verfügbar.", "Tireless is unavailable."));
  return pool;
}

function tirelessRoll(c: SurvivalSheet, face: number) {
  const pool = tirelessPool(c);
  if (!Number.isInteger(face) || face < 1 || face > 8) throw new Error(tr("Ungültiger W8-Wurf.", "Invalid d8 roll."));
  return { used: pool.used, tempHp: Math.max(1, face + pool.wis) };
}

export function tirelessPatch(c: SurvivalSheet, face: number) {
  const { used, tempHp } = tirelessRoll(c, face);
  return { usesUsed: { ...c.usesUsed, [TIRELESS_KEY]: used + 1 }, ...(c.tempHp ? {} : { tempHp }) };
}

// Both phases compare the same pre-roll snapshot. Only the Tireless counter advances between them.
// `face` null is a manual spend (temp HP grants off): no roll, the use only. A replacement is automatic only;
// it follows a use that is already spent, so a stale policy refuses it without refunding that use.
async function commitTireless(target: DocumentReference, expected: SurvivalSheet, face: number | null, replace: boolean) {
  const manual = face === null && !replace;
  const { used, tempHp } = manual ? { used: tirelessPool(expected).used, tempHp: undefined } : tirelessRoll(expected, face as number);
  if (replace && !expected.tempHp) throw new Error(tr("Keine temporären TP zum Ersetzen.", "There are no temporary HP to replace."));
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || tireless(current)?.used !== (replace ? used + 1 : used)) {
      throw new Error(tr("Charakter oder Unermüdlichkeit geändert. Bitte erneut versuchen.", "The character or Tireless has changed. Please try again."));
    }
    const { abilities, items, equipment, features, currentHp, maxHp, tempHp: existing, exhaustion, deathSaves } = current;
    const inputs = { abilities, items, equipment, features, currentHp, maxHp, tempHp: existing, exhaustion, deathSaves };
    checkAdvancement(current, expected, inputs);
    // checkAdvancement pins campaignId, so this is the campaign the player saw.
    await checkTemporaryHpPolicy(tx, target, current.campaignId, !manual);

    if (replace) {
      tx.update(target, "tempHp", tempHp, "updatedAt", Date.now());
    } else {
      const counter = new FieldPath("usesUsed", TIRELESS_KEY);
      if (existing || tempHp === undefined) tx.update(target, counter, used + 1, "updatedAt", Date.now());
      else tx.update(target, counter, used + 1, "tempHp", tempHp, "updatedAt", Date.now());
    }
  });
}

/** A die face grants temp HP automatically; null spends the use only (temp HP grants off). */
export function claimTireless(target: DocumentReference, expected: SurvivalSheet, face: number | null): Promise<void> {
  return commitTireless(target, expected, face, false);
}

/** Automatic only: swap existing temp HP for the roll of the use just spent. */
export function claimTirelessReplacement(target: DocumentReference, expected: SurvivalSheet, face: number): Promise<void> {
  return commitTireless(target, expected, face, true);
}
