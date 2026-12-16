import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { TIRELESS_KEY, tireless } from "../rules/tireless";
import { checkAdvancement } from "./advancement";

function tirelessRoll(c: SurvivalSheet, face: number) {
  const pool = tireless(c);
  if (!pool?.available) throw new Error("Tireless ist nicht verfügbar.");
  if (!Number.isInteger(face) || face < 1 || face > 8) throw new Error("Ungültiger W8-Wurf.");
  return { used: pool.used, tempHp: Math.max(1, face + pool.wis) };
}

export function tirelessPatch(c: SurvivalSheet, face: number) {
  const { used, tempHp } = tirelessRoll(c, face);
  return { usesUsed: { ...c.usesUsed, [TIRELESS_KEY]: used + 1 }, ...(c.tempHp ? {} : { tempHp }) };
}

// Both phases compare the same pre-roll snapshot. Only the Tireless counter advances between them.
async function commitTireless(target: DocumentReference, expected: SurvivalSheet, face: number, replace: boolean) {
  const { used, tempHp } = tirelessRoll(expected, face);
  if (replace && !expected.tempHp) throw new Error("Keine temporären HP zum Ersetzen.");
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || tireless(current)?.used !== (replace ? used + 1 : used)) {
      throw new Error("Charakter oder Tireless geändert. Bitte erneut versuchen.");
    }
    const { abilities, items, equipment, features, currentHp, maxHp, tempHp: existing, exhaustion, deathSaves } = current;
    const inputs = { abilities, items, equipment, features, currentHp, maxHp, tempHp: existing, exhaustion, deathSaves };
    checkAdvancement(current, expected, inputs);

    if (replace) {
      tx.update(target, "tempHp", tempHp, "updatedAt", Date.now());
    } else {
      const counter = new FieldPath("usesUsed", TIRELESS_KEY);
      if (existing) tx.update(target, counter, used + 1, "updatedAt", Date.now());
      else tx.update(target, counter, used + 1, "tempHp", tempHp, "updatedAt", Date.now());
    }
  });
}

export function claimTireless(target: DocumentReference, expected: SurvivalSheet, face: number): Promise<void> {
  return commitTireless(target, expected, face, false);
}

export function claimTirelessReplacement(target: DocumentReference, expected: SurvivalSheet, face: number): Promise<void> {
  return commitTireless(target, expected, face, true);
}
