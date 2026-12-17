import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { BREATH_KEY, breathWeapon } from "../rules/dragonborn";
import { checkAdvancement } from "./advancement";

export function breathPatch(c: SurvivalSheet) {
  const pool = breathWeapon(c);
  if (!pool?.available) throw new Error(tr("Die Odemwaffe ist nicht verfügbar.", "Breath Weapon is unavailable."));
  return { usesUsed: { ...c.usesUsed, [BREATH_KEY]: pool.used + 1 } };
}

// Retries must validate the original roll inputs and spend exactly once. Damage is rolled separately.
export async function claimBreath(target: DocumentReference, expected: SurvivalSheet) {
  const next = breathPatch(expected).usesUsed[BREATH_KEY];
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || breathWeapon(current)?.used !== next - 1) {
      throw new Error(tr("Charakter oder Odemwaffe geändert. Bitte erneut versuchen.", "The character or Breath Weapon has changed. Please try again."));
    }
    const { species, features, abilities, items, equipment, currentHp, maxHp, tempHp, exhaustion, deathSaves } = current;
    const inputs = { species, features, abilities, items, equipment, currentHp, maxHp, tempHp, exhaustion, deathSaves };
    checkAdvancement(current, expected, inputs);
    tx.update(target, new FieldPath("usesUsed", BREATH_KEY), next, "updatedAt", Date.now());
  });
}
