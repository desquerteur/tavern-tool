import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import { tr } from "../i18n/locale";
import type { SurvivalSheet } from "../rules/championSurvival";
import { STONE_KEY, stonecunning } from "../rules/stonecunning";
import { checkAdvancement } from "./advancement";

function nextUse(c: SurvivalSheet) {
  const pool = stonecunning(c);
  if (!pool?.available) throw new Error(tr("Steingespür ist nicht verfügbar.", "Stonecunning is unavailable."));
  return pool.used + 1;
}

export function stonePatch(c: SurvivalSheet) {
  return { usesUsed: { ...c.usesUsed, [STONE_KEY]: nextUse(c) } };
}

export async function claimStone(target: DocumentReference, expected: SurvivalSheet) {
  const next = nextUse(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || nextUse(current) !== next) {
      throw new Error(tr("Charakter oder Steingespür geändert. Bitte erneut versuchen.", "The character or Stonecunning has changed. Please try again."));
    }
    const { species, currentHp, maxHp, tempHp, exhaustion, deathSaves } = current;
    const inputs = { species, currentHp, maxHp, tempHp, exhaustion, deathSaves };
    checkAdvancement(current, expected, inputs);
    tx.update(target, new FieldPath("usesUsed", STONE_KEY), next, "updatedAt", Date.now());
  });
}
