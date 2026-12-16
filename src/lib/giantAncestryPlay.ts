import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { GIANT_KEY, giantAncestry } from "../rules/giantAncestry";
import { checkAdvancement } from "./advancement";

export function giantPatch(c: SurvivalSheet) {
  const pool = giantAncestry(c);
  if (!pool?.available) throw new Error("Giant Ancestry ist nicht verfügbar.");
  return { usesUsed: { ...c.usesUsed, [GIANT_KEY]: pool.used + 1 } };
}

// Retries validate the original choice and roll inputs but never roll dice or apply damage.
export async function claimGiant(target: DocumentReference, expected: SurvivalSheet) {
  const next = giantPatch(expected).usesUsed[GIANT_KEY];
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || giantAncestry(current)?.used !== next - 1) {
      throw new Error("Charakter oder Giant Ancestry geändert. Bitte erneut versuchen.");
    }
    const { species, features, abilities, items, equipment, currentHp, maxHp, tempHp, exhaustion, deathSaves } = current;
    const inputs = { species, features, abilities, items, equipment, currentHp, maxHp, tempHp, exhaustion, deathSaves };
    checkAdvancement(current, expected, inputs);
    tx.update(target, new FieldPath("usesUsed", GIANT_KEY), next, "updatedAt", Date.now());
  });
}
