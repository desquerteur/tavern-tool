import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { WHOLENESS_KEY, wholeness, wholenessHpCap } from "../rules/wholeness";
import { checkAdvancement } from "./advancement";

export function wholenessPatch(c: SurvivalSheet, rolled?: number) {
  const pool = wholeness(c);
  if (!pool?.available) throw new Error("Wholeness of Body ist nicht verfügbar.");
  if (rolled === undefined ? !pool.old : !Number.isInteger(rolled) || rolled < 1 || rolled > pool.die) {
    throw new Error("Ungültiger Martial-Arts-Wurf.");
  }
  const healing = rolled === undefined ? 3 * pool.level : Math.max(1, rolled + pool.wis);
  return { usesUsed: { ...c.usesUsed, [WHOLENESS_KEY]: pool.used + 1 },
    currentHp: Math.min(wholenessHpCap(c), c.currentHp + healing) };
}

// Reuse the caller's die face on retries. Unrelated counters can change concurrently.
export function claimWholeness(target: DocumentReference, expected: SurvivalSheet, rolled?: number): Promise<void> {
  const shown = wholeness(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || current.exhaustion !== expected.exhaustion || current.deathSaves?.success !== expected.deathSaves?.success
      || current.deathSaves?.fail !== expected.deathSaves?.fail) {
      throw new Error("Charakter oder HP geändert. Bitte erneut versuchen.");
    }
    const { abilities, items, currentHp, maxHp, tempHp } = current;
    checkAdvancement(current, expected, { abilities, items, currentHp, maxHp, tempHp });
    const patch = wholenessPatch(current, rolled);
    if (!shown?.available || patch.usesUsed[WHOLENESS_KEY] !== shown.used + 1) {
      throw new Error("Wholeness of Body geändert. Bitte erneut versuchen.");
    }
    tx.update(target, new FieldPath("usesUsed", WHOLENESS_KEY), patch.usesUsed[WHOLENESS_KEY],
      "currentHp", patch.currentHp, "updatedAt", Date.now());
  });
}
