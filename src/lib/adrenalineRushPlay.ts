import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import { ADRENALINE_KEY, adrenalineRush } from "../rules/adrenalineRush";
import type { SurvivalSheet } from "../rules/championSurvival";
import { checkAdvancement } from "./advancement";

type Choice = "keep" | "replace";

export function adrenalinePatch(c: SurvivalSheet, choice: Choice) {
  const pool = adrenalineRush(c);
  if (!pool?.available) throw new Error("Adrenaline Rush ist nicht verfügbar.");
  if (choice !== "replace" && (choice !== "keep" || !c.tempHp)) throw new Error("Ungültige Auswahl für temporäre HP.");
  return { usesUsed: { ...c.usesUsed, [ADRENALINE_KEY]: pool.used + 1 },
    ...(choice === "replace" ? { tempHp: pool.max } : {}) };
}

export async function claimAdrenaline(target: DocumentReference, expected: SurvivalSheet, choice: Choice) {
  const { usesUsed, tempHp } = adrenalinePatch(expected, choice);
  const next = usesUsed[ADRENALINE_KEY];
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || adrenalineRush(current)?.used !== next - 1) {
      throw new Error("Charakter oder Adrenaline Rush geändert. Bitte erneut versuchen.");
    }
    const { species, speed, exhaustion, deathSaves, currentHp, maxHp, tempHp: existing } = current;
    const inputs = { species, speed, exhaustion, deathSaves, currentHp, maxHp, tempHp: existing };
    checkAdvancement(current, expected, inputs);

    const counter = new FieldPath("usesUsed", ADRENALINE_KEY);
    if (tempHp === undefined) tx.update(target, counter, next, "updatedAt", Date.now());
    else tx.update(target, counter, next, "tempHp", tempHp, "updatedAt", Date.now());
  });
}
